import { processBankTxn } from "@/lib/data";
import { parsePay2s, pay2sAuthorized } from "@/lib/pay2s";

/**
 * Webhook Pay2S (tiền vào + tiền ra). Docs: https://developer.pay2s.vn/docs/webhook/tai-lieu-ky-thuat/
 * Pay2S chỉ coi là thành công khi HTTP 200 + `{ "success": true }`; lỗi thì gửi lại (tối đa ~6 lần).
 * Chống trùng + khớp mã/số tiền nằm trong processBankTxn (UNIQUE provider+ref, UPDATE … WHERE status='pending').
 */
export async function POST(req: Request) {
  if (!pay2sAuthorized(req.headers.get("authorization"), process.env.PAY2S_WEBHOOK_TOKEN)) {
    return Response.json({ success: false, error: "unauthorized" }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ success: false, error: "invalid json" }, { status: 400 });
  }
  const txns = parsePay2s(body);
  if (!txns) return Response.json({ success: false, error: "invalid payload" }, { status: 400 });

  // Lỗi DB → ném ra thành 500 để Pay2S gửi lại; gửi lại an toàn vì idempotent.
  const results = [];
  for (const t of txns) results.push({ id: t.ref, ...(await processBankTxn(t)) });
  return Response.json({ success: true, results });
}
