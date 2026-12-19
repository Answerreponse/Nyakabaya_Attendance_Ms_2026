-- Add profile photo to users
ALTER TABLE users
  ADD COLUMN photo_url VARCHAR(255) NULL AFTER role_id;
