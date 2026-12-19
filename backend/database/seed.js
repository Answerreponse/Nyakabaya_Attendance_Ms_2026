import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import config from '../src/config/env.js';
import { DEFAULT_SETTINGS } from '../src/config/defaults.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PERMISSIONS = [
  ['members.view', 'View family members'],
  ['members.create', 'Register family members'],
  ['members.update', 'Edit family members and their status'],
  ['attendance.view', 'View attendance sessions and records'],
  ['attendance.create', 'Create and update attendance sessions'],
  ['attendance.record', 'Record and edit attendance'],
  ['attendance.finalize', 'Finalize attendance sessions'],
  ['attendance.reopen', 'Reopen finalized attendance sessions'],
  ['fines.view', 'View absence fines and payment status'],
  ['fines.confirm', 'Confirm that a member has paid an absence fine'],
  ['reports.view', 'View attendance reports'],
  ['reports.export', 'Export and print attendance reports'],
  ['users.manage', 'Manage user accounts and roles'],
  ['audit.view', 'View audit logs'],
  ['settings.view', 'View system settings'],
  ['settings.manage', 'Change system settings'],
];

const ROLES = [
  ['administrator', 'Full access to every feature of the system'],
  ['attendance_recorder', 'Can manage members and record attendance'],
  ['viewer', 'Read-only access to members and reports'],
];

const ROLE_PERMISSIONS = {
  administrator: PERMISSIONS.map(([name]) => name),
  attendance_recorder: [
    'members.view',
    'attendance.view',
    'attendance.create',
    'attendance.record',
    'fines.view',
    'reports.view',
    'reports.export',
  ],
  viewer: ['members.view', 'attendance.view', 'fines.view', 'reports.view'],
};

export async function seedDatabase(connection, options = {}) {
  const { createAdmin = true, log = console.log } = options;

  for (const [name, description] of ROLES) {
    await connection.query(
      `INSERT INTO roles (name, description) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE description = VALUES(description)`,
      [name, description]
    );
  }

  for (const [name, description] of PERMISSIONS) {
    await connection.query(
      `INSERT INTO permissions (name, description) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE description = VALUES(description)`,
      [name, description]
    );
  }

  const [roleRows] = await connection.query('SELECT id, name FROM roles');
  const roleIdByName = new Map(roleRows.map((row) => [row.name, row.id]));
  const [permissionRows] = await connection.query('SELECT id, name FROM permissions');
  const permissionIdByName = new Map(permissionRows.map((row) => [row.name, row.id]));

  for (const [roleName, permissionNames] of Object.entries(ROLE_PERMISSIONS)) {
    const roleId = roleIdByName.get(roleName);
    for (const permissionName of permissionNames) {
      const permissionId = permissionIdByName.get(permissionName);
      if (!roleId || !permissionId) continue;
      await connection.query(
        `INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)`,
        [roleId, permissionId]
      );
    }
  }

  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await connection.query(
      `INSERT IGNORE INTO system_settings (setting_key, setting_value) VALUES (?, ?)`,
      [key, value]
    );
  }

  if (createAdmin) {
    const adminRoleId = roleIdByName.get('administrator');
    const [existing] = await connection.query(
      'SELECT id FROM users WHERE email = ? OR username = ? LIMIT 1',
      [config.admin.email, config.admin.username]
    );

    if (existing.length === 0) {
      const hash = await bcrypt.hash(config.admin.password, 12);
      await connection.query(
        `INSERT INTO users (full_name, email, username, password_hash, role_id, is_active)
         VALUES (?, ?, ?, ?, ?, 1)`,
        [config.admin.fullName, config.admin.email, config.admin.username, hash, adminRoleId]
      );
      log(`Administrator created: ${config.admin.email} (username: ${config.admin.username})`);
      log('Change the administrator password after the first login.');
    } else {
      log(`Administrator account already exists: ${config.admin.email}`);
    }
  }

  log(`Seed complete: ${ROLES.length} roles, ${PERMISSIONS.length} permissions.`);
}

async function main() {
  const connection = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: config.db.database,
    multipleStatements: true,
  });

  try {
    await seedDatabase(connection);
  } finally {
    await connection.end();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  main().catch((error) => {
    console.error('Seeding failed:', error.message);
    process.exit(1);
  });
}
