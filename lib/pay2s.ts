import { timingSafeEqual } from "node:crypto";
import type { BankTxn } from "./data";

/** Header phải đúng `Bearer <token>` — token Pay2S chỉ hiện 1 lần lúc tạo Hook. */
export function pay2sAuthorized(header: string | null, token: string | undefined) {
  if (!token || !header) return false;
  const want = Buffer.from(`Bearer ${token}`);
  const got = Buffer.from(header);
  return got.length === want.length && timingSafeEqual(got, want);
}

/**
 * Payload Pay2S `{ transactions: [{ id, transferType, transferAmount, content, ... }] }` → giao dịch chung.
 * null = payload sai cấu trúc. Giao dịch có transferType lạ bị bỏ qua (chỉ biết chắc "IN"; tiền ra giả định "OUT").
 */
export function parsePay2s(body: unknown): BankTxn[] | null {
  const list = (body as { transactions?: unknown })?.transactions;
  if (!Array.isArray(list)) return null;
  const out: BankTxn[] = [];
  for (const t of list) {
    const { id, transferType, transferAmount, content } = (t ?? {}) as Record<string, unknown>;
    const amount = Number(transferAmount);
    if ((typeof id !== "string" && typeof id !== "number") || id === "" || !Number.isInteger(amount) || amount <= 0) return null;
    const type = String(transferType ?? "").toUpperCase();
    if (type !== "IN" && type !== "OUT") {
      console.warn("pay2s: bỏ qua transferType lạ", id, transferType);
      continue;
    }
    out.push({
      provider: "pay2s",
      ref: String(id),
      direction: type === "IN" ? "in" : "out",
      amount,
      content: typeof content === "string" ? content : "",
      raw: JSON.stringify(t),
    });
  }
  return out;
}
