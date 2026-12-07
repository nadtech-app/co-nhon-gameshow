// Chạy trên SQLite in-memory với đúng file migration của D1.
import { beforeAll, describe, expect, test } from "vitest";
import {
  agentScope,
  agentSession,
  agentsById,
  createLotoCodes,
  drawLoto,
  extractCodes,
  generateCommissionPayouts,
  generateWinPayouts,
  processBankTxn,
  reserveTxnCode,
  type Payout,
} from "./data";
import { all, first, run } from "./db";
import { randomLotoNumbers } from "./loto";

let agentId = 0;
let adminId = 0;

async function addTich(session: string, lines: Record<number, number>, txn: string, status = "pending") {
  const total = Object.values(lines).reduce((a, b) => a + b, 0);
  await run("INSERT INTO tiches (agent_id, session_key, txn_id, total, lines, photo_key, status) VALUES (?, ?, ?, ?, ?, 'x', ?)", [
    agentId,
    session,
    txn,
    total,
    JSON.stringify(lines),
    status,
  ]);
}

const bank = (ref: string, direction: "in" | "out", amount: number, content: string) =>
  processBankTxn({ provider: "test", ref, direction, amount, content, raw: "{}" });

beforeAll(async () => {
  adminId = (await run("INSERT INTO users (username, password_hash, role, name) VALUES ('admin', 'x', 'admin', 'Admin')")).lastRowId;
  agentId = (await run("INSERT INTO users (username, password_hash, role, agent_code, name) VALUES ('a001', 'x', 'agent', 'A001', 'Đại lý A')")).lastRowId;
});

describe("mã giao dịch", () => {
  test("6 số và không trùng", async () => {
    const codes = new Set<string>();
    for (let i = 0; i < 300; i++) codes.add(await reserveTxnCode("tich"));
    expect(codes.size).toBe(300);
    for (const c of codes) expect(c).toMatch(/^\d{6}$/);
  });

  test("tách mã 6 số trong nội dung chuyển khoản", () => {
    expect(extractCodes("MBVCB.123 CT 482913 FT2412345678")).toEqual(["482913"]);
    expect(extractCodes("1234567")).toEqual([]);
    expect(extractCodes("CONHON A001 482913")).toEqual(["482913"]);
    expect(extractCodes("conhon a01 482913 chuyen tien")).toEqual(["482913"]); // gõ tay
  });
});

describe("webhook tiền vào → xác nhận tịch", () => {
  test("khớp đúng tiền + mã thì xác nhận, gửi trùng thì bỏ qua", async () => {
    await addTich("2027-01-01_S", { 1: 10_000, 2: 90_000 }, "111111");
    expect((await bank("r1", "in", 100_000, "CK 111111")).status).toBe("matched");
    expect((await first<{ status: string }>("SELECT status FROM tiches WHERE txn_id = '111111'"))?.status).toBe("confirmed");
    expect((await bank("r1", "in", 100_000, "CK 111111")).status).toBe("duplicate");
    await addTich("2027-01-01_S", { 4: 20_000 }, "135791");
    expect((await bank("r1b", "in", 20_000, "MBVCB.99 conhon A001 135791 FT123")).status).toBe("matched");
  });

  test("sai số tiền thì không xác nhận", async () => {
    await addTich("2027-01-01_S", { 3: 50_000 }, "222222");
    expect((await bank("r2", "in", 49_000, "222222")).status).toBe("unmatched");
    expect((await first<{ status: string }>("SELECT status FROM tiches WHERE txn_id = '222222'"))?.status).toBe("pending");
    expect((await first<{ note: string }>("SELECT note FROM bank_txns WHERE ref = 'r2'"))?.note).toMatch(/^Sai số tiền: mã 222222/);
    expect((await bank("r3", "in", 10_000, "chuyen tien")).note).toBe("Nội dung không có mã 6 số");
  });
});

describe("kết toán + webhook tiền ra", () => {
  test("kịch bản A001: con 1 trúng → chi 280.000đ, webhook tiền ra → đã chi", async () => {
    await run("INSERT INTO draws (session_key, animal, announced_by) VALUES ('2027-01-01_S', 1, ?)", [adminId]);
    await generateWinPayouts("2027-01-01_S");
    const p = await first<Payout>("SELECT * FROM payouts WHERE kind = 'win' AND ref = '2027-01-01_S'");
    expect(p?.amount).toBe(280_000); // tịch 222222 chưa xác nhận nên không tính
    expect((await bank("o1", "out", 280_000, `TRA THUONG ${p!.txn_id}`)).status).toBe("matched");
    expect((await first<Payout>("SELECT * FROM payouts WHERE id = ?", [p!.id]))?.status).toBe("paid");
  });

  test("chạy lại kết toán không tạo khoản trùng và không sửa khoản đã chi", async () => {
    await generateWinPayouts("2027-01-01_S");
    const rows = await all<Payout>("SELECT * FROM payouts WHERE kind = 'win'");
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe("paid");
  });

  test("hoa hồng cuối mùa cộng dồn theo đợt", async () => {
    const l: Record<number, number> = {};
    for (let i = 1; i <= 21; i++) l[i] = 10_000;
    await addTich("2027-01-02_C", l, "333333", "confirmed");
    await generateCommissionPayouts("2027-01-01", "2027-01-10");
    const p = await first<Payout>("SELECT * FROM payouts WHERE kind = 'commission'");
    expect(p?.amount).toBe(21_000); // đợt 01_S chỉ có 2 con → 0; đợt 02_C 21 con → 21.000
  });
});

describe("loto", () => {
  test("bộ số: 5 số khác nhau 1–90 tăng dần", () => {
    for (let i = 0; i < 200; i++) {
      const n = randomLotoNumbers().split("-").map(Number);
      expect(new Set(n).size).toBe(5);
      expect([...n].sort((a, b) => a - b)).toEqual(n);
      expect(Math.min(...n)).toBeGreaterThanOrEqual(1);
      expect(Math.max(...n)).toBeLessThanOrEqual(90);
    }
  });

  test("2,5 triệu tịch đã xác nhận + 30 mã → xổ huỷ 5 mã cuối, chọn 20", async () => {
    const date = "2027-01-05";
    const l: Record<number, number> = { 1: 2_500_000 };
    await addTich(`${date}_S`, l, "444444", "confirmed");
    const log = await run("INSERT INTO bet_logs (agent_id, session_key, player_name, player_phone, animal, amount) VALUES (?, ?, 'Khách', '090', 1, 3050000)", [
      agentId,
      `${date}_S`,
    ]);
    await createLotoCodes(log.lastRowId, agentId, date, 3_050_000, "Khách", "090");
    expect((await all("SELECT id FROM loto_codes WHERE date = ?", [date])).length).toBe(30);

    expect(await drawLoto(date, adminId)).toBe(20);
    const rows = await all<{ id: number; status: string; drawn: number }>("SELECT id, status, drawn FROM loto_codes WHERE date = ? ORDER BY id", [date]);
    expect(rows.filter((r) => r.status === "active")).toHaveLength(25);
    expect(rows.slice(25).every((r) => r.status === "cancelled" && r.drawn === 0)).toBe(true);
    expect(rows.filter((r) => r.drawn === 1)).toHaveLength(20);
    await expect(drawLoto(date, adminId)).rejects.toThrow("đã xổ");
  });

  test("ít hơn 20 mã hợp lệ → xổ lấy tất cả", async () => {
    const date = "2027-01-06";
    await addTich(`${date}_S`, { 1: 700_000 }, "555555", "confirmed");
    const log = await run("INSERT INTO bet_logs (agent_id, session_key, player_name, player_phone, animal, amount) VALUES (?, ?, 'Khách', '090', 1, 700000)", [
      agentId,
      `${date}_S`,
    ]);
    await createLotoCodes(log.lastRowId, agentId, date, 700_000, "Khách", "090");
    expect(await drawLoto(date, adminId)).toBe(7);
    expect(await all("SELECT id FROM loto_codes WHERE date = ? AND drawn = 1", [date])).toHaveLength(7);
  });
});

describe("đóng phiên khẩn cấp + tạm khoá đại lý", () => {
  const inHours = new Date("2026-12-10T03:00:00Z"); // 10:00 giờ VN, đợt sáng đang mở
  test("bình thường trong giờ thì mở", async () => {
    await run("DELETE FROM settings WHERE key = 'sessions_closed'");
    expect((await agentSession({ paused: 0 }, inHours)).open?.slot).toBe("S");
  });
  test("đại lý tạm khoá bị chặn dù trong giờ", async () => {
    const r = await agentSession({ paused: 1 }, inHours);
    expect(r.open).toBeNull();
    expect(r.blocked).toMatch("tạm khoá");
  });
  test("admin đóng đợt sáng chặn mọi đại lý, đợt chiều tự mở; mở lại thì dùng tiếp", async () => {
    await run("INSERT INTO settings (key, value) VALUES ('sessions_closed', '2026-12-10_S') ON CONFLICT(key) DO UPDATE SET value = excluded.value");
    expect((await agentSession({ paused: 0 }, inHours)).blocked).toMatch("đóng phiên");
    const afternoon = new Date("2026-12-10T09:00:00Z"); // 16:00 giờ VN
    expect((await agentSession({ paused: 0 }, afternoon)).open?.slot).toBe("C");
    await run("UPDATE settings SET value = '0' WHERE key = 'sessions_closed'");
  });
  test("admin đóng sáng + chỉnh giờ chiều riêng (chồng giờ sáng): đại lý ghi cược theo giờ chiều mới", async () => {
    await run("UPDATE settings SET value = '2026-12-11_S' WHERE key = 'sessions_closed'");
    await run("INSERT INTO session_overrides (date, slot, start, end) VALUES ('2026-12-11', 'C', '12:00', '17:00')");
    const at = (hhmm: string) => new Date(`2026-12-11T${hhmm}:00+07:00`);
    expect((await agentSession({ paused: 0 }, at("11:00"))).blocked).toMatch("đóng phiên");
    expect((await agentSession({ paused: 0 }, at("12:00"))).open?.key).toBe("2026-12-11_C");
    expect((await agentSession({ paused: 0 }, at("16:59"))).open?.key).toBe("2026-12-11_C");
    expect((await agentSession({ paused: 0 }, at("17:00"))).open).toBeNull();
    await run("UPDATE settings SET value = '0' WHERE key = 'sessions_closed'");
    expect((await agentSession({ paused: 0 }, inHours)).open).not.toBeNull();
  });
});

describe("moderator (ADR 0010)", () => {
  test("chỉ thấy và thao tác đại lý được giao", async () => {
    const modId = (await run("INSERT INTO users (username, password_hash, role, name) VALUES ('mod1', 'x', 'mod', 'Mod 1')")).lastRowId;
    const otherId = (await run("INSERT INTO users (username, password_hash, role, agent_code, name, moderator_id) VALUES ('a777', 'x', 'agent', '000777', 'Đại lý B', ?)", [modId])).lastRowId;
    const mod = { id: modId, role: "mod" as const };
    expect([...(await agentsById(mod)).keys()]).toEqual([otherId]);
    expect((await agentsById({ id: adminId, role: "admin" })).has(agentId)).toBe(true);

    await addTich("2026-01-01_S", { 1: 1000 }, "771001"); // của agentId, không thuộc mod
    const [scope, sp] = agentScope(mod);
    const r = await run(`UPDATE tiches SET status = 'confirmed' WHERE txn_id = ?${scope}`, ["771001", ...sp]);
    expect(r.changes).toBe(0);
    await run("UPDATE users SET moderator_id = ? WHERE id = ?", [modId, agentId]);
    expect((await run(`UPDATE tiches SET status = 'confirmed' WHERE txn_id = ?${scope}`, ["771001", ...sp])).changes).toBe(1);
    await run("UPDATE users SET moderator_id = NULL WHERE id = ?", [agentId]);
  });
});
