// Ảnh QR theo chuẩn VietQR (quicklink img.vietqr.io). Số tiền phải là số đã lưu trong DB để webhook khớp.
export function vietQrUrl(p: { bin: string; accountNo: string; accountName?: string | null; amount: number; content: string }) {
  const q = new URLSearchParams({ amount: String(p.amount), addInfo: p.content, accountName: p.accountName ?? "" });
  return `https://img.vietqr.io/image/${encodeURIComponent(p.bin)}-${encodeURIComponent(p.accountNo)}-compact2.png?${q}`;
}

export type Bank = { bin: string; shortName: string; name: string };

export async function getBanks(): Promise<Bank[]> {
  const res = await fetch("https://api.vietqr.io/v2/banks", { next: { revalidate: 86400 } });
  if (!res.ok) throw new Error(`Không tải được danh sách ngân hàng VietQR (${res.status})`);
  const json = (await res.json()) as { data: Bank[] };
  return json.data.map(({ bin, shortName, name }) => ({ bin, shortName, name }));
}

/** Nội dung CK chi trả thưởng: `CN TT <mã đại lý> <transaction id>` (webhook vẫn chỉ khớp transaction id + số tiền). */
export const winPayoutContent = (agentCode: string | null | undefined, txnId: string) => `CN TT ${agentCode ?? ""} ${txnId}`.replace(/\s+/g, " ");
