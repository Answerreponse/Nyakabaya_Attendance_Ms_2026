import { query, queryOne } from '../config/db.js';
import { DEFAULT_SETTINGS, EDITABLE_SETTING_KEYS } from '../config/defaults.js';

export { DEFAULT_SETTINGS };

const EDITABLE_KEYS = new Set(EDITABLE_SETTING_KEYS);

export const PUBLIC_SETTING_KEYS = [
  'system_name',
  'default_language',
  'default_theme',
  'current_attendance_year',
  'allow_draft_attendance',
  'require_notes_for_absence',
  'allow_member_self_registration',
];

export async function getSettingsMap() {
  const rows = await query('SELECT setting_key, setting_value FROM system_settings');
  const map = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    if (!row.setting_key.startsWith('token_version:')) map[row.setting_key] = row.setting_value;
  }
  return map;
}

export async function getPublicSettings() {
  const settings = await getSettingsMap();
  return Object.fromEntries(PUBLIC_SETTING_KEYS.map((key) => [key, settings[key]]));
}

export async function getSetting(key, fallback = null) {
  const row = await queryOne('SELECT setting_value FROM system_settings WHERE setting_key = ?', [key]);
  return row ? row.setting_value : fallback;
}

export async function updateSettings(settings, connection = null) {
  const executor = connection ? connection.query.bind(connection) : query;
  const entries = Object.entries(settings).filter(([key]) => EDITABLE_KEYS.has(key));

  for (const [key, value] of entries) {
    const normalized = value === null || value === undefined ? null : String(value);
    await executor(
      `INSERT INTO system_settings (setting_key, setting_value)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [key, normalized]
    );
  }

  return getSettingsMap();
}

export function isEditableSetting(key) {
  return EDITABLE_KEYS.has(key);
}
