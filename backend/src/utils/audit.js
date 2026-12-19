import { query } from '../config/db.js';
import { logger } from './logger.js';

export async function logAudit({
  userId = null,
  action,
  entityType,
  entityId = null,
  details = null,
  ipAddress = null,
  connection = null,
}) {
  const sql = `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
               VALUES (?, ?, ?, ?, ?, ?)`;
  const params = [
    userId,
    action,
    entityType,
    entityId === null ? null : String(entityId),
    details ? JSON.stringify(details) : null,
    ipAddress,
  ];

  try {
    if (connection) {
      await connection.query(sql, params);
    } else {
      await query(sql, params);
    }
  } catch (error) {
    logger.error('Failed to write audit log', error);
  }
}

export default logAudit;
