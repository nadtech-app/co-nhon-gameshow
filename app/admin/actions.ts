"use server";

import { randomBytes, randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAnimal } from "@/lib/animals";
import { requireUser, STAFF } from "@/lib/auth";
import {
  agentScope,
  drawLoto,
  generateCommissionPayouts,
  generateWinPayouts,
  getOverrides,
  getSettings,
  overridesAround,
  setSetting,
} from "@/lib/data";
import { first, run } from "@/lib/db";
import { deleteLogEvent } from "@/lib/firestore";
import { encryptSecret, hashPassword } from "@/lib/password";
import { notifyPayoutPaid } from "@/lib/push";
import { isSessionClosed, openSession, parseSessionKey, vnToday } from "@/lib/time";
import { getBanks } from "@/lib/vietqr";

const go = (path: string, msg: { ok?: string; err?: string }): never =>
  redirect(
    `${path}${path.includes("?") ? "&" : "?"}${new URLSearchParams(msg as Record<string, string>)}`,
  );
const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
// Chỉ cho quay về trang trong /admin (chặn redirect ra ngoài).
const back = (form: FormData, fallback: string) => {
  const b = str(form, "back");
  return b.startsWith("/admin") && !b.startsWith("//") ? b : fallback;
};
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

// ---------- tịch ----------
/** Xác nhận tay: tiền về trễ/sai, đại lý gọi điện. Ghi lại admin nào xác nhận. */
export async function confirmTich(form: FormData) {
  const u = await requireUser(STAFF);
  const [scope, sp] = agentScope(u);
  const r = await run(
    `UPDATE tiches SET status = 'confirmed', confirmed_at = CURRENT_TIMESTAMP, confirmed_by = ? WHERE id = ? AND status = 'pending'${scope}`,
    [`${u.role}:${u.id}`, Number(form.get("id")), ...sp],
  );
  go(
    back(form, "/admin/tich"),
    r.changes
      ? { ok: "Đã xác nhận tịch" }
      : { err: "Tịch đã được xác nhận trước đó hoặc không thuộc đại lý bạn quản lý" },
  );
}

// ---------- nhật ký realtime ----------
/** Gọi từ client (LiveLog); trả lỗi thay vì redirect để trang SSE không bị tải lại. */
export async function deleteLog(id: string, at: string, type: string): Promise<string | null> {
  await requireUser("admin");
  try {
    await deleteLogEvent(id, at, type);
    return null;
  } catch (e) {
    return (e as Error).message;
  }
}

// ---------- đóng/mở phiên khẩn cấp ----------
export async function setSessionsClosed(form: FormData) {
  await requireUser("admin");
  const closed = form.get("closed") === "1";
  const open = openSession(new Date(), await overridesAround(vnToday()));
  if (closed && !open) go("/admin", { err: "Không có đợt nào đang mở để đóng" });
  // chỉ đóng đợt đang mở; đợt sau tự mở lại theo khung giờ
  await setSetting("sessions_closed", closed ? open!.key : "0");
  go("/admin", {
    ok: closed
      ? "Đã đóng phiên: đại lý không mua/nộp tịch được"
      : "Đã mở lại phiên",
  });
}

// ---------- kết quả + câu thai ----------
export async function announceDraw(form: FormData) {
  const u = await requireUser("admin");
  const key = str(form, "session_key");
  const animal = Number(form.get("animal"));
  const to = back(form, "/admin/ket-qua");
  const p = parseSessionKey(key);
  if (!p || !isAnimal(animal)) go(to, { err: "Chọn con trúng" });
  if (!isSessionClosed(key, new Date(), await getOverrides([p!.date]), (await getSettings()).sessions_closed))
    go(to, { err: "Đợt chưa đóng, chưa được công bố" });
  const r = await run(
    "INSERT OR IGNORE INTO draws (session_key, animal, announced_by) VALUES (?, ?, ?)",
    [key, animal, u.id],
  );
  if (!r.changes) go(to, { err: "Đợt này đã công bố kết quả" });
  await generateWinPayouts(key);
  go(to, { ok: "Đã công bố kết quả và tính tiền chi trả" });
}

export async function assignCauThai(form: FormData) {
  await requireUser("admin");
  const key = str(form, "session_key");
  const cau = Number(form.get("cau_id"));
  const to = back(form, "/admin/ket-qua");
  if (!parseSessionKey(key)) go(to, { err: "Đợt không hợp lệ" });
  if (!cau)
    await run("DELETE FROM cau_thai_assign WHERE session_key = ?", [key]);
  else if (cau >= 1 && cau <= 50)
    await run(
      "INSERT INTO cau_thai_assign (session_key, cau_id) VALUES (?, ?) ON CONFLICT(session_key) DO UPDATE SET cau_id = excluded.cau_id",
      [key, cau],
    );
  go(to, { ok: "Đã lưu câu thai" });
}

export async function saveCauThai(form: FormData) {
  await requireUser("admin");
  const id = Number(form.get("id"));
  if (id < 1 || id > 50) go("/admin/cau-thai", { err: "Câu không hợp lệ" });
  await run("UPDATE cau_thai SET content = ? WHERE id = ?", [
    str(form, "content"),
    id,
  ]);
  go("/admin/cau-thai", { ok: `Đã lưu câu ${id}` });
}

// ---------- chi trả ----------
export async function regenerateWinPayouts(form: FormData) {
  await requireUser(STAFF); // tính lại cả đợt từ tịch đã xác nhận: kết quả như nhau dù ai bấm
  const key = str(form, "session_key");
  try {
    await generateWinPayouts(key);
  } catch (e) {
    go(back(form, "/admin/chi-tra"), { err: (e as Error).message });
  }
  go(back(form, "/admin/chi-tra"), {
    ok: "Đã tính lại chi trả (khoản đã chi giữ nguyên)",
  });
}

export async function markPayoutPaid(form: FormData) {
  const u = await requireUser(STAFF);
  const [scope, sp] = agentScope(u);
  const r = await run(
    `UPDATE payouts SET status = 'paid', paid_at = CURRENT_TIMESTAMP, paid_by = ? WHERE id = ? AND status = 'pending'${scope}`,
    [`${u.role}:${u.id}`, Number(form.get("id")), ...sp],
  );
  if (r.changes) notifyPayoutPaid(Number(form.get("id")));
  go(
    back(form, "/admin/chi-tra"),
    r.changes
      ? { ok: "Đã đánh dấu đã chi" }
      : { err: "Khoản này đã chi trước đó hoặc không thuộc đại lý bạn quản lý" },
  );
}

export async function generateCommission(form: FormData) {
  await requireUser("admin");
  const s = await getSettings();
  if (!s.season_start || !s.season_end)
    go("/admin/hoa-hong", { err: "Chưa cấu hình ngày mùa gameshow" });
  if (vnToday() <= s.season_end!)
    go("/admin/hoa-hong", { err: "Mùa chưa kết thúc, chưa chi hoa hồng" });
  await generateCommissionPayouts(s.season_start!, s.season_end!);
  go(back(form, "/admin/hoa-hong"), { ok: "Đã tạo danh sách chi hoa hồng" });
}

// ---------- loto ----------
export async function drawLotoAction(form: FormData) {
  const u = await requireUser("admin");
  const date = str(form, "date");
  const to = back(form, `/admin/loto?date=${date}`);
  if (!DATE.test(date)) go("/admin/loto", { err: "Ngày không hợp lệ" });
  if (!isSessionClosed(`${date}_C`, new Date(), await getOverrides([date]), (await getSettings()).sessions_closed))
    go(to, { err: "Đợt chiều chưa đóng, chưa xổ loto được" });
  let n = 0;
  try {
    n = await drawLoto(date, u.id);
  } catch (e) {
    go(to, { err: (e as Error).message });
  }
  go(to, { ok: `Đã chọn ${n} mã dự thưởng` });
}

export async function setLotoPrize(form: FormData) {
  await requireUser("admin");
  await run("UPDATE loto_codes SET prize = ? WHERE id = ? AND drawn = 1", [
    str(form, "prize") || null,
    Number(form.get("id")),
  ]);
  go(back(form, "/admin/loto"), { ok: "Đã lưu giải" });
}

// ---------- đại lý ----------
export async function createAgent(form: FormData) {
  await requireUser("admin");
  const code = str(form, "agent_code").toUpperCase();
  const name = str(form, "name");
  if (!code || !name) go("/admin/dai-ly", { err: "Nhập mã và tên đại lý" });
  if (!/^\d{6}$/.test(code))
    go("/admin/dai-ly", { err: "Mã đại lý phải gồm đúng 6 chữ số, vd 000001" });
  if (await first("SELECT 1 AS x FROM users WHERE agent_code = ?", [code]))
    go("/admin/dai-ly", { err: "Mã đại lý đã tồn tại" });
  // Chưa có tài khoản: username tạm "_…" + hash rỗng (không đăng nhập được) đến khi admin bấm "Tạo tài khoản".
  await run(
    "INSERT INTO users (username, password_hash, role, agent_code, name, phone, address) VALUES (?, '', 'agent', ?, ?, ?, ?)",
    [
      `_${randomBytes(6).toString("hex")}`,
      code,
      name,
      str(form, "phone") || null,
      str(form, "address") || null,
    ],
  );
  const id = (await first<{ id: number }>(
    "SELECT id FROM users WHERE agent_code = ?",
    [code],
  ))!.id;
  go(`/admin/dai-ly/${id}`, {
    ok: `Đã tạo đại lý ${code}. Bấm "Tạo tài khoản đăng nhập" để lấy username/mật khẩu.`,
  });
}

/** Sinh username (theo mã đại lý) + mật khẩu ngẫu nhiên. Bấm lại = đặt lại mật khẩu. Lưu thêm bản mã hoá để admin xem lại (ADR 0008). */
export async function generateAgentLogin(
  _prev: unknown,
  form: FormData,
): Promise<{ username?: string; password?: string; err?: string }> {
  const u = await requireUser(STAFF);
  const id = Number(form.get("id"));
  const [scope, sp] = agentScope(u, "id");
  const roles = u.role === "admin" ? "'agent', 'mod'" : "'agent'";
  const a = await first<{ username: string; agent_code: string }>(
    `SELECT username, agent_code FROM users WHERE id = ? AND role IN (${roles})${scope}`,
    [id, ...sp],
  );
  if (!a) return { err: "Không tìm thấy tài khoản" };
  let username = a.username;
  if (username.startsWith("_")) {
    username = a.agent_code.toLowerCase().replace(/[^a-z0-9]/g, "") || "daily";
    if (
      username.length < 3 ||
      (await first("SELECT 1 AS x FROM users WHERE username = ?", [username]))
    )
      username += id;
  }
  const abc = "abcdefghjkmnpqrstuvwxyz23456789"; // bỏ ký tự dễ nhầm (i, l, o, 0, 1)
  const password = Array.from(
    { length: 8 },
    () => abc[randomInt(abc.length)],
  ).join("");
  await run("UPDATE users SET username = ?, password_hash = ?, password_enc = ? WHERE id = ?", [
    username,
    await hashPassword(password),
    encryptSecret(password),
    id,
  ]);
  revalidatePath(`/admin/dai-ly/${id}`);
  revalidatePath("/admin/moderator");
  return { username, password };
}

export async function updateAgent(form: FormData) {
  const u = await requireUser(STAFF);
  const id = Number(form.get("id"));
  const [scope, sp] = agentScope(u, "id");
  const to = `/admin/dai-ly/${id}`;
  const code = str(form, "agent_code").toUpperCase();
  const name = str(form, "name");
  if (!code || !name) go(to, { err: "Mã và tên không được trống" });
  if (!/^\d{6}$/.test(code))
    go(to, { err: "Mã đại lý phải gồm đúng 6 chữ số, vd 000001" });
  if (
    await first("SELECT 1 AS x FROM users WHERE agent_code = ? AND id != ?", [
      code,
      id,
    ])
  )
    go(to, { err: "Mã đại lý đã tồn tại" });
  const r = await run(
    `UPDATE users SET agent_code = ?, name = ?, phone = ?, address = ?, active = ?, paused = ? WHERE id = ? AND role = 'agent'${scope}`,
    [
      code,
      name,
      str(form, "phone") || null,
      str(form, "address") || null,
      form.get("active") ? 1 : 0,
      form.get("paused") ? 1 : 0,
      id,
      ...sp,
    ],
  );
  go(to, r.changes ? { ok: "Đã lưu đại lý" } : { err: "Không tìm thấy đại lý" });
}

// ---------- moderator (ADR 0010) ----------
export async function createModerator(form: FormData) {
  await requireUser("admin");
  const username = str(form, "username").toLowerCase();
  const name = str(form, "name");
  if (!/^[a-z0-9_.]{3,30}$/.test(username) || !name)
    go("/admin/moderator", { err: "Nhập tên và username (3–30 ký tự a-z, 0-9, _ .)" });
  if (await first("SELECT 1 AS x FROM users WHERE username = ?", [username]))
    go("/admin/moderator", { err: "Username đã tồn tại" });
  // hash rỗng: chưa đăng nhập được cho tới khi admin bấm "Tạo mật khẩu"
  await run("INSERT INTO users (username, password_hash, role, name) VALUES (?, '', 'mod', ?)", [username, name]);
  go("/admin/moderator", { ok: `Đã tạo moderator ${username}. Bấm "Tạo mật khẩu" để lấy mật khẩu.` });
}

/** Lưu trạng thái + danh sách đại lý của 1 moderator. Mỗi đại lý thuộc tối đa 1 moderator: tick đại lý của người khác = chuyển sang. */
export async function saveModerator(form: FormData) {
  await requireUser("admin");
  const id = Number(form.get("id"));
  const agentIds = form.getAll("agent").map(Number).filter(Number.isInteger);
  const r = await run("UPDATE users SET name = ?, active = ? WHERE id = ? AND role = 'mod'", [
    str(form, "name") || "Moderator",
    form.get("active") ? 1 : 0,
    id,
  ]);
  if (!r.changes) go("/admin/moderator", { err: "Không tìm thấy moderator" });
  // shortcut: 2 câu lệnh không cùng transaction (D1 REST); lỗi giữa chừng thì bấm Lưu lại.
  await run("UPDATE users SET moderator_id = NULL WHERE moderator_id = ?", [id]);
  if (agentIds.length)
    await run(`UPDATE users SET moderator_id = ? WHERE role = 'agent' AND id IN (${agentIds.map(() => "?").join(",")})`, [id, ...agentIds]);
  go("/admin/moderator", { ok: `Đã lưu, giao ${agentIds.length} đại lý` });
}

// ---------- cài đặt ----------
export async function saveAdminBank(form: FormData) {
  await requireUser("admin");
  const bank = (await getBanks()).find((b) => b.bin === str(form, "bank_bin"));
  const accountNo = str(form, "account_no").replace(/\s/g, "");
  if (!bank || !/^\d{4,20}$/.test(accountNo))
    go("/admin/cai-dat", {
      err: "Chọn ngân hàng và nhập số tài khoản (chỉ chữ số)",
    });
  await setSetting("admin_bank_bin", bank!.bin);
  await setSetting("admin_bank_name", bank!.shortName);
  await setSetting("admin_account_no", accountNo);
  await setSetting(
    "admin_account_name",
    str(form, "account_name").toUpperCase(),
  );
  go("/admin/cai-dat", { ok: "Đã lưu tài khoản nhận tiền" });
}

export async function saveSeason(form: FormData) {
  await requireUser("admin");
  const start = str(form, "season_start");
  const end = str(form, "season_end");
  if (!DATE.test(start) || !DATE.test(end) || start > end)
    go("/admin/cai-dat", { err: "Ngày mùa không hợp lệ" });
  await setSetting("season_start", start);
  await setSetting("season_end", end);
  go("/admin/cai-dat", { ok: "Đã lưu mùa gameshow" });
}

export async function saveOverride(form: FormData) {
  await requireUser("admin");
  const date = str(form, "date");
  const slot = str(form, "slot");
  const start = str(form, "start");
  const end = str(form, "end");
  if (
    !DATE.test(date) ||
    (slot !== "S" && slot !== "C") ||
    !HHMM.test(start) ||
    !HHMM.test(end) ||
    start >= end
  )
    go("/admin/cai-dat", {
      err: "Mốc giờ không hợp lệ (giờ bắt đầu phải trước giờ kết thúc)",
    });
  await run(
    "INSERT INTO session_overrides (date, slot, start, end) VALUES (?, ?, ?, ?) ON CONFLICT(date, slot) DO UPDATE SET start = excluded.start, end = excluded.end",
    [date, slot, start, end],
  );
  go("/admin/cai-dat", { ok: "Đã lưu mốc giờ" });
}

export async function deleteOverride(form: FormData) {
  await requireUser("admin");
  await run("DELETE FROM session_overrides WHERE date = ? AND slot = ?", [
    str(form, "date"),
    str(form, "slot"),
  ]);
  go("/admin/cai-dat", { ok: "Đã xoá, ngày đó dùng giờ mặc định" });
}
