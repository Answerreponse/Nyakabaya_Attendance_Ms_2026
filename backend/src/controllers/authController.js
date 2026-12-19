import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import config from '../config/env.js';
import { getTokenVersion, incrementTokenVersion } from '../utils/tokenVersion.js';
import { clearSessionCookie, generateSessionId, setSessionCookie } from '../utils/sessionCookie.js';
import { query, queryOne } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';
import { logAudit } from '../utils/audit.js';

const ROUNDS = 12;
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(32).toString('hex'), ROUNDS);

function hashIdentifier(identifier) {
  return crypto.createHash('sha256').update(String(identifier).toLowerCase()).digest('hex');
}

async function logFailedLogin(req, identifier) {
  await logAudit({
    userId: null,
    action: 'auth.login.failed',
    entityType: 'user',
    entityId: null,
    details: { identifierHash: hashIdentifier(identifier) },
    ipAddress: req.ip,
  });
}

function serializeUser(user, permissions = []) {
  return {
    id: user.id,
    fullName: user.full_name ?? user.fullName,
    email: user.email,
    username: user.username,
    roleId: user.role_id ?? user.roleId,
    photoUrl: user.photo_url ?? user.photoUrl ?? null,
    role: user.role_name ?? user.role,
    isActive: Boolean(user.is_active ?? user.isActive),
    lastLoginAt: user.last_login_at ?? user.lastLoginAt ?? null,
    createdAt: user.created_at ?? user.createdAt ?? null,
    permissions,
  };
}

async function getPermissionsForRole(roleId) {
  const rows = await query(
    `SELECT p.name FROM role_permissions rp
       JOIN permissions p ON p.id = rp.permission_id
      WHERE rp.role_id = ?`,
    [roleId]
  );
  return rows.map((row) => row.name);
}

export const login = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body;
  const user = await queryOne(
    `SELECT u.*, r.name AS role_name
       FROM users u
       JOIN roles r ON r.id = u.role_id
      WHERE u.email = ? OR u.username = ?
      LIMIT 1`,
    [identifier, identifier]
  );

  if (!user) {
    await bcrypt.compare(password, DUMMY_HASH);
    await logFailedLogin(req, identifier);
    throw ApiError.unauthorized('Invalid credentials');
  }

  const matches = await bcrypt.compare(password, user.password_hash);
  if (!matches || !user.is_active) {
    await logFailedLogin(req, identifier);
    throw ApiError.unauthorized('Invalid credentials');
  }

  const permissions = await getPermissionsForRole(user.role_id);
  const tokenVersion = await getTokenVersion(user.id);
  const sessionId = generateSessionId();
  const token = jwt.sign(
    { sub: user.id, role: user.role_name, ver: tokenVersion, sid: sessionId },
    config.jwt.secret,
    {
      expiresIn: config.jwt.expiresIn,
      algorithm: 'HS256',
    }
  );

  await query('UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);
  await logAudit({
    userId: user.id,
    action: 'auth.login',
    entityType: 'user',
    entityId: user.id,
    ipAddress: req.ip,
  });

  setSessionCookie(res, sessionId);
  return sendSuccess(
    res,
    { token, user: serializeUser(user, permissions) },
    'Signed in successfully'
  );
});

export const me = asyncHandler(async (req, res) => {
  const user = await queryOne(
    `SELECT u.*, r.name AS role_name FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?`,
    [req.user.id]
  );
  if (!user) throw ApiError.unauthorized();
  const permissions = await getPermissionsForRole(user.role_id);
  return sendSuccess(res, { user: serializeUser(user, permissions) });
});

export const ping = asyncHandler(async (_req, res) => {
  return sendSuccess(res, { ok: true });
});

export const logout = asyncHandler(async (req, res) => {
  await incrementTokenVersion(req.user.id);
  clearSessionCookie(res);
  await logAudit({
    userId: req.user.id,
    action: 'auth.logout',
    entityType: 'user',
    entityId: req.user.id,
    ipAddress: req.ip,
  });
  return sendSuccess(res, null, 'Signed out successfully');
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await queryOne('SELECT id, password_hash FROM users WHERE id = ?', [req.user.id]);
  if (!user) throw ApiError.unauthorized();

  const matches = await bcrypt.compare(currentPassword, user.password_hash);
  if (!matches) throw ApiError.badRequest('Current password is incorrect');
  if (currentPassword === newPassword) {
    throw ApiError.badRequest('New password must be different from the current password');
  }

  const hash = await bcrypt.hash(newPassword, ROUNDS);
  await query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, req.user.id]);
  await incrementTokenVersion(req.user.id);
  clearSessionCookie(res);
  await logAudit({
    userId: req.user.id,
    action: 'auth.password.change',
    entityType: 'user',
    entityId: req.user.id,
    ipAddress: req.ip,
  });

  return sendSuccess(res, null, 'Password changed successfully');
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { fullName, email, username } = req.body;
  const sets = [];
  const values = [];

  if (fullName !== undefined) {
    sets.push('full_name = ?');
    values.push(fullName);
  }
  if (email !== undefined) {
    const duplicate = await queryOne('SELECT id FROM users WHERE email = ? AND id <> ?', [email, req.user.id]);
    if (duplicate) throw ApiError.conflict('Email is already in use');
    sets.push('email = ?');
    values.push(email);
  }
  if (username !== undefined) {
    const duplicate = await queryOne('SELECT id FROM users WHERE username = ? AND id <> ?', [username, req.user.id]);
    if (duplicate) throw ApiError.conflict('Username is already in use');
    sets.push('username = ?');
    values.push(username);
  }

  if (sets.length === 0) throw ApiError.badRequest('No changes were provided');

  await query(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, [...values, req.user.id]);
  await logAudit({
    userId: req.user.id,
    action: 'auth.profile.update',
    entityType: 'user',
    entityId: req.user.id,
    details: { changes: req.body },
    ipAddress: req.ip,
  });

  const updated = await queryOne(
    `SELECT u.*, r.name AS role_name FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?`,
    [req.user.id]
  );
  const permissions = await getPermissionsForRole(updated.role_id);
  return sendSuccess(res, { user: serializeUser(updated, permissions) }, 'Profile updated successfully');
});
