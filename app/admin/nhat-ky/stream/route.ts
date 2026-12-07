import { getUser } from "@/lib/auth";
import { agentsById } from "@/lib/data";
import { getFirestoreDb, LOG_COLLECTION } from "@/lib/firestore";
import { vnToday } from "@/lib/time";

// Giữ kết nối tối đa 5 phút; EventSource phía trình duyệt tự nối lại.
export const maxDuration = 300;

/** SSE: server nghe Firestore (onSnapshot) và đẩy log của 1 ngày xuống trang admin. Rules Firestore để đóng, chỉ server đọc. */
export async function GET(req: Request) {
  const u = await getUser();
  if (u?.role !== "admin" && u?.role !== "mod") return new Response("Unauthorized", { status: 401 });
  // moderator: chỉ log của đại lý được giao (không có log webhook tiền vào)
  const allowed = u.role === "mod" ? await agentsById(u) : null;
  const date = new URL(req.url).searchParams.get("date") ?? "";
  const day = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : vnToday();

  const enc = new TextEncoder();
  let stop = () => {};
  const stream = new ReadableStream({
    async start(ctrl) {
      const send = (event: string, data: unknown) => {
        try {
          ctrl.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        } catch {} // stream đã đóng
      };
      const db = await getFirestoreDb();
      if (!db) {
        send("fail", "Firestore chưa cấu hình hoặc lỗi khởi tạo");
        return ctrl.close();
      }
      const unsub = db
        .collection(LOG_COLLECTION)
        .where("date", "==", day)
        .onSnapshot(
          (snap) =>
            send(
              "logs",
              snap.docs.filter((d) => !allowed || allowed.has(d.get("agent_id"))).map((d) => ({ ...d.data(), id: d.id })),
            ),
          (err) => {
            console.error("[firestore] onSnapshot lỗi", err);
            send("fail", "Mất kết nối Firestore");
            stop();
          },
        );
      const ping = setInterval(() => send("ping", Date.now()), 25_000);
      stop = () => {
        clearInterval(ping);
        unsub();
        try {
          ctrl.close();
        } catch {}
      };
      req.signal.addEventListener("abort", () => stop());
    },
    cancel: () => stop(),
  });
  return new Response(stream, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive" } });
}
