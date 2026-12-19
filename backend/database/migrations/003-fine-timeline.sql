-- Idempotent migration: exact 2,000 / 4,000 RWF fine timeline.
-- Safe to run repeatedly on databases created by schema.sql or 002-fines.sql.

CREATE TABLE IF NOT EXISTS fine_increase_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  fine_id BIGINT UNSIGNED NOT NULL,
  increase_step TINYINT UNSIGNED NOT NULL DEFAULT 1,
  from_amount DECIMAL(10,2) NOT NULL,
  to_amount DECIMAL(10,2) NOT NULL,
  trigger_session_id INT UNSIGNED NULL,
  deadline_session_id INT UNSIGNED NULL,
  deadline_year SMALLINT UNSIGNED NULL,
  deadline_month TINYINT UNSIGNED NULL,
  reversed_at DATETIME NULL,
  reversed_by INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_fine_increase_step (fine_id, increase_step),
  KEY idx_fine_increases_fine (fine_id),
  KEY idx_fine_increases_trigger (trigger_session_id),
  CONSTRAINT fk_fine_increases_fine FOREIGN KEY (fine_id) REFERENCES attendance_fines (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_fine_increases_trigger FOREIGN KEY (trigger_session_id) REFERENCES attendance_sessions (id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_fine_increases_deadline FOREIGN KEY (deadline_session_id) REFERENCES attendance_sessions (id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_fine_increases_reversed_by FOREIGN KEY (reversed_by) REFERENCES users (id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @sql = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE attendance_fines ADD COLUMN original_amount DECIMAL(10,2) NOT NULL DEFAULT 2000.00 AFTER amount',
  'SELECT 1')
  FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'attendance_fines' AND COLUMN_NAME = 'original_amount');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE attendance_fines ADD COLUMN deadline_session_id INT UNSIGNED NULL AFTER reversal_reason',
  'SELECT 1')
  FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'attendance_fines' AND COLUMN_NAME = 'deadline_session_id');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE attendance_fines ADD COLUMN deadline_year SMALLINT UNSIGNED NULL AFTER deadline_session_id',
  'SELECT 1')
  FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'attendance_fines' AND COLUMN_NAME = 'deadline_year');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE attendance_fines ADD COLUMN deadline_month TINYINT UNSIGNED NULL AFTER deadline_year',
  'SELECT 1')
  FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'attendance_fines' AND COLUMN_NAME = 'deadline_month');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE attendance_fines ADD COLUMN increased TINYINT(1) NOT NULL DEFAULT 0 AFTER deadline_month',
  'SELECT 1')
  FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'attendance_fines' AND COLUMN_NAME = 'increased');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE attendance_fines ADD COLUMN increased_at DATETIME NULL AFTER increased',
  'SELECT 1')
  FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'attendance_fines' AND COLUMN_NAME = 'increased_at');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE attendance_fines ADD COLUMN increased_by INT UNSIGNED NULL AFTER increased_at',
  'SELECT 1')
  FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'attendance_fines' AND COLUMN_NAME = 'increased_by');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE fine_adjustments ADD COLUMN approved_by INT UNSIGNED NULL AFTER actor_id',
  'SELECT 1')
  FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'fine_adjustments' AND COLUMN_NAME = 'approved_by');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE fine_adjustments ADD COLUMN approved_at DATETIME NULL AFTER approved_by',
  'SELECT 1')
  FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'fine_adjustments' AND COLUMN_NAME = 'approved_at');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE attendance_fines ADD KEY idx_fines_deadline (deadline_session_id)',
  'SELECT 1')
  FROM information_schema.STATISTICS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'attendance_fines' AND INDEX_NAME = 'idx_fines_deadline');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE attendance_fines ADD CONSTRAINT fk_fines_deadline_session FOREIGN KEY (deadline_session_id) REFERENCES attendance_sessions (id) ON UPDATE CASCADE ON DELETE SET NULL',
  'SELECT 1')
  FROM information_schema.TABLE_CONSTRAINTS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'attendance_fines' AND CONSTRAINT_NAME = 'fk_fines_deadline_session');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE attendance_fines ADD CONSTRAINT fk_fines_increased_by FOREIGN KEY (increased_by) REFERENCES users (id) ON UPDATE CASCADE ON DELETE SET NULL',
  'SELECT 1')
  FROM information_schema.TABLE_CONSTRAINTS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'attendance_fines' AND CONSTRAINT_NAME = 'fk_fines_increased_by');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE fine_adjustments ADD CONSTRAINT fk_fine_adjustments_approver FOREIGN KEY (approved_by) REFERENCES users (id) ON UPDATE CASCADE ON DELETE SET NULL',
  'SELECT 1')
  FROM information_schema.TABLE_CONSTRAINTS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'fine_adjustments' AND CONSTRAINT_NAME = 'fk_fine_adjustments_approver');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(
  (SELECT COLUMN_DEFAULT FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'attendance_fines' AND COLUMN_NAME = 'amount') = '1000.00',
  'ALTER TABLE attendance_fines ALTER COLUMN amount SET DEFAULT 2000.00',
  'SELECT 1'));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) > 0,
  'ALTER TABLE fine_payment_confirmations DROP FOREIGN KEY fk_fine_payments_fine',
  'SELECT 1')
  FROM information_schema.TABLE_CONSTRAINTS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'fine_payment_confirmations' AND CONSTRAINT_NAME = 'fk_fine_payments_fine');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

ALTER TABLE fine_payment_confirmations
  ADD CONSTRAINT fk_fine_payments_fine FOREIGN KEY (fine_id) REFERENCES attendance_fines (id)
  ON UPDATE CASCADE ON DELETE RESTRICT;

SET @sql = (SELECT IF(COUNT(*) > 0,
  'ALTER TABLE fine_adjustments DROP FOREIGN KEY fk_fine_adjustments_fine',
  'SELECT 1')
  FROM information_schema.TABLE_CONSTRAINTS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'fine_adjustments' AND CONSTRAINT_NAME = 'fk_fine_adjustments_fine');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

ALTER TABLE fine_adjustments
  ADD CONSTRAINT fk_fine_adjustments_fine FOREIGN KEY (fine_id) REFERENCES attendance_fines (id)
  ON UPDATE CASCADE ON DELETE RESTRICT;

UPDATE attendance_fines
   SET original_amount = 2000.00
 WHERE original_amount IS NULL OR original_amount <> 2000.00;

UPDATE attendance_fines
   SET amount = 2000.00
 WHERE status = 'unpaid' AND increased = 0 AND amount < 2000.00;
