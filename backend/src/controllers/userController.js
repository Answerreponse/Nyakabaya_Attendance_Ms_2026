import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { query, queryOne } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess, sendCreated } from '../utils/response.js';
import { logAudit } from '../utils/audit.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';
import { incrementTokenVersion } from '../utils/tokenVersion.js';
import { uploadRoot } from '../middleware/upload.js';

const ROUNDS = 12;

const USER_SELECT = `
  u.id, u.full_name AS fullName, u.email, u.username, u.role_id AS roleId,
  u.photo_url AS photoUrl, u.is_active AS isActive, u.last_login_at AS lastLoginAt,
  u.created_at AS createdAt, u.updated_at AS updatedAt, r.name AS role
`;

async function ensureRoleExists(roleId) {
  const role = await queryOne('SELECT id, name FROM roles WHERE id = ?', [roleId]);
  if (!role) throw ApiError.badRequest('The selected role does not exist');
  return role;
}

function removeOldPhoto(photoUrl) {
  if (!photoUrl || !photoUrl.startsWith('/uploads/')) return;
  const filePath = path.join(uploadRoot, path.basename(photoUrl));
  fs.promises.unlink(filePath).catch(() => {});
}

function buildPhotoUrl(req) {
  return req.file ? `/uploads/${req.file.filename}` : undefined;
}

async function countActiveAdmins(excludeUserId = null) {
  const params = [];
  let extra = '';
  if (excludeUserId) {
    extra = 'AND u.id <> ?';
    params.push(excludeUserId);
  }
  const row = await queryOne(
    `SELECT COUNT(*) AS total FROM users u JOIN roles r ON r.id = u.role_id
      WHERE r.name = 'administrator' AND u.is_active = 1 ${extra}`,
    params
  );
  return Number(row.total);
}

export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const conditions = [];
  const values = [];

  if (req.query.search) {
    conditions.push('(u.full_name LIKE ? OR u.email LIKE ? OR u.username LIKE ?)');
    const term = `%${req.query.search.trim()}%`;
    values.push(term, term, term);
  }
  if (req.query.role) {
    conditions.push('r.name = ?');
    values.push(req.query.role);
  }
  if (req.query.status === 'active' || req.query.status === 'inactive') {
    conditions.push('u.is_active = ?');
    values.push(req.query.status === 'active' ? 1 : 0);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM users u JOIN roles r ON r.id = u.role_id ${where}`,
    values
  );
  const users = await query(
    `SELECT ${USER_SELECT}
       FROM users u JOIN roles r ON r.id = u.role_id
       ${where}
      ORDER BY u.created_at DESC
      LIMIT ? OFFSET ?`,
    [...values, limit, offset]
  );

  return sendSuccess(res, { users }, 'OK', 200, buildPaginationMeta(Number(countRow.total), page, limit));
});

export const listRoles = asyncHandler(async (_req, res) => {
  const roles = await query('SELECT id, name, description FROM roles ORDER BY id ASC');
  const permissions = await query(
    `SELECT rp.role_id AS roleId, p.name
       FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id`
  );
  const data = roles.map((role) => ({
    ...role,
    permissions: permissions.filter((item) => item.roleId === role.id).map((item) => item.name),
  }));
  return sendSuccess(res, { roles: data });
});

export const listPermissions = asyncHandler(async (_req, res) => {
  const permissions = await query('SELECT id, name, description FROM permissions ORDER BY id ASC');
  return sendSuccess(res, { permissions });
});

export const getUser = asyncHandler(async (req, res) => {
  const user = await queryOne(
    `SELECT ${USER_SELECT} FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?`,
    [req.params.id]
  );
  if (!user) throw ApiError.notFound('User not found');
  const permissions = await query(
    `SELECT p.name FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id WHERE rp.role_id = ?`,
    [user.roleId]
  );
  return sendSuccess(res, { user: { ...user, permissions: permissions.map((item) => item.name) } });
});

export const createUser = asyncHandler(async (req, res) => {
  const { fullName, email, username, password, roleId, isActive } = req.body;
  await ensureRoleExists(roleId);

  const duplicate = await queryOne(
    'SELECT id, email, username FROM users WHERE email = ? OR username = ?',
    [email, username]
  );
  if (duplicate) {
    if (req.file) removeOldPhoto(`/uploads/${req.file.filename}`);
    throw ApiError.conflict(
      duplicate.email === email ? 'A user with this email already exists' : 'This username is already taken'
    );
  }

  const hash = await bcrypt.hash(password, ROUNDS);
  const photoUrl = buildPhotoUrl(req) || null;
  const result = await query(
    `INSERT INTO users (full_name, email, username, password_hash, role_id, photo_url, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [fullName, email, username, hash, roleId, photoUrl, isActive === undefined ? 1 : Number(isActive)]
  );

  await logAudit({
    userId: req.user.id,
    action: 'user.create',
    entityType: 'user',
    entityId: result.insertId,
    details: { email, username, roleId, hasPhoto: Boolean(photoUrl) },
    ipAddress: req.ip,
  });

  const created = await queryOne(
    `SELECT ${USER_SELECT} FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?`,
    [result.insertId]
  );
  return sendCreated(res, { user: created }, 'User created successfully');
});

export const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await queryOne(
    `SELECT u.id, u.role_id AS roleId, u.is_active AS isActive, u.photo_url AS photoUrl, r.name AS role
       FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?`,
    [id]
  );
  if (!existing) {
    if (req.file) removeOldPhoto(`/uploads/${req.file.filename}`);
    throw ApiError.notFound('User not found');
  }

  const { fullName, email, username, password, roleId, isActive } = req.body;
  const sets = [];
  const values = [];

  if (email !== undefined) {
    const duplicate = await queryOne('SELECT id FROM users WHERE email = ? AND id <> ?', [email, id]);
    if (duplicate) {
      if (req.file) removeOldPhoto(`/uploads/${req.file.filename}`);
      throw ApiError.conflict('Email is already in use');
    }
    sets.push('email = ?');
    values.push(email);
  }
  if (username !== undefined) {
    const duplicate = await queryOne('SELECT id FROM users WHERE username = ? AND id <> ?', [username, id]);
    if (duplicate) {
      if (req.file) removeOldPhoto(`/uploads/${req.file.filename}`);
      throw ApiError.conflict('Username is already in use');
    }
    sets.push('username = ?');
    values.push(username);
  }
  if (fullName !== undefined) {
    sets.push('full_name = ?');
    values.push(fullName);
  }

  let nextRole = existing.role;
  if (roleId !== undefined) {
    const role = await ensureRoleExists(roleId);
    nextRole = role.name;
    sets.push('role_id = ?');
    values.push(roleId);
  }

  let nextActive = existing.isActive;
  if (isActive !== undefined) {
    nextActive = Number(isActive);
    sets.push('is_active = ?');
    values.push(nextActive);
  }

  const photoUrl = buildPhotoUrl(req);
  if (photoUrl) {
    sets.push('photo_url = ?');
    values.push(photoUrl);
  }

  let passwordChanged = false;
  if (password !== undefined && password !== '') {
    const hash = await bcrypt.hash(password, ROUNDS);
    sets.push('password_hash = ?');
    values.push(hash);
    passwordChanged = true;
  }

  if (sets.length === 0) {
    if (req.file) removeOldPhoto(`/uploads/${req.file.filename}`);
    throw ApiError.badRequest('No changes were provided');
  }

  const removingActiveAdmin =
    existing.role === 'administrator' &&
    existing.isActive &&
    (nextRole !== 'administrator' || !nextActive);
  if (removingActiveAdmin) {
    const remaining = await countActiveAdmins(Number(id));
    if (remaining === 0) {
      if (req.file) removeOldPhoto(`/uploads/${req.file.filename}`);
      throw ApiError.badRequest('At least one active administrator must remain');
    }
  }

  await query(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, [...values, id]);
  if (passwordChanged) await incrementTokenVersion(id);
  if (photoUrl && existing.photoUrl && existing.photoUrl !== photoUrl) {
    removeOldPhoto(existing.photoUrl);
  }
  const { password: _password, ...safeChanges } = req.body;
  await logAudit({
    userId: req.user.id,
    action: 'user.update',
    entityType: 'user',
    entityId: id,
    details: { changes: { ...safeChanges, photoUpdated: Boolean(photoUrl) } },
    ipAddress: req.ip,
  });

  const updated = await queryOne(
    `SELECT ${USER_SELECT} FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?`,
    [id]
  );
  return sendSuccess(res, { user: updated }, 'User updated successfully');
});

export const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (Number(id) === req.user.id) {
    throw ApiError.badRequest('You cannot deactivate your own account');
  }

  const existing = await queryOne(
    `SELECT u.id, u.is_active AS isActive, r.name AS role
       FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?`,
    [id]
  );
  if (!existing) throw ApiError.notFound('User not found');

  if (existing.role === 'administrator' && existing.isActive) {
    const remaining = await countActiveAdmins(Number(id));
    if (remaining === 0) throw ApiError.badRequest('At least one active administrator must remain');
  }

  await query('UPDATE users SET is_active = 0 WHERE id = ?', [id]);
  await logAudit({
    userId: req.user.id,
    action: 'user.deactivate',
    entityType: 'user',
    entityId: id,
    ipAddress: req.ip,
  });

  return sendSuccess(res, null, 'User deactivated successfully');
});
