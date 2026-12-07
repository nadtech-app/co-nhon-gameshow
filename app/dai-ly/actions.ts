"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createLotoCodes, getSettings, isLotoDrawn, overridesAround, reserveTxnCode } from "@/lib/data";
import { all, first, run } from "@/lib/db";
import { logAgentEvent } from "@/lib/firestore";
import { notifyTichSubmitted } from "@/lib/push";
import { isAnimal } from "@/lib/animals";
import { saveImage } from "@/lib/storage";
import { openSession, vnToday } from "@/lib/time";
import { getBanks } from "@/lib/vietqr";

const go = (path: string, msg: { ok?: string; err?: string }): never =>
  redirect(`${path}${path.includes("?") ? "&" : "?"}${new URLSearchParams(msg as Record<string, string>)}`);

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const PHONE = /^0\d{9,10}$/;

/** Đợt đang mở theo giờ server; ngoài giờ trả null (quy tắc 1 của SPEC). */
async function currentSession() {
  const now = new Date();
  return openSession(now, await overridesAround(vnToday(now)));
}

// ---------- sổ ghi cược + mã loto ----------
export async function addBetLog(form: FormData) {
  const u = await requireUser("agent");
  const s = await currentSession();
  if (!s) go("/dai-ly/ghi-cuoc", { err: "Ngoài giờ nhận cược" });
  const name = str(form, "player_name");
  const phone = str(form, "player_phone").replace(/\s/g, "");
  const animal = Number(form.get("animal"));
  const amount = Math.round(Number(form.get("amount_k")) * 1000);
  if (!name || !PHONE.test(phone)) go("/dai-ly/ghi-cuoc", { err: "Nhập họ tên và SĐT hợp lệ (10–11 số)" });
  if (!isAnimal(animal)) go("/dai-ly/ghi-cuoc", { err: "Chọn con vật" });
  if (!Number.isInteger(amount) || amount <= 0) go("/dai-ly/ghi-cuoc", { err: "Số tiền không hợp lệ" });

  const log = await run("INSERT INTO bet_logs (agent_id, session_key, player_name, player_phone, animal, amount) VALUES (?, ?, ?, ?, ?, ?)", [
    u.id,
    s!.key,
    name,
    phone,
    animal,
    amount,
  ]);
  const codes = await createLotoCodes(log.lastRowId, u.id, s!.date, amount, name, phone);
  logAgentEvent(u, s!.date, { type: "bet", bet_log_id: log.lastRowId, player_name: name, player_phone: phone, animal, amount, codes });
  go("/dai-ly/ghi-cuoc", { ok: `Đã ghi cược cho ${name}` });
}

export async function deleteBetLog(form: FormData) {
  const u = await requireUser("agent");
  const s = await currentSession();
  const id = Number(form.get("id"));
  const log = await first<{ session_key: string; player_name: string; animal: number; amount: number }>("SELECT session_key, player_name, animal, amount FROM bet_logs WHERE id = ? AND agent_id = ? AND deleted = 0", [id, u.id]);
  if (!log || !s || log.session_key !== s.key) go("/dai-ly/ghi-cuoc", { err: "Chỉ xoá được dòng ghi cược của đợt đang mở" });
  await run("UPDATE bet_logs SET deleted = 1 WHERE id = ?", [id]);
  const drawn = await isLotoDrawn(s!.date);
  const codes = drawn ? [] : (await all<{ numbers: string }>("SELECT numbers FROM loto_codes WHERE bet_log_id = ? AND status = 'active'", [id])).map((c) => c.numbers);
  if (!drawn) await run("UPDATE loto_codes SET status = 'cancelled' WHERE bet_log_id = ?", [id]);
  logAgentEvent(u, s!.date, { type: "delete_bet", bet_log_id: id, player_name: log!.player_name, animal: log!.animal, amount: log!.amount, codes });
  go("/dai-ly/ghi-cuoc", { ok: "Đã xoá dòng ghi cược và huỷ mã loto của dòng đó" });
}

/** Sửa người nhận mã loto: được cả ngày, không phụ thuộc đợt; khoá sau khi xổ. */
export async function updateLotoCode(form: FormData) {
  const u = await requireUser("agent");
  const id = Number(form.get("id"));
  const name = str(form, "player_name");
  const phone = str(form, "player_phone").replace(/\s/g, "");
  const back = "/dai-ly/ghi-cuoc";
  if (!name || !PHONE.test(phone)) go(back, { err: "Nhập họ tên và SĐT hợp lệ" });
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
  const s = await currentSession();
  if (!s) return { error: "Ngoài giờ nộp tịch" };
  const settings = await getSettings();
  if (!settings.admin_bank_bin || !settings.admin_account_no) return { error: "Admin chưa cấu hình tài khoản nhận tiền" };

  const lines: Record<number, number> = {};
  for (let n = 1; n <= 36; n++) {
    const raw = str(form, `a${n}`);
    if (!raw) continue;
    const amount = Math.round(Number(raw) * 1000);
    if (!Number.isInteger(amount) || amount < 0) return { error: `Số tiền con ${n} không hợp lệ` };
    if (amount > 0) lines[n] = amount;
  }
  const total = Object.values(lines).reduce((a, b) => a + b, 0);
  if (total <= 0) return { error: "Tịch chưa có con nào" };
  const photo = form.get("photo");
  if (!(photo instanceof File) || photo.size === 0) return { error: "Bắt buộc chụp ảnh tờ tịch" };

  let id: number;
  try {
    const photoKey = await saveImage("tich", u.id, photo);
    const txn = await reserveTxnCode("tich");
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
