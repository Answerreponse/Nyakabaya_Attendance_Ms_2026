import { query, queryOne } from '../config/db.js';

const KEY_PREFIX = 'token_version:';

function keyFor(userId) {
  return `${KEY_PREFIX}${Number(userId)}`;
}

export async function getTokenVersion(userId) {
  const row = await queryOne('SELECT setting_value FROM system_settings WHERE setting_key = ?', [keyFor(userId)]);
  const version = Number(row?.setting_value);
  return Number.isFinite(version) && version > 0 ? Math.trunc(version) : 0;
}

export async function incrementTokenVersion(userId) {
  await query(
    `INSERT INTO system_settings (setting_key, setting_value) VALUES (?, '1')
     ON DUPLICATE KEY UPDATE setting_value = CAST(setting_value AS UNSIGNED) + 1`,
    [keyFor(userId)]
  );
}
