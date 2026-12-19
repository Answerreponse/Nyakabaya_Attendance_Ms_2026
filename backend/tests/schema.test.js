import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('schema keeps member, session and record integrity constraints', async () => {
  const schema = await readFile(path.join(root, 'database/schema.sql'), 'utf8');
  assert.match(schema, /UNIQUE KEY uq_members_code/);
  assert.match(schema, /UNIQUE KEY uq_members_email/);
  assert.match(schema, /UNIQUE KEY uq_sessions_year_month/);
  assert.match(schema, /UNIQUE KEY uq_records_session_member/);
  assert.match(schema, /KEY idx_records_session_status/);
  assert.match(schema, /CONSTRAINT fk_records_member FOREIGN KEY \(member_id\) REFERENCES members \(id\) ON UPDATE CASCADE ON DELETE RESTRICT/);
});

test('integrity migration is idempotent', async () => {
  const migration = await readFile(path.join(root, 'database/migrations/001-integrity.sql'), 'utf8');
  assert.match(migration, /information_schema\.statistics/);
  assert.equal((migration.match(/^PREPARE stmt FROM/gm) || []).length, 2);
});
