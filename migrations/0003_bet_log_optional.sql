-- Ghi cược không ràng buộc khi submit: con = 0 nghĩa là chưa chọn, tiền = 0 được phép.
-- Chép ra bảng tạm rồi chép lại vào bet_logs mới, để khoá ngoại loto_codes → bet_logs khớp lại trong cùng giao dịch.
PRAGMA defer_foreign_keys = true;
CREATE TABLE bet_logs_tmp AS SELECT * FROM bet_logs;
DROP TABLE bet_logs;
CREATE TABLE bet_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_id INTEGER NOT NULL REFERENCES users(id),
  session_key TEXT NOT NULL,
  player_name TEXT NOT NULL,
  player_phone TEXT NOT NULL,
  animal INTEGER NOT NULL CHECK (animal BETWEEN 0 AND 36),
  amount INTEGER NOT NULL CHECK (amount >= 0),
  deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO bet_logs (id, agent_id, session_key, player_name, player_phone, animal, amount, deleted, created_at)
  SELECT id, agent_id, session_key, player_name, player_phone, animal, amount, deleted, created_at FROM bet_logs_tmp;
DROP TABLE bet_logs_tmp;
CREATE INDEX bet_logs_agent ON bet_logs (agent_id, session_key);
CREATE INDEX bet_logs_phone ON bet_logs (player_phone);
