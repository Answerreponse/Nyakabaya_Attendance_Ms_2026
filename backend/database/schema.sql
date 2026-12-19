SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS roles (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(50) NOT NULL,
  description VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_roles_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS permissions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(80) NOT NULL,
  description VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_permissions_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id INT UNSIGNED NOT NULL,
  permission_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (role_id, permission_id),
  KEY idx_role_permissions_permission (permission_id),
  CONSTRAINT fk_role_permissions_role FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE CASCADE,
  CONSTRAINT fk_role_permissions_permission FOREIGN KEY (permission_id) REFERENCES permissions (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  username VARCHAR(60) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role_id INT UNSIGNED NOT NULL,
  photo_url VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_username (username),
  KEY idx_users_role (role_id),
  KEY idx_users_active (is_active),
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles (id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS members (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  member_code VARCHAR(30) NOT NULL,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(80) NOT NULL,
  gender ENUM('male','female','other') NOT NULL,
  phone VARCHAR(30) NULL,
  email VARCHAR(190) NULL,
  date_of_birth DATE NULL,
  address VARCHAR(255) NULL,
  photo_url VARCHAR(255) NULL,
  notes TEXT NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  registered_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_members_code (member_code),
  UNIQUE KEY uq_members_email (email),
  KEY idx_members_name (first_name, last_name),
  KEY idx_members_status (status),
  KEY idx_members_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS attendance_sessions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  year SMALLINT UNSIGNED NOT NULL,
  month TINYINT UNSIGNED NOT NULL,
  status ENUM('draft','in_progress','completed') NOT NULL DEFAULT 'draft',
  notes VARCHAR(255) NULL,
  created_by INT UNSIGNED NOT NULL,
  finalized_by INT UNSIGNED NULL,
  finalized_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sessions_year_month (year, month),
  KEY idx_sessions_status (status),
  KEY idx_sessions_year (year),
  CONSTRAINT chk_sessions_month CHECK (month BETWEEN 1 AND 12),
  CONSTRAINT chk_sessions_year CHECK (year BETWEEN 1900 AND 2200),
  CONSTRAINT fk_sessions_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_sessions_finalized_by FOREIGN KEY (finalized_by) REFERENCES users (id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS attendance_records (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  session_id INT UNSIGNED NOT NULL,
  member_id INT UNSIGNED NOT NULL,
  status ENUM('present','absent','excused') NOT NULL,
  notes VARCHAR(255) NULL,
  recorded_by INT UNSIGNED NOT NULL,
  recorded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_records_session_member (session_id, member_id),
  KEY idx_records_session_status (session_id, status),
  KEY idx_records_member (member_id),
  KEY idx_records_status (status),
  KEY idx_records_recorded_by (recorded_by),
  CONSTRAINT fk_records_session FOREIGN KEY (session_id) REFERENCES attendance_sessions (id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_records_member FOREIGN KEY (member_id) REFERENCES members (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_records_recorded_by FOREIGN KEY (recorded_by) REFERENCES users (id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS attendance_fines (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  member_id INT UNSIGNED NOT NULL,
  session_id INT UNSIGNED NOT NULL,
  amount DECIMAL(10,2) NOT NULL DEFAULT 2000.00,
  original_amount DECIMAL(10,2) NOT NULL DEFAULT 2000.00,
  status ENUM('unpaid','paid','reversed','refunded') NOT NULL DEFAULT 'unpaid',
  created_by INT UNSIGNED NOT NULL,
  confirmed_by INT UNSIGNED NULL,
  confirmed_at DATETIME NULL,
  reversed_by INT UNSIGNED NULL,
  reversed_at DATETIME NULL,
  reversal_reason VARCHAR(255) NULL,
  deadline_session_id INT UNSIGNED NULL,
  deadline_year SMALLINT UNSIGNED NULL,
  deadline_month TINYINT UNSIGNED NULL,
  increased TINYINT(1) NOT NULL DEFAULT 0,
  increased_at DATETIME NULL,
  increased_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_fines_member_session (member_id, session_id),
  KEY idx_fines_status (status),
  KEY idx_fines_session (session_id),
  KEY idx_fines_member_status (member_id, status),
  KEY idx_fines_deadline (deadline_session_id),
  CONSTRAINT chk_fines_amount CHECK (amount > 0),
  CONSTRAINT chk_fines_original_amount CHECK (original_amount > 0),
  CONSTRAINT chk_fines_deadline_month CHECK (deadline_month IS NULL OR deadline_month BETWEEN 1 AND 12),
  CONSTRAINT fk_fines_member FOREIGN KEY (member_id) REFERENCES members (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_fines_session FOREIGN KEY (session_id) REFERENCES attendance_sessions (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_fines_deadline_session FOREIGN KEY (deadline_session_id) REFERENCES attendance_sessions (id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_fines_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_fines_confirmed_by FOREIGN KEY (confirmed_by) REFERENCES users (id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_fines_reversed_by FOREIGN KEY (reversed_by) REFERENCES users (id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_fines_increased_by FOREIGN KEY (increased_by) REFERENCES users (id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
  CONSTRAINT chk_fine_increase_step CHECK (increase_step = 1),
  CONSTRAINT chk_fine_increase_amount CHECK (to_amount = 4000.00),
  CONSTRAINT fk_fine_increases_fine FOREIGN KEY (fine_id) REFERENCES attendance_fines (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_fine_increases_trigger FOREIGN KEY (trigger_session_id) REFERENCES attendance_sessions (id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_fine_increases_deadline FOREIGN KEY (deadline_session_id) REFERENCES attendance_sessions (id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_fine_increases_reversed_by FOREIGN KEY (reversed_by) REFERENCES users (id) ON UPDATE CASCADE ON DELETE SET NULL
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
  approved_by INT UNSIGNED NULL,
  approved_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_fine_adjustments_fine (fine_id, type),
  CONSTRAINT fk_fine_adjustments_fine FOREIGN KEY (fine_id) REFERENCES attendance_fines (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_fine_adjustments_user FOREIGN KEY (actor_id) REFERENCES users (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_fine_adjustments_approver FOREIGN KEY (approved_by) REFERENCES users (id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fine_resets (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  reset_by INT UNSIGNED NULL,
  reset_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_fine_id BIGINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_fine_resets_reset_at (reset_at),
  CONSTRAINT fk_fine_resets_user FOREIGN KEY (reset_by) REFERENCES users (id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(60) NOT NULL,
  entity_id VARCHAR(60) NULL,
  details JSON NULL,
  ip_address VARCHAR(64) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_user (user_id),
  KEY idx_audit_entity (entity_type, entity_id),
  KEY idx_audit_created (created_at),
  KEY idx_audit_action (action),
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users (id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS system_settings (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  setting_key VARCHAR(80) NOT NULL,
  setting_value TEXT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_settings_key (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
