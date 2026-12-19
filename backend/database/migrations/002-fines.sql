CREATE TABLE IF NOT EXISTS attendance_fines (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  member_id INT UNSIGNED NOT NULL,
  session_id INT UNSIGNED NOT NULL,
  amount DECIMAL(10,2) NOT NULL DEFAULT 2000.00,
  status ENUM('unpaid','paid','reversed','refunded') NOT NULL DEFAULT 'unpaid',
  created_by INT UNSIGNED NOT NULL,
  confirmed_by INT UNSIGNED NULL,
  confirmed_at DATETIME NULL,
  reversed_by INT UNSIGNED NULL,
  reversed_at DATETIME NULL,
  reversal_reason VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_fines_member_session (member_id, session_id),
  KEY idx_fines_status (status),
  KEY idx_fines_session (session_id),
  KEY idx_fines_member_status (member_id, status),
  CONSTRAINT chk_fines_amount CHECK (amount > 0),
  CONSTRAINT fk_fines_member FOREIGN KEY (member_id) REFERENCES members (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_fines_session FOREIGN KEY (session_id) REFERENCES attendance_sessions (id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_fines_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_fines_confirmed_by FOREIGN KEY (confirmed_by) REFERENCES users (id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_fines_reversed_by FOREIGN KEY (reversed_by) REFERENCES users (id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fine_payment_confirmations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  fine_id BIGINT UNSIGNED NOT NULL,
  confirmed_by INT UNSIGNED NOT NULL,
  confirmed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  amount DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_fine_payment_confirmation (fine_id),
  KEY idx_fine_payments_confirmed_at (confirmed_at),
  CONSTRAINT fk_fine_payments_fine FOREIGN KEY (fine_id) REFERENCES attendance_fines (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_fine_payments_user FOREIGN KEY (confirmed_by) REFERENCES users (id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fine_adjustments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  fine_id BIGINT UNSIGNED NOT NULL,
  type ENUM('reversal','refund','reinstatement') NOT NULL,
  previous_status ENUM('unpaid','paid','reversed','refunded') NOT NULL,
  new_status ENUM('unpaid','paid','reversed','refunded') NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  reason VARCHAR(255) NOT NULL,
  actor_id INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_fine_adjustments_fine (fine_id, type),
  CONSTRAINT fk_fine_adjustments_fine FOREIGN KEY (fine_id) REFERENCES attendance_fines (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_fine_adjustments_user FOREIGN KEY (actor_id) REFERENCES users (id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO permissions (name, description) VALUES
  ('fines.view', 'View absence fines and payment status'),
  ('fines.confirm', 'Confirm that a member has paid an absence fine');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
  FROM roles r
  JOIN permissions p ON p.name = 'fines.view'
 WHERE r.name IN ('administrator', 'attendance_recorder', 'viewer');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
  FROM roles r
  JOIN permissions p ON p.name = 'fines.confirm'
 WHERE r.name = 'administrator';

SET @old_adjustment_index = (
  SELECT COUNT(*) FROM information_schema.statistics
   WHERE table_schema = DATABASE() AND table_name = 'fine_adjustments'
     AND index_name = 'uq_fine_adjustment_type'
);
SET @drop_old_adjustment_index = IF(
  @old_adjustment_index = 0,
  'SELECT 1',
  'ALTER TABLE fine_adjustments DROP INDEX uq_fine_adjustment_type'
);
PREPARE stmt FROM @drop_old_adjustment_index;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @adjustment_index = (
  SELECT COUNT(*) FROM information_schema.statistics
   WHERE table_schema = DATABASE() AND table_name = 'fine_adjustments'
     AND index_name = 'idx_fine_adjustments_fine'
);
SET @add_adjustment_index = IF(
  @adjustment_index = 0,
  'ALTER TABLE fine_adjustments ADD KEY idx_fine_adjustments_fine (fine_id, type)',
  'SELECT 1'
);
PREPARE stmt FROM @add_adjustment_index;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
