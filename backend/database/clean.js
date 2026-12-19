import mysql from 'mysql2/promise';
import config from '../src/config/env.js';

const ATTENDANCE_YEAR = '2024';

const TABLES = [
  'fine_adjustments',
  'fine_payment_confirmations',
  'fine_increase_history',
  'fine_resets',
  'attendance_fines',
  'attendance_records',
  'attendance_sessions',
  'members',
];

async function main() {
  const confirmed = process.argv.includes('--yes') || process.env.CONFIRM_CLEAN === 'yes';
  if (!confirmed) {
    console.error('Refusing to remove data without confirmation.');
    console.error('Run: npm run db:clean -- --yes');
    process.exit(1);
  }

  const connection = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: config.db.database,
    multipleStatements: true,
  });

  try {
    const [tableRows] = await connection.query('SHOW TABLES');
    const existingTables = new Set(tableRows.map((row) => Object.values(row)[0]));

    await connection.query('SET FOREIGN_KEY_CHECKS = 0');
    for (const table of TABLES) {
      if (!existingTables.has(table)) {
        console.log(`Skipped missing table ${table}`);
        continue;
      }
      await connection.query(`TRUNCATE TABLE \`${table}\``);
      console.log(`Cleared ${table}`);
    }
    await connection.query(
      `INSERT INTO system_settings (setting_key, setting_value)
       VALUES ('current_attendance_year', ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [ATTENDANCE_YEAR]
    );
    console.log(`Attendance year set to ${ATTENDANCE_YEAR}`);
    console.log('Test members, meetings, attendance and fine records removed.');
    console.log('Users, roles, permissions and other settings were not changed.');
  } finally {
    await connection.query('SET FOREIGN_KEY_CHECKS = 1').catch(() => {});
    await connection.end();
  }
}

main().catch((error) => {
  console.error('Data cleanup failed:', error.message);
  process.exit(1);
});
