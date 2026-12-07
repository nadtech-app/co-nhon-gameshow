import { randomInt } from "node:crypto";
import { all, first, run } from "./db";
import { BANK_LOG_AGENT, logAgentEvent } from "./firestore";
import { formatVnd } from "./money";
import { notifyPayoutPaid } from "./push";
import { idsOverQuota, LOTO_PICK, lotoCount, lotoQuota, pickRandom, randomLotoNumbers } from "./loto";
import { commissionLines, linesTotal, parseLines, sumLines, winAmount, type Lines } from "./settlement";
import { addDays, openSession, vnToday, type Override } from "./time";

export type User = {
  id: number;
  username: string;
  role: "admin" | "mod" | "agent";
  agent_code: string | null;
  name: string;
  zalo: string | null;
  phone: string | null;
  email: string | null;
  bank_bin: string | null;
  bank_name: string | null;
  account_no: string | null;
  account_name: string | null;
  address: string | null;
  cccd_key: string | null;
  active: number;
  paused: number;
  moderator_id: number | null;
};

export type Tich = {
  id: number;
  agent_id: number;
  session_key: string;
  txn_id: string;
  total: number;
  lines: string;
  photo_key: string;
  status: "pending" | "confirmed";
  confirmed_at: string | null;
  confirmed_by: string | null;
  created_at: string;
};

export type Payout = {
  id: number;
  kind: "win" | "commission";
  ref: string;
  agent_id: number;
  amount: number;
  detail: string;
  txn_id: string;
  status: "pending" | "paid";
  paid_at: string | null;
  paid_by: string | null;
};

export const USER_COLS =
  "id, username, role, agent_code, name, zalo, phone, email, bank_bin, bank_name, account_no, account_name, address, cccd_key, active, paused, moderator_id";

// ---------- cài đặt ----------
export type Settings = {
  admin_bank_bin?: string;
  admin_bank_name?: string;
  admin_account_no?: string;
  admin_account_name?: string;
  season_start?: string;
  season_end?: string;
  /** session_key đợt admin đã đóng: chỉ đợt đó bị chặn, đợt sau tự mở. Giá trị khác (vd "0", "1" cũ) = không đóng. */
  sessions_closed?: string;
};

export async function getSettings(): Promise<Settings> {
  const rows = await all<{ key: string; value: string }>("SELECT key, value FROM settings");
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export async function setSetting(key: keyof Settings, value: string) {
  await run("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", [key, value]);
}

export async function getOverrides(dates: string[]): Promise<Override[]> {
  if (!dates.length) return [];
  return all<Override>(`SELECT date, slot, start, end FROM session_overrides WHERE date IN (${dates.map(() => "?").join(",")})`, dates);
}

/** Override quanh 1 ngày (hôm trước/hôm nay/hôm sau) — đủ cho mọi phép kiểm khung giờ. */
export const overridesAround = (date: string) => getOverrides([addDays(date, -1), date, addDays(date, 1)]);

/** Đợt đại lý được thao tác (mua, nộp tịch, sửa mã loto). `open` null kèm lý do: tạm khoá, admin đóng phiên, ngoài giờ. */
export async function agentSession(u: Pick<User, "paused">, now = new Date()) {
  const s = openSession(now, await overridesAround(vnToday(now)));
  const blocked = u.paused ? "Tài khoản của bạn đang tạm khoá, vui lòng gọi admin" : s && s.key === (await getSettings()).sessions_closed ? "Admin đang đóng phiên, tạm ngừng bán" : null;
  const open = blocked ? null : s;
  return { open, blocked, reason: blocked ?? (open ? null : "Chưa tới giờ bán") };
}

// ---------- mã giao dịch 6 số ----------
export async function reserveTxnCode(kind: "tich" | "payout"): Promise<string> {
  for (let i = 0; i < 50; i++) {
    const code = String(randomInt(100000, 1000000));
    const r = await run("INSERT OR IGNORE INTO txn_codes (code, kind) VALUES (?, ?)", [code, kind]);
    if (r.changes === 1) return code;
  }
  throw new Error("Hệ thống đang bận, bạn bấm nộp lại giúp nhé");
}

// ---------- khớp giao dịch ngân hàng ----------
export type BankTxn = { provider: string; ref: string; direction: "in" | "out"; amount: number; content: string; raw: string };
export type MatchResult = { status: "duplicate" | "matched" | "unmatched"; kind?: "tich" | "payout"; id?: number; note?: string };

/** Mọi dãy đúng 6 chữ số trong nội dung chuyển khoản (ngân hàng hay chèn thêm chữ). */
export const extractCodes = (content: string) => [...new Set(content.match(/(?<!\d)\d{6}(?!\d)/g) ?? [])];

/** Luôn lưu giao dịch (kể cả khi đóng phiên/khoá đại lý/không khớp); tiền vào mới nhận thì ghi log realtime. */
export async function processBankTxn(t: BankTxn): Promise<MatchResult> {
  const ins = await run("INSERT OR IGNORE INTO bank_txns (provider, ref, direction, amount, content, raw) VALUES (?, ?, ?, ?, ?, ?)", [
    t.provider,
    t.ref,
    t.direction,
    t.amount,
    t.content,
    t.raw,
  ]);
  const res = await matchBankTxn(t);
  if (t.direction === "in" && ins.changes) {
    const { amount, content, ref, provider } = t;
    logAgentEvent(BANK_LOG_AGENT, vnToday(), { type: "bank_in", provider, ref, amount, content, status: res.status, note: res.note ?? null });
  }
  return res;
}

async function matchBankTxn(t: BankTxn): Promise<MatchResult> {
  const logged = await first<{ matched_kind: string | null }>("SELECT matched_kind FROM bank_txns WHERE provider = ? AND ref = ?", [
    t.provider,
    t.ref,
  ]);
  if (logged?.matched_kind) return { status: "duplicate" };

  const kind = t.direction === "in" ? "tich" : "payout";
  const sql =
    kind === "tich"
      ? "UPDATE tiches SET status = 'confirmed', confirmed_at = CURRENT_TIMESTAMP, confirmed_by = 'bank', bank_ref = ? WHERE txn_id = ? AND total = ? AND status = 'pending' RETURNING id"
      : "UPDATE payouts SET status = 'paid', paid_at = CURRENT_TIMESTAMP, paid_by = 'bank', bank_ref = ? WHERE txn_id = ? AND amount = ? AND status = 'pending' RETURNING id";
  const codes = extractCodes(t.content);
  for (const code of codes) {
    const [hit] = await all<{ id: number }>(sql, [t.ref, code, t.amount]);
    if (hit) {
      await run("UPDATE bank_txns SET matched_kind = ?, matched_id = ? WHERE provider = ? AND ref = ?", [kind, hit.id, t.provider, t.ref]);
      if (kind === "payout") notifyPayoutPaid(hit.id);
      return { status: "matched", kind, id: hit.id };
    }
  }
  const note = await unmatchedNote(kind, codes, t.amount);
  await run("UPDATE bank_txns SET note = ? WHERE provider = ? AND ref = ?", [note, t.provider, t.ref]);
  return { status: "unmatched", note };
}

async function unmatchedNote(kind: "tich" | "payout", codes: string[], amount: number): Promise<string> {
  if (!codes.length) return "Nội dung không có mã 6 số";
  const [table, total] = kind === "tich" ? ["tiches", "total"] : ["payouts", "amount"];
  const rows = await all<{ txn_id: string; total: number; status: string }>(
    `SELECT txn_id, ${total} AS total, status FROM ${table} WHERE txn_id IN (${codes.map(() => "?").join(",")})`,
    codes,
  );
  if (!rows.length) return `Mã ${codes.join(", ")} không khớp ${kind === "tich" ? "tịch" : "khoản chi"} nào`;
  const pending = rows.find((r) => r.status === "pending");
  if (pending) return `Sai số tiền: mã ${pending.txn_id} cần ${formatVnd(pending.total)}, nhận ${formatVnd(amount)}`;
  return `Mã ${rows[0].txn_id} đã ${kind === "tich" ? "xác nhận" : "chi"} trước đó`;
}

// ---------- tịch ----------
export async function confirmedTiches(where = "", params: (string | number)[] = []) {
  return all<Tich>(`SELECT * FROM tiches WHERE status = 'confirmed' ${where} ORDER BY id`, params);
}

/** Tổng tịch đã xác nhận theo đại lý trong 1 đợt. */
export async function agentSessionLines(sessionKey: string): Promise<Map<number, Lines>> {
  const byAgent = new Map<number, Lines[]>();
  for (const t of await confirmedTiches("AND session_key = ?", [sessionKey])) {
    byAgent.set(t.agent_id, [...(byAgent.get(t.agent_id) ?? []), parseLines(t.lines)]);
  }
  return new Map([...byAgent].map(([id, list]) => [id, sumLines(list)]));
}

// ---------- chi trả ----------
/**
 * Tạo/cập nhật khoản chi trúng thưởng của 1 đợt. Chạy lại được (vd sau khi admin xác nhận tay tịch trễ):
 * khoản đã chi giữ nguyên, khoản chưa chi cập nhật số tiền.
 */
export async function generateWinPayouts(sessionKey: string) {
  const draw = await first<{ animal: number }>("SELECT animal FROM draws WHERE session_key = ?", [sessionKey]);
  if (!draw) throw new Error("Đợt chưa công bố kết quả");
  for (const [agentId, lines] of await agentSessionLines(sessionKey)) {
    const amount = winAmount(lines, draw.animal);
    if (amount <= 0) continue;
    await upsertPayout("win", sessionKey, agentId, amount, { animal: draw.animal, bet: lines[draw.animal] ?? 0 });
  }
}

async function upsertPayout(kind: Payout["kind"], ref: string, agentId: number, amount: number, detail: object) {
  const existing = await first<Payout>("SELECT * FROM payouts WHERE kind = ? AND ref = ? AND agent_id = ?", [kind, ref, agentId]);
  if (existing) {
    await run("UPDATE payouts SET amount = ?, detail = ? WHERE id = ? AND status = 'pending'", [amount, JSON.stringify(detail), existing.id]);
    return;
  }
  const txn = await reserveTxnCode("payout");
  await run("INSERT OR IGNORE INTO payouts (kind, ref, agent_id, amount, detail, txn_id) VALUES (?, ?, ?, ?, ?, ?)", [
    kind,
    ref,
    agentId,
    amount,
    JSON.stringify(detail),
    txn,
  ]);
}

export const seasonRef = (start: string, end: string) => `season:${start}_${end}`;

/** Hoa hồng đại lý cả mùa: tính theo từng đợt rồi cộng dồn; chỉ chi sau khi mùa kết thúc. */
/** Chi tiết hoa hồng cả mùa: đại lý → từng đợt (theo thứ tự) → tổng mua + hoa hồng từng con. */
export async function seasonCommissionDetail(start: string, end: string) {
  const tiches = await confirmedTiches("AND session_key >= ? AND session_key <= ?", [`${start}_`, `${end}_Z`]);
  const groups = new Map<string, Lines[]>();
  for (const t of tiches) {
    const k = `${t.agent_id}|${t.session_key}`;
    groups.set(k, [...(groups.get(k) ?? []), parseLines(t.lines)]);
  }
  const out = new Map<number, { sessionKey: string; bought: Lines; commission: Lines }[]>();
  for (const [k, list] of groups) {
    const [id, sessionKey] = k.split("|");
    const bought = sumLines(list);
    out.set(Number(id), [...(out.get(Number(id)) ?? []), { sessionKey, bought, commission: commissionLines(bought) }]);
  }
  return out;
}

export async function seasonCommissions(start: string, end: string): Promise<Map<number, number>> {
  const detail = await seasonCommissionDetail(start, end);
  return new Map([...detail].map(([id, list]) => [id, list.reduce((a, s) => a + linesTotal(s.commission), 0)]));
}

export async function generateCommissionPayouts(start: string, end: string) {
  const ref = seasonRef(start, end);
  for (const [agentId, amount] of await seasonCommissions(start, end)) {
    if (amount > 0) await upsertPayout("commission", ref, agentId, amount, { start, end });
  }
}

// ---------- loto ----------
export async function isLotoDrawn(date: string) {
  return !!(await first("SELECT 1 AS x FROM loto_draws WHERE date = ?", [date]));
}

/** Sinh mã loto cho 1 dòng mua; trả về các bộ số đã sinh. */
export async function createLotoCodes(betLogId: number, agentId: number, date: string, amount: number, name: string, phone: string) {
  const codes: string[] = [];
  for (let i = 0; i < lotoCount(amount); i++) {
    for (let tries = 0; ; tries++) {
      if (tries > 200) throw new Error("Hết bộ số loto trống trong ngày");
      const numbers = randomLotoNumbers();
      const r = await run(
        "INSERT OR IGNORE INTO loto_codes (date, agent_id, bet_log_id, numbers, player_name, player_phone) VALUES (?, ?, ?, ?, ?, ?)",
        [date, agentId, betLogId, numbers, name, phone],
      );
      if (r.changes === 1) {
        codes.push(numbers);
        break;
      }
    }
  }
  return codes;
}

export async function confirmedTotalOnDate(agentId: number, date: string) {
  const r = await first<{ s: number | null }>(
    "SELECT SUM(total) AS s FROM tiches WHERE agent_id = ? AND status = 'confirmed' AND session_key IN (?, ?)",
    [agentId, `${date}_S`, `${date}_C`],
  );
  return r?.s ?? 0;
}

/**
 * Xổ loto 1 lần/ngày: cắt mã vượt quota theo tịch đã xác nhận (huỷ mã tạo sau cùng),
 * rồi random 20 mã hợp lệ.
 * shortcut: các bước không nằm trong 1 transaction (D1 REST); nếu lỗi giữa chừng admin bấm "Xổ" lại sẽ báo đã xổ — khi đó sửa tay trong DB.
 */
export async function drawLoto(date: string, adminId: number) {
  const claimed = await run("INSERT OR IGNORE INTO loto_draws (date, drawn_by) VALUES (?, ?)", [date, adminId]);
  if (claimed.changes === 0) throw new Error("Ngày này đã xổ loto");

  const agents = await all<{ agent_id: number }>("SELECT DISTINCT agent_id FROM loto_codes WHERE date = ? AND status = 'active'", [date]);
  for (const { agent_id } of agents) {
    const ids = (
      await all<{ id: number }>("SELECT id FROM loto_codes WHERE date = ? AND agent_id = ? AND status = 'active' ORDER BY id", [date, agent_id])
    ).map((r) => r.id);
    const cancel = idsOverQuota(ids, lotoQuota(await confirmedTotalOnDate(agent_id, date)));
    if (cancel.length) await run(`UPDATE loto_codes SET status = 'cancelled' WHERE id IN (${cancel.join(",")})`);
  }

  const active = (await all<{ id: number }>("SELECT id FROM loto_codes WHERE date = ? AND status = 'active'", [date])).map((r) => r.id);
  const picked = pickRandom(active, LOTO_PICK);
  if (picked.length) await run(`UPDATE loto_codes SET drawn = 1 WHERE id IN (${picked.join(",")})`);
  return picked.length;
}

// ---------- đại lý ----------
/** Điều kiện SQL giới hạn theo đại lý moderator được giao; admin không giới hạn. `col` = cột id đại lý. */
export const agentScope = (u: Pick<User, "id" | "role">, col = "agent_id"): [string, number[]] =>
  u.role === "mod" ? [` AND ${col} IN (SELECT id FROM users WHERE moderator_id = ?)`, [u.id]] : ["", []];

/** Đại lý `u` được xem (moderator: chỉ đại lý được giao). */
export async function agentsById(u: Pick<User, "id" | "role">): Promise<Map<number, User>> {
  const [scope, sp] = agentScope(u, "id");
  const rows = await all<User>(`SELECT ${USER_COLS} FROM users WHERE role = 'agent'${scope} ORDER BY agent_code`, sp);
  return new Map(rows.map((r) => [r.id, r]));
}
