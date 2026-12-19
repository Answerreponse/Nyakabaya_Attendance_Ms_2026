import { query, queryOne } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';
import { logAudit } from '../utils/audit.js';

export const listAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const conditions = [];
  const values = [];

  if (req.query.search) {
    conditions.push('(a.action LIKE ? OR a.entity_type LIKE ? OR u.full_name LIKE ?)');
    const term = `%${req.query.search.trim()}%`;
    values.push(term, term, term);
  }
  if (req.query.action) {
    conditions.push('a.action = ?');
    values.push(req.query.action);
  }
  if (req.query.entityType) {
    conditions.push('a.entity_type = ?');
    values.push(req.query.entityType);
  }
  if (req.query.userId) {
    conditions.push('a.user_id = ?');
    values.push(Number(req.query.userId));
  }
  if (req.query.from) {
    conditions.push('a.created_at >= ?');
    values.push(req.query.from);
  }
  if (req.query.to) {
    conditions.push('a.created_at <= ?');
    values.push(req.query.to);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id ${where}`,
    values
  );
  const logs = await query(
    `SELECT a.id, a.user_id AS userId, u.full_name AS userName, a.action,
            a.entity_type AS entityType, a.entity_id AS entityId, a.details,
            a.ip_address AS ipAddress, a.created_at AS createdAt
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.user_id
       ${where}
      ORDER BY a.created_at DESC, a.id DESC
      LIMIT ? OFFSET ?`,
    [...values, limit, offset]
  );

  const actions = await query('SELECT DISTINCT action FROM audit_logs ORDER BY action ASC');

  void logAudit({
    userId: req.user.id,
    action: 'audit.view',
    entityType: 'audit_logs',
    entityId: 'global',
    ipAddress: req.ip,
  });

  return sendSuccess(
    res,
    { logs, actions: actions.map((row) => row.action) },
    'OK',
    200,
    buildPaginationMeta(Number(countRow.total), page, limit)
  );
});
