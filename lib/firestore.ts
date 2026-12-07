// Bản sao log hoạt động đại lý lên Firestore (chỉ để admin xem realtime).
// Luật: Firestore lỗi/thiếu cấu hình KHÔNG được ảnh hưởng chức năng chính → không bao giờ ném lỗi ra ngoài.
import type { Firestore } from "firebase-admin/firestore";
import { after } from "next/server";

export const LOG_COLLECTION = "agent_logs";

export type AgentEvent =
  | { type: "bet"; bet_log_id: number; player_name: string; player_phone: string; lines: Record<number, number>; amount: number; codes: string[] }
  | { type: "delete_bet"; bet_log_id: number; player_name: string; lines: Record<number, number>; amount: number; codes: string[] }
  | { type: "edit_code"; code_id: number; numbers: string; player_name: string; player_phone: string }
  | { type: "tich"; tich_id: number; txn_id: string; lines: Record<number, number>; amount: number }
  | { type: "bank_in"; provider: string; ref: string; amount: number; content: string; status: string; note: string | null };

/** "Đại lý" giả gom log webhook tiền vào thành 1 document / ngày. */
export const BANK_LOG_AGENT = { id: 0, agent_code: "BANK", name: "Webhook tiền vào" };

/** Firestore admin; null nếu chưa cấu hình hoặc khởi tạo lỗi. Import động để lỗi module cũng không làm hỏng trang. */
export async function getFirestoreDb(): Promise<Firestore | null> {
  const { FIREBASE_PROJECT_ID: projectId, FIREBASE_CLIENT_EMAIL: clientEmail, FIREBASE_PRIVATE_KEY: key } = process.env;
  if (!projectId || !clientEmail || !key) return null;
  try {
    const { cert, getApps, initializeApp } = await import("firebase-admin/app");
    const { getFirestore } = await import("firebase-admin/firestore");
    const app = getApps()[0] ?? initializeApp({ credential: cert({ projectId, clientEmail, privateKey: key.replace(/\\n/g, "\n") }) });
    return getFirestore(app);
  } catch (e) {
    console.error("[firestore] init lỗi", e);
    return null;
  }
}

/** 1 document / đại lý / ngày (`{date}_{agent_code}`), các hoạt động nằm trong mảng `events`. */
export function docId(date: string, agentCode: string) {
  return `${date}_${agentCode.replace(/\//g, "-")}`;
}

/** Ghi sau khi đã trả phản hồi cho đại lý (after), có timeout, nuốt mọi lỗi. */
export function logAgentEvent(agent: { id: number; agent_code: string | null; name: string }, date: string, event: AgentEvent) {
  const task = async () => {
    try {
      const db = await getFirestoreDb();
      if (!db) return;
      const { FieldValue } = await import("firebase-admin/firestore");
      const at = new Date().toISOString();
      const write = db
        .collection(LOG_COLLECTION)
        .doc(docId(date, agent.agent_code ?? String(agent.id)))
        .set(
          { date, agent_id: agent.id, agent_code: agent.agent_code, agent_name: agent.name, updated_at: at, events: FieldValue.arrayUnion({ ...event, at }) },
          { merge: true },
        );
      await Promise.race([write, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout 10s")), 10_000))]);
    } catch (e) {
      console.error("[firestore] ghi log lỗi", e);
    }
  };
  try {
    after(task);
  } catch {
    void task(); // ngoài request (script/test): chạy thẳng, vẫn không chặn
  }
}

/** Xoá 1 event (theo `at` + `type`) khỏi document log. Ném lỗi để admin biết xoá không được. */
export async function deleteLogEvent(id: string, at: string, type: string) {
  const db = await getFirestoreDb();
  if (!db) throw new Error("Firestore chưa cấu hình");
  const ref = db.collection(LOG_COLLECTION).doc(id);
  await db.runTransaction(async (tx) => {
    const events = ((await tx.get(ref)).get("events") ?? []) as { at: string; type: string }[];
    tx.update(ref, { events: events.filter((e) => !(e.at === at && e.type === type)) });
  });
}
