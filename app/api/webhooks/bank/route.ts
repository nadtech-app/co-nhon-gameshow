import { timingSafeEqual } from "node:crypto";
import { processBankTxn } from "@/lib/data";

/**
 * Webhook ngân hàng dạng chung. Payload:
 *   { "ref": "mã GD ngân hàng (duy nhất)", "direction": "in" | "out", "amount": 100000, "content": "nội dung CK", "provider"?: "vietinbank" }
 * Header bắt buộc: x-webhook-secret = WEBHOOK_SECRET.
 * shortcut: adapter VietinBank (định dạng + chữ ký riêng) làm ở T22 khi có hồ sơ Open API; đến lúc đó dùng payload chung này.
 */
export async function POST(req: Request) {
  const secret = process.env.WEBHOOK_SECRET ?? "";
  const given = req.headers.get("x-webhook-secret") ?? "";
  if (!secret || given.length !== secret.length || !timingSafeEqual(Buffer.from(given), Buffer.from(secret))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const raw = await req.text();
  let body: { ref?: unknown; direction?: unknown; amount?: unknown; content?: unknown; provider?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "invalid json" }, { status: 400 });
  }
  const { ref, direction, amount, content } = body;
  if (typeof ref !== "string" || !ref || (direction !== "in" && direction !== "out") || !Number.isInteger(amount) || typeof content !== "string") {
    return Response.json({ error: "invalid payload" }, { status: 400 });
  }

  const result = await processBankTxn({
    provider: typeof body.provider === "string" ? body.provider : "generic",
    ref,
    direction,
    amount: amount as number,
    content,
    raw,
  });
  return Response.json(result);
}
