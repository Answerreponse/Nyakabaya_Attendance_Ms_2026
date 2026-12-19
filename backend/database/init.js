import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import config from '../src/config/env.js';
import { seedDatabase } from './seed.js';
import { reconcileFines, closePool } from '../src/services/fineService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function assertSafeDatabaseName(name) {
  if (!/^[A-Za-z0-9_]+$/.test(name)) {
    throw new Error('DB_NAME may only contain letters, numbers and underscores');
  }
}

async function main() {
  const databaseName = config.db.database;
  assertSafeDatabaseName(databaseName);

  const connection = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    multipleStatements: true,
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${databaseName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await connection.query(`USE \`${databaseName}\``);

    const schema = await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8');
    await connection.query(schema);
    console.log(`Schema applied to database "${databaseName}".`);

    await seedDatabase(connection);
    console.log('Roles, permissions and administrator account verified.');

    const migrationDir = path.join(__dirname, 'migrations');
    const migrations = (await fs.readdir(migrationDir)).filter((file) => file.endsWith('.sql')).sort();
    for (const migration of migrations) {
      const sql = await fs.readFile(path.join(migrationDir, migration), 'utf8');
      await connection.query(sql);
      console.log(`Migration applied: ${migration}`);
    }

    await reconcileFines(null, 'database-init');
    console.log('Fine records reconciled from completed meetings.');
    console.log('Database initialization completed successfully.');
  } finally {
    await connection.end();
    await closePool();
  }
}

main().catch((error) => {
  console.error('Database initialization failed:', error.message);
  process.exit(1);
});
