"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { MAX_K } from "@/lib/money";
import { agentSession, createLotoCodes, getSettings, isLotoDrawn, reserveTxnCode } from "@/lib/data";
import { all, first, run } from "@/lib/db";
import { logAgentEvent } from "@/lib/firestore";
import { notifyTichSubmitted } from "@/lib/push";
import { saveImage } from "@/lib/storage";
import { vnToday } from "@/lib/time";
import { getBanks } from "@/lib/vietqr";

const go = (path: string, msg: { ok?: string; err?: string }): never =>
  redirect(`${path}${path.includes("?") ? "&" : "?"}${new URLSearchParams(msg as Record<string, string>)}`);

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

// ---------- sổ mua + mã loto ----------
export async function addBetLog(form: FormData) {
  const u = await requireUser("agent");
  const { open: s, reason } = await agentSession(u);
  if (!s) go("/dai-ly/ghi-cuoc", { err: reason! });
  const name = str(form, "player_name");
  const phone = str(form, "player_phone");
  // con nào trống thì bỏ, nhưng phải có ít nhất 1 con có tiền; 1 lần ghi = 1 dòng, mã loto tính theo tổng tiền
  const lines: Record<number, number> = {};
  for (let n = 1; n <= 36; n++) {
    const k = Math.round(Number(form.get(`a${n}`)) * 1000);
    if (k > MAX_K * 1000) go("/dai-ly/ghi-cuoc", { err: `Số tiền con ${n} quá lớn (tối đa 6 chữ số nghìn đồng)` });
    if (Number.isFinite(k) && k > 0) lines[n] = k;
  }
  const amount = Object.values(lines).reduce((a, b) => a + b, 0);
  if (!amount) go("/dai-ly/ghi-cuoc", { err: "Chưa nhập tiền con nào" });

  const log = await run("INSERT INTO bet_logs (agent_id, session_key, player_name, player_phone, animal, amount, lines) VALUES (?, ?, ?, ?, 0, ?, ?)", [
    u.id,
    s!.key,
    name,
    phone,
    amount,
    JSON.stringify(lines),
  ]);
  const codes = await createLotoCodes(log.lastRowId, u.id, s!.date, amount, name, phone);
  logAgentEvent(u, s!.date, { type: "bet", bet_log_id: log.lastRowId, player_name: name, player_phone: phone, lines, amount, codes });
  redirect(`/dai-ly/ghi-cuoc?bill=${log.lastRowId}`);
}

export async function deleteBetLog(form: FormData) {
  const u = await requireUser("agent");
  const { open: s } = await agentSession(u);
  const id = Number(form.get("id"));
  const log = await first<{ session_key: string; player_name: string; lines: string; amount: number }>("SELECT session_key, player_name, lines, amount FROM bet_logs WHERE id = ? AND agent_id = ? AND deleted = 0", [id, u.id]);
  if (!log || !s || log.session_key !== s.key) go("/dai-ly/ghi-cuoc", { err: "Chỉ xoá được dòng mua của đợt đang mở" });
  await run("UPDATE bet_logs SET deleted = 1 WHERE id = ?", [id]);
  const drawn = await isLotoDrawn(s!.date);
  const codes = drawn ? [] : (await all<{ numbers: string }>("SELECT numbers FROM loto_codes WHERE bet_log_id = ? AND status = 'active'", [id])).map((c) => c.numbers);
  if (!drawn) await run("UPDATE loto_codes SET status = 'cancelled' WHERE bet_log_id = ?", [id]);
  logAgentEvent(u, s!.date, { type: "delete_bet", bet_log_id: id, player_name: log!.player_name, lines: JSON.parse(log!.lines), amount: log!.amount, codes });
  go("/dai-ly/ghi-cuoc", { ok: "Đã xoá dòng mua và huỷ mã loto của dòng đó" });
}

/** Sửa người nhận mã loto: được cả ngày, không phụ thuộc đợt; khoá sau khi xổ. */
export async function updateLotoCode(form: FormData) {
  const u = await requireUser("agent");
  const id = Number(form.get("id"));
  const name = str(form, "player_name");
  const phone = str(form, "player_phone");
  const back = "/dai-ly/ghi-cuoc";
  const { blocked } = await agentSession(u);
  if (blocked) go(back, { err: blocked });
  const today = vnToday();
  const code = await first<{ date: string; numbers: string }>("SELECT date, numbers FROM loto_codes WHERE id = ? AND agent_id = ? AND status = 'active'", [id, u.id]);
  if (!code || code.date !== today) go(back, { err: "Mã loto đã hết hạn hoặc không tồn tại" });
  if (await isLotoDrawn(today)) go(back, { err: "Đã xổ loto, không sửa được nữa" });
  await run("UPDATE loto_codes SET player_name = ?, player_phone = ? WHERE id = ?", [name, phone, id]);
  logAgentEvent(u, today, { type: "edit_code", code_id: id, numbers: code!.numbers, player_name: name, player_phone: phone });
  go(back, { ok: "Đã cập nhật người nhận mã loto" });
}

// ---------- nộp tịch ----------
export type TichState = { error?: string };

export async function submitTich(_prev: TichState, form: FormData): Promise<TichState> {
  const u = await requireUser("agent");
  const { open: s, reason } = await agentSession(u);
  if (!s) return { error: reason! };
  const settings = await getSettings();
  if (!settings.admin_bank_bin || !settings.admin_account_no) return { error: "Admin chưa cấu hình tài khoản nhận tiền" };

  const lines: Record<number, number> = {};
  for (let n = 1; n <= 36; n++) {
    const raw = str(form, `a${n}`);
    if (!raw) continue;
    const amount = Math.round(Number(raw) * 1000);
    if (!Number.isInteger(amount) || amount < 0) return { error: `Số tiền con ${n} không hợp lệ` };
    if (amount > MAX_K * 1000) return { error: `Số tiền con ${n} quá lớn (tối đa 6 chữ số nghìn đồng)` };
    if (amount > 0) lines[n] = amount;
  }
  const total = Object.values(lines).reduce((a, b) => a + b, 0);
  if (total <= 0) return { error: "Tịch chưa có con nào" };
  const photo = form.get("photo");
  if (!(photo instanceof File) || photo.size === 0) return { error: "Bạn chưa chụp ảnh tờ tịch. Bấm vào khung có hình máy ảnh để chụp rồi nộp lại." };

  let id: number;
  let txn: string;
  try {
    const photoKey = await saveImage("tich", u.id, photo);
    txn = await reserveTxnCode("tich");
    id = (
      await run("INSERT INTO tiches (agent_id, session_key, txn_id, total, lines, photo_key) VALUES (?, ?, ?, ?, ?, ?)", [
        u.id,
        s.key,
        txn,
        total,
        JSON.stringify(lines),
        photoKey,
      ])
    ).lastRowId;
  } catch (e) {
    return { error: (e as Error).message };
  }
  notifyTichSubmitted(u, total, id);
  logAgentEvent(u, s.date, { type: "tich", tich_id: id, txn_id: txn, lines, amount: total });
  redirect(`/dai-ly/tich/${id}`);
}

// ---------- hồ sơ ----------
export async function updateProfile(form: FormData) {
  const u = await requireUser("agent");
  const back = "/dai-ly/ho-so";
  const bin = str(form, "bank_bin");
  const bank = bin ? (await getBanks()).find((b) => b.bin === bin) : undefined;
  if (bin && !bank) go(back, { err: "Ngân hàng không hợp lệ" });
  const accountNo = str(form, "account_no").replace(/\s/g, "");
  if (accountNo && !/^\d{4,20}$/.test(accountNo)) go(back, { err: "Số tài khoản chỉ gồm chữ số" });
  const email = str(form, "email");
  if (email && !/^\S+@\S+\.\S+$/.test(email)) go(back, { err: "Email không hợp lệ" });

  let cccdKey = u.cccd_key;
  const cccd = form.get("cccd");
  if (cccd instanceof File && cccd.size > 0) {
    try {
      cccdKey = await saveImage("cccd", u.id, cccd);
    } catch (e) {
      go(back, { err: (e as Error).message });
    }
  }
  await run(
    "UPDATE users SET zalo = ?, phone = ?, email = ?, bank_bin = ?, bank_name = ?, account_no = ?, account_name = ?, address = ?, cccd_key = ? WHERE id = ?",
    [
      str(form, "zalo") || null,
      str(form, "phone") || null,
      email || null,
      bank?.bin ?? null,
      bank?.shortName ?? null,
      accountNo || null,
      str(form, "account_name").toUpperCase() || null,
      str(form, "address") || null,
      cccdKey,
      u.id,
    ],
  );
  go(back, { ok: "Đã lưu hồ sơ" });
}
