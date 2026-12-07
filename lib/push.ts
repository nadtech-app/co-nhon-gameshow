// Thông báo FCM. Giống log Firestore: lỗi/thiếu cấu hình KHÔNG được ảnh hưởng chức năng chính → không bao giờ ném lỗi.
import { createHash } from "node:crypto";
import { after } from "next/server";
import { first } from "./db";
import { getFirestoreDb } from "./firestore";
import { formatVnd } from "./money";

export const TOKEN_COLLECTION = "push_tokens";

type Target = { role: "admin" } | { userId: number };
type Msg = { title: string; body: string; link: string; tag?: string };

/** Chạy sau khi đã trả phản hồi; ngoài request (script/test) thì chạy thẳng. */
function background(task: () => Promise<void>) {
  const safe = async () => {
    try {
      await Promise.race([task(), new Promise((_, rej) => setTimeout(() => rej(new Error("timeout 15s")), 15_000))]);
    } catch (e) {
      console.error("[push] lỗi", e);
    }
  };
  try {
    after(safe);
  } catch {
    void safe();
  }
}

export const PUSH_COOKIE = "fcm_token";
const tokenDoc = (token: string) => createHash("sha256").update(token).digest("hex");

/** 1 doc / thiết bị (theo token): người đăng nhập sau ghi đè → thông báo luôn tới đúng người đang dùng máy. */
export async function saveToken(user: { id: number; role: string }, token: string) {
  const db = await getFirestoreDb();
  if (!db) return false;
  await db.collection(TOKEN_COLLECTION).doc(tokenDoc(token)).set({ token, user_id: user.id, role: user.role, updated_at: new Date().toISOString() });
  return true;
}

/** Đăng xuất: gỡ thiết bị khỏi tài khoản. Tối đa 3 giây, lỗi bỏ qua (không chặn đăng xuất). */
export async function removeToken(token: string) {
  try {
    const db = await getFirestoreDb();
    if (db) await Promise.race([db.collection(TOKEN_COLLECTION).doc(tokenDoc(token)).delete(), new Promise((r) => setTimeout(r, 3000))]);
  } catch (e) {
    console.error("[push] xoá token lỗi", e);
  }
}

/** Gửi tới mọi thiết bị của đích; xoá token đã hết hạn. Trả về số thiết bị nhận thành công. */
export async function sendPush(target: Target, msg: Msg) {
  const db = await getFirestoreDb();
  if (!db) return 0;
  const col = db.collection(TOKEN_COLLECTION);
  const snap = await ("role" in target ? col.where("role", "==", target.role) : col.where("user_id", "==", target.userId)).get();
  if (snap.empty) return 0;
  const { getMessaging } = await import("firebase-admin/messaging");
  const res = await getMessaging().sendEachForMulticast({
    tokens: snap.docs.map((d) => d.get("token") as string),
    // data-only: service worker / tab tự hiện thông báo
    data: { title: msg.title, body: msg.body, link: msg.link, tag: msg.tag ?? "" },
    webpush: { headers: { Urgency: "high" } },
  });
  await Promise.all(
    res.responses.map((r, i) =>
      r.error?.code === "messaging/registration-token-not-registered" || r.error?.code === "messaging/invalid-registration-token"
        ? snap.docs[i].ref.delete()
        : null,
    ),
  );
  return res.successCount;
}

/** Báo admin + moderator quản lý đại lý (nếu có). */
export function notifyTichSubmitted(agent: { agent_code: string | null; name: string; moderator_id: number | null }, total: number, tichId: number) {
  background(async () => {
    const msg = { title: "Tịch mới", body: `Đại lý ${agent.agent_code} · ${agent.name} đã nộp tịch với số tiền ${formatVnd(total)}`, link: "/admin/tich", tag: `tich-${tichId}` };
    await Promise.all([sendPush({ role: "admin" }, msg), agent.moderator_id && sendPush({ userId: agent.moderator_id }, msg)]);
  });
}

export function notifyPayoutPaid(payoutId: number) {
  background(async () => {
    const p = await first<{ agent_id: number; amount: number }>("SELECT agent_id, amount FROM payouts WHERE id = ? AND status = 'paid'", [payoutId]);
    if (!p) return;
    await sendPush(
      { userId: p.agent_id },
      { title: "Đã chuyển khoản", body: `Hệ thống đã chuyển khoản số tiền ${formatVnd(p.amount)}, vui lòng kiểm tra tài khoản`, link: "/dai-ly/lich-su", tag: `payout-${payoutId}` },
    );
  });
}
