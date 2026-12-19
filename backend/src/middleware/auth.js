import jwt from 'jsonwebtoken';
import config from '../config/env.js';
import { queryOne, query } from '../config/db.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getTokenVersion } from '../utils/tokenVersion.js';
import { readSessionCookie, setSessionCookie } from '../utils/sessionCookie.js';

export const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw ApiError.unauthorized('Authentication token is missing');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, config.jwt.secret, { algorithms: ['HS256'] });
  } catch {
    throw ApiError.unauthorized('Authentication token is invalid or has expired');
  }

  const sessionId = readSessionCookie(req);
  if (!decoded.sid || !sessionId || sessionId !== decoded.sid) {
    throw ApiError.unauthorized('This session has ended. Please sign in again.');
  }

  const user = await queryOne(
    `SELECT u.id, u.full_name, u.email, u.username, u.is_active, u.role_id,
            r.name AS role_name
       FROM users u
       JOIN roles r ON r.id = u.role_id
      WHERE u.id = ?`,
    [decoded.sub]
  );

  if (!user) throw ApiError.unauthorized('User account no longer exists');
  if (!user.is_active) throw ApiError.forbidden('User account is deactivated');

  if (decoded.ver !== undefined) {
    const currentVersion = await getTokenVersion(decoded.sub);
    if (Number(decoded.ver) !== currentVersion) {
      throw ApiError.unauthorized('This session has ended. Please sign in again.');
    }
  }

  const permissions = await query(
    `SELECT p.name
       FROM role_permissions rp
       JOIN permissions p ON p.id = rp.permission_id
      WHERE rp.role_id = ?`,
    [user.role_id]
  );

  req.user = {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    username: user.username,
    roleId: user.role_id,
    role: user.role_name,
    permissions: permissions.map((row) => row.name),
  };

  setSessionCookie(res, decoded.sid);
  next();
});

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) {
      return next(ApiError.forbidden('Your role does not allow this action'));
    }
    return next();
  };
}

export function requirePermission(...permissions) {
  return (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (req.user.role === 'administrator') return next();
    const allowed = permissions.every((permission) => req.user.permissions.includes(permission));
    if (!allowed) return next(ApiError.forbidden('You do not have permission to perform this action'));
    return next();
  };
}

export function isAdmin(user) {
  return user?.role === 'administrator';
}
