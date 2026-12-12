import fs from "node:fs";
import path from "node:path";

export type Param = string | number | null;
export type RunResult = { changes: number; lastRowId: number };
type Row = Record<string, unknown>;

interface Driver {
  all(sql: string, params: Param[]): Promise<Row[]>;
  run(sql: string, params: Param[]): Promise<RunResult>;
}

let driver: Promise<Driver> | undefined;
const getDriver = () => (driver ??= createDriver());

async function createDriver(): Promise<Driver> {
  const { CLOUDFLARE_ACCOUNT_ID: acc, D1_DATABASE_ID: db, CLOUDFLARE_API_TOKEN: token } = process.env;
  if (acc && db && token) return httpDriver(acc, db, token);
  // Production (Workers/Vercel) không có ổ đĩa bền: SQLite ở đó sẽ mất dữ liệu.
  if (process.env.VERCEL || process.env.NODE_ENV === "production")
    throw new Error("Thiếu CLOUDFLARE_ACCOUNT_ID / D1_DATABASE_ID / CLOUDFLARE_API_TOKEN trên môi trường production");
  return sqliteDriver(process.env.SQLITE_FILE ?? ".data/dev.sqlite");
}

/** D1 qua REST API: mỗi câu lệnh là 1 request, không có transaction nhiều bước (ADR 0001). */
function httpDriver(acc: string, db: string, token: string): Driver {
  const url = `https://api.cloudflare.com/client/v4/accounts/${acc}/d1/database/${db}/query`;
  async function query(sql: string, params: Param[]) {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ sql, params }),
      cache: "no-store",
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(`D1 lỗi: ${JSON.stringify(json.errors ?? json)}`);
    return json.result[0] as { results?: Row[]; meta?: { changes?: number; last_row_id?: number } };
  }
  return {
    all: async (sql, params) => (await query(sql, params)).results ?? [],
    run: async (sql, params) => {
      const r = await query(sql, params);
      return { changes: r.meta?.changes ?? 0, lastRowId: r.meta?.last_row_id ?? 0 };
    },
  };
}

async function sqliteDriver(file: string): Promise<Driver> {
  const { DatabaseSync } = await import("node:sqlite");
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA foreign_keys = ON");
  // Cùng bảng d1_migrations với wrangler để 2 môi trường chạy chung file migration.
  db.exec(
    "CREATE TABLE IF NOT EXISTS d1_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TEXT DEFAULT CURRENT_TIMESTAMP)",
  );
  const dir = path.join(process.cwd(), "migrations");
  const done = new Set(db.prepare("SELECT name FROM d1_migrations").all().map((r) => r.name));
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(f)) continue;
    db.exec(fs.readFileSync(path.join(dir, f), "utf8"));
    db.prepare("INSERT INTO d1_migrations (name) VALUES (?)").run(f);
  }
  return {
    all: async (sql, params) => db.prepare(sql).all(...params) as Row[],
    run: async (sql, params) => {
      const r = db.prepare(sql).run(...params);
      return { changes: Number(r.changes), lastRowId: Number(r.lastInsertRowid) };
    },
  };
}

export async function all<T>(sql: string, params: Param[] = []): Promise<T[]> {
  return (await (await getDriver()).all(sql, params)) as T[];
}

export async function first<T>(sql: string, params: Param[] = []): Promise<T | undefined> {
  return (await all<T>(sql, params))[0];
}

export async function run(sql: string, params: Param[] = []): Promise<RunResult> {
  return (await getDriver()).run(sql, params);
}
