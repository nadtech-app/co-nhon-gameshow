-- Vai trò moderator (ADR 0010): role 'mod'; đại lý thuộc tối đa 1 moderator (users.moderator_id).
-- SQLite không sửa được CHECK → dựng lại bảng users như 0003 (giữ nguyên id để khoá ngoại các bảng khác khớp lại).
PRAGMA defer_foreign_keys = true;
CREATE TABLE users_tmp AS SELECT * FROM users;
DROP TABLE users;
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'mod', 'agent')),
  agent_code TEXT UNIQUE,
  name TEXT NOT NULL,
  zalo TEXT,
  phone TEXT,
  email TEXT,
  bank_bin TEXT,
  bank_name TEXT,
  account_no TEXT,
  account_name TEXT,
  address TEXT,
  cccd_key TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  paused INTEGER NOT NULL DEFAULT 0,
  password_enc TEXT,
  moderator_id INTEGER REFERENCES users(id)
);
INSERT INTO users (id, username, password_hash, role, agent_code, name, zalo, phone, email, bank_bin, bank_name, account_no, account_name, address, cccd_key, active, created_at, paused, password_enc)
  SELECT id, username, password_hash, role, agent_code, name, zalo, phone, email, bank_bin, bank_name, account_no, account_name, address, cccd_key, active, created_at, paused, password_enc FROM users_tmp;
DROP TABLE users_tmp;
CREATE INDEX users_moderator ON users (moderator_id);
