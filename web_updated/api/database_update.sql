-- ============================================================
-- UBA Schedule — Database Update: Add is_admin field
-- ============================================================
USE uba_schedule;

-- Add is_admin column to users table
ALTER TABLE users 
    ADD COLUMN is_admin TINYINT(1) NOT NULL DEFAULT 0 AFTER password_hash;

-- Make the first user admin (or create a default admin if no users)
-- Run this after your existing data is set up:
-- UPDATE users SET is_admin = 1 WHERE id = 1;
-- Or create a dedicated admin account:
-- INSERT INTO users (username, full_name, password_hash, is_admin) VALUES
--   ('admin', 'Administrator', '$2y$12$HASH_HERE', 1);
