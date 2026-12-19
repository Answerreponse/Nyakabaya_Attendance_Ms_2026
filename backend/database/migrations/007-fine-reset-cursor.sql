-- Idempotent migration: adds the fine cursor used to hide records
-- that existed before the latest "restart from zero" on the Fines page.

SET @sql = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE fine_resets ADD COLUMN last_fine_id BIGINT UNSIGNED NOT NULL DEFAULT 0 AFTER reset_at',
  'SELECT 1')
  FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'fine_resets' AND COLUMN_NAME = 'last_fine_id');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
