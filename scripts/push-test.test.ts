// Kiểm thông báo FCM thật (không chạy trong `npm test`). Dùng: npm run push-test
// Liệt kê token đã lưu trong Firestore và bắn thông báo thử tới admin + từng đại lý có token.
import { it } from "vitest";
import { getFirestoreDb } from "../lib/firestore";
import { sendPush, TOKEN_COLLECTION } from "../lib/push";

it.skipIf(!process.env.PUSH_TEST)("push thật", async () => {
  const db = await getFirestoreDb();
  if (!db) throw new Error("Thiếu FIREBASE_* trong .env.local");
  const docs = (await db.collection(TOKEN_COLLECTION).get()).docs.map((d) => d.data());
  console.log(`Token trong Firestore: ${docs.length}`, docs.map((d) => `${d.role}#${d.user_id} @${d.updated_at}`));
  console.log("→ admin:", await sendPush({ role: "admin" }, { title: "Test FCM", body: "Đại lý TEST01 đã nộp tịch với số tiền 100.000đ", link: "/admin/tich" }), "thiết bị");
  for (const id of new Set(docs.filter((d) => d.role === "agent").map((d) => d.user_id as number)))
    console.log(`→ đại lý #${id}:`, await sendPush({ userId: id }, { title: "Test FCM", body: "Hệ thống đã chuyển khoản số tiền 100.000đ, vui lòng kiểm tra tài khoản", link: "/dai-ly/lich-su" }), "thiết bị");
}, 30_000);
