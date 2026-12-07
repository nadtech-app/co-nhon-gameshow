import { PrintButton } from "@/components/print-button";
import { formatVnd, param, statusText } from "@/components/ui";
import { animalLabel } from "@/lib/animals";
import { requireUser, STAFF } from "@/lib/auth";
import { agentScope, agentsById, type Payout } from "@/lib/data";
import { all } from "@/lib/db";
import { multiplier } from "@/lib/settlement";
import { formatDate, sessionLabel } from "@/lib/time";
import { vietQrUrl, winPayoutContent } from "@/lib/vietqr";

// Trang in danh sách chi: bấm In → "Lưu thành PDF" hoặc in giấy. Số tiền trong QR = số đã lưu (khớp webhook).
export default async function InPage({ searchParams }: PageProps<"/admin/in">) {
  const kind = (await param(searchParams, "kind")) === "commission" ? "commission" : "win";
  const ref = (await param(searchParams, "ref")) ?? "";
  const u = await requireUser(STAFF);
  const [scope, sp] = agentScope(u);
  const [payouts, agents] = await Promise.all([
    all<Payout>(`SELECT * FROM payouts WHERE kind = ? AND ref = ?${scope} ORDER BY agent_id`, [kind, ref, ...sp]),
    agentsById(u),
  ]);
  const title =
    kind === "win" ? `Danh sách chi trúng thưởng — ${sessionLabel(ref)}` : `Danh sách chi hoa hồng — mùa ${ref.replace("season:", "").split("_").map(formatDate).join(" → ")}`;
  const total = payouts.reduce((a, p) => a + p.amount, 0);
  // Bắt buộc: danh sách chi trúng thưởng hiện mọi đại lý, kể cả không trúng.
  const payIds = new Set(payouts.map((p) => p.agent_id));
  const others = kind === "win" ? [...agents.values()].filter((a) => !payIds.has(a.id)) : [];
  const paid = payouts.filter((p) => p.status === "paid").reduce((a, p) => a + p.amount, 0);

  return (
    <div className="bg-white p-4 text-sm text-black">
      <div className="mb-3 flex items-center justify-between gap-3 print:hidden">
        <p className="text-slate-600">Liệt kê mọi khoản chi; khoản chưa chi có QR. Trong hộp thoại in chọn “Lưu thành PDF” để xuất file.</p>
        <PrintButton />
      </div>
      <h1 className="text-lg font-bold">{title}</h1>
      <p className="mb-3">
        {payouts.length} đại lý trúng{others.length ? ` · ${others.length} đại lý không trúng` : ""} · Tổng <b>{formatVnd(total)}</b> · đã chi {formatVnd(paid)} · còn phải chi <b>{formatVnd(total - paid)}</b>
      </p>
      <table className="w-full border-collapse">
        <thead>
          <tr className="[&>th]:border [&>th]:border-black [&>th]:p-1 [&>th]:text-left">
            <th>Tên đại lý</th>
            <th>Mã ĐL</th>
            {kind === "win" ? (
              <>
                <th>Con đặt</th>
                <th>Tiền đặt</th>
                <th>Tiền trúng</th>
              </>
            ) : (
              <th>Hoa hồng</th>
            )}
            <th>Tổng</th>
            <th>Trạng thái</th>
            <th>QR chuyển tiền</th>
          </tr>
        </thead>
        <tbody>
          {payouts.map((p) => {
            const a = agents.get(p.agent_id);
            const d = JSON.parse(p.detail) as { animal?: number; bet?: number };
            return (
              <tr key={p.id} className="break-inside-avoid align-top [&>td]:border [&>td]:border-black [&>td]:p-1">
                <td>
                  <b>{a?.name}</b>
                  <div className="text-xs">
                    {a?.bank_name} · {a?.account_no ?? "CHƯA CÓ STK"} · {a?.account_name}
                  </div>
                </td>
                <td>{a?.agent_code}</td>
                {kind === "win" ? (
                  <>
                    <td>{d.animal ? animalLabel(d.animal) : ""}</td>
                    <td>{formatVnd(d.bet ?? 0)}</td>
                    <td>
                      {formatVnd(p.amount)} (×{d.animal ? multiplier(d.animal) : ""})
                    </td>
                  </>
                ) : (
                  <td>{formatVnd(p.amount)}</td>
                )}
                <td className="font-bold">
                  {formatVnd(p.amount)}
                  <div className="font-mono text-xs font-normal">ND: {p.txn_id}</div>
                </td>
                <td className={p.status === "paid" ? "" : "font-bold"}>
                  {statusText(p.status === "paid" ? "paid" : "unpaid")}
                  {p.paid_at && <div className="text-xs font-normal">{p.paid_at} UTC</div>}
                </td>
                <td className="w-36">
                  {p.status === "paid" ? (
                    "—"
                  ) : a?.bank_bin && a.account_no ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={vietQrUrl({ bin: a.bank_bin, accountNo: a.account_no, accountName: a.account_name, amount: p.amount, content: kind === "win" ? winPayoutContent(a.agent_code, p.txn_id) : p.txn_id })}
                      alt={`QR ${a.agent_code}`}
                      className="w-36"
                    />
                  ) : (
                    "Đại lý chưa cập nhật STK"
                  )}
                </td>
              </tr>
            );
          })}
          {others.map((a) => (
            <tr key={`a${a.id}`} className="break-inside-avoid align-top [&>td]:border [&>td]:border-black [&>td]:p-1">
              <td>
                <b>{a.name}</b>
              </td>
              <td>{a.agent_code}</td>
              <td colSpan={5}>Không trúng</td>
              <td>—</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
