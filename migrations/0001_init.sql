-- Tiền: số nguyên VND. Thời gian lưu UTC (CURRENT_TIMESTAMP). session_key = 'YYYY-MM-DD_S' | 'YYYY-MM-DD_C'.

CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'agent')),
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
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE session_overrides (
  date TEXT NOT NULL,
  slot TEXT NOT NULL CHECK (slot IN ('S', 'C')),
  start TEXT NOT NULL,
  end TEXT NOT NULL,
  PRIMARY KEY (date, slot)
);

-- Mã giao dịch 6 số dùng chung cho tịch và chi trả, để không bao giờ trùng.
CREATE TABLE txn_codes (
  code TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE bet_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_id INTEGER NOT NULL REFERENCES users(id),
  session_key TEXT NOT NULL,
  player_name TEXT NOT NULL,
  player_phone TEXT NOT NULL,
  animal INTEGER NOT NULL CHECK (animal BETWEEN 1 AND 36),
  amount INTEGER NOT NULL CHECK (amount > 0),
  deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX bet_logs_agent ON bet_logs (agent_id, session_key);
CREATE INDEX bet_logs_phone ON bet_logs (player_phone);

-- lines: JSON {"<con>": tiền}. Tịch bất biến sau khi nộp; chỉ status đổi.
CREATE TABLE tiches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_id INTEGER NOT NULL REFERENCES users(id),
  session_key TEXT NOT NULL,
  txn_id TEXT NOT NULL UNIQUE,
  total INTEGER NOT NULL CHECK (total > 0),
  lines TEXT NOT NULL,
  photo_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed')),
  confirmed_at TEXT,
  confirmed_by TEXT,
  bank_ref TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX tiches_session ON tiches (session_key, status);
CREATE INDEX tiches_agent ON tiches (agent_id, session_key);

-- Log thô mọi thông báo ngân hàng; UNIQUE(provider, ref) chống xử lý trùng.
CREATE TABLE bank_txns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  provider TEXT NOT NULL,
  ref TEXT NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('in', 'out')),
  amount INTEGER NOT NULL,
  content TEXT NOT NULL,
  raw TEXT NOT NULL,
  matched_kind TEXT,
  matched_id INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (provider, ref)
);

CREATE TABLE draws (
  session_key TEXT PRIMARY KEY,
  animal INTEGER NOT NULL CHECK (animal BETWEEN 1 AND 36),
  announced_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  announced_by INTEGER NOT NULL REFERENCES users(id)
);

CREATE TABLE cau_thai (
  id INTEGER PRIMARY KEY CHECK (id BETWEEN 1 AND 50),
  content TEXT NOT NULL DEFAULT ''
);
WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 50)
INSERT INTO cau_thai (id) SELECT i FROM n;

CREATE TABLE cau_thai_assign (
  session_key TEXT PRIMARY KEY,
  cau_id INTEGER NOT NULL REFERENCES cau_thai(id)
);

-- kind: 'win' (ref = session_key) | 'commission' (ref = 'season:<start>_<end>')
CREATE TABLE payouts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL CHECK (kind IN ('win', 'commission')),
  ref TEXT NOT NULL,
  agent_id INTEGER NOT NULL REFERENCES users(id),
  amount INTEGER NOT NULL CHECK (amount > 0),
  detail TEXT NOT NULL DEFAULT '{}',
  txn_id TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid')),
  paid_at TEXT,
  paid_by TEXT,
  bank_ref TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (kind, ref, agent_id)
);

CREATE TABLE loto_codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  agent_id INTEGER NOT NULL REFERENCES users(id),
  bet_log_id INTEGER NOT NULL REFERENCES bet_logs(id),
  numbers TEXT NOT NULL,
  player_name TEXT NOT NULL,
  player_phone TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled')),
  drawn INTEGER NOT NULL DEFAULT 0,
  prize TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (date, numbers)
);
CREATE INDEX loto_codes_agent ON loto_codes (date, agent_id, status);

CREATE TABLE loto_draws (
  date TEXT PRIMARY KEY,
  drawn_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  drawn_by INTEGER NOT NULL REFERENCES users(id)
);
