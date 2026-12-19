-- Idempotent migration: records each "restart fines from zero" action.
-- A reset marks a cutoff so meetings finalized before it never regenerate fines.

CREATE TABLE IF NOT EXISTS fine_resets (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  reset_by INT UNSIGNED NULL,
  reset_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_fine_id BIGINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_fine_resets_reset_at (reset_at),
  CONSTRAINT fk_fine_resets_user FOREIGN KEY (reset_by) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
