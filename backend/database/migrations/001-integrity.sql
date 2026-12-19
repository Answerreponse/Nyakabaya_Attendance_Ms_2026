-- Backward-compatible integrity and performance migration.
-- Safe to re-run: each ALTER is skipped when the index already exists.
-- Backup the database before running this against production data.

SET @email_index_exists = (
  SELECT COUNT(*) FROM information_schema.statistics
  WHERE table_schema = DATABASE() AND table_name = 'members' AND index_name = 'uq_members_email'
);
SET @add_email_index = IF(
  @email_index_exists = 0,
  'ALTER TABLE members ADD UNIQUE KEY uq_members_email (email)',
  'SELECT 1'
);
PREPARE stmt FROM @add_email_index;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @status_index_exists = (
  SELECT COUNT(*) FROM information_schema.statistics
  WHERE table_schema = DATABASE() AND table_name = 'attendance_records'
    AND index_name = 'idx_records_session_status'
);
SET @add_status_index = IF(
  @status_index_exists = 0,
  'ALTER TABLE attendance_records ADD KEY idx_records_session_status (session_id, status)',
  'SELECT 1'
);
PREPARE stmt FROM @add_status_index;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
