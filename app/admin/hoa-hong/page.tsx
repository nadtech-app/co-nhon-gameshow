import Link from "next/link";
import { ExportTable } from "@/components/export-table";
import { ConfirmButton } from "@/components/confirm-button";
import { Badge, btn, btnSm, Card, Empty, Flash, formatVnd, param, statusText, Title } from "@/components/ui";
import { requireUser, STAFF } from "@/lib/auth";
import { agentScope, agentsById, getSettings, seasonCommissions, seasonRef, type Payout } from "@/lib/data";
import { all } from "@/lib/db";
import { formatDate, vnToday } from "@/lib/time";
import { generateCommission, markPayoutPaid } from "../actions";

export default async function HoaHongPage({ searchParams }: PageProps<"/admin/hoa-hong">) {
  const [u, s] = await Promise.all([requireUser(STAFF), getSettings()]);
  const flash = <Flash ok={await param(searchParams, "ok")} err={await param(searchParams, "err")} />;
  if (!s.season_start || !s.season_end)
    return (
      <Card>
        <Title icon="fa-percent">Hoa hồng đại lý</Title>
        {flash}
        <Empty>
          Chưa cấu hình ngày mùa gameshow. <Link href="/admin/cai-dat" className="underline">Vào cài đặt</Link>
        </Empty>
      </Card>
    );

  const ref = seasonRef(s.season_start, s.season_end);
  const ended = vnToday() > s.season_end;
  const [scope, sp] = agentScope(u);
  const [all_, payouts, agents] = await Promise.all([
    seasonCommissions(s.season_start, s.season_end),
    all<Payout>(`SELECT * FROM payouts WHERE kind = 'commission' AND ref = ?${scope} ORDER BY agent_id`, [ref, ...sp]),
    agentsById(u),
  ]);
  const preview = new Map([...all_].filter(([id]) => agents.has(id)));
  const total = [...preview.values()].reduce((a, b) => a + b, 0);
  // Đã chốt → hiện khoản chi (có trạng thái); chưa chốt → hiện tạm tính.
  const rows = payouts.length
    ? payouts.map((p) => [p.agent_id, p.amount, p] as const)
    : [...preview].map(([id, amt]) => [id, amt, null as Payout | null] as const);

  return (
    <Card>
      <Title icon="fa-percent">Hoa hồng đại lý · mùa {formatDate(s.season_start)} → {formatDate(s.season_end)}</Title>
      {flash}
      <p className="mb-3 text-xs text-slate-500">
        10% trên các con có tiền ≤ ngưỡng (con nhỏ nhất × 100/15, làm tròn lên nghìn), chỉ đợt có ≥ 21 con. Tính theo từng đợt, cộng dồn cả mùa, chi 1 lần sau khi mùa kết thúc. Bấm tên đại lý để xem chi tiết từng con/phiên và xuất Excel.
      </p>
      <p className="mb-3 text-sm">
        Tạm tính: <b>{formatVnd(total)}</b> cho {preview.size} đại lý
      </p>
      {ended ? (
        <div className="mb-3 flex flex-wrap gap-2">
          {u.role === "admin" && (
            <form action={generateCommission}>
              <ConfirmButton message="Chốt danh sách chi hoa hồng cả mùa?" className={btn}>
                <i className="fa-solid fa-calculator" aria-hidden="true" /> Chốt danh sách chi
              </ConfirmButton>
            </form>
          )}
          {payouts.length > 0 && (
            <Link href={`/admin/in?kind=commission&ref=${encodeURIComponent(ref)}`} target="_blank" className={btn}>
              <i className="fa-solid fa-print" aria-hidden="true" /> In danh sách chi (PDF)
            </Link>
          )}
        </div>
      ) : (
        <p className="mb-3 rounded-xl bg-amber-50 p-2 text-sm text-amber-900">Mùa chưa kết thúc — chỉ xem tạm tính.</p>
      )}
      <ExportTable
        sheet="Hoa hồng cả mùa"
        head={["Mã ĐL", "Đại lý", "Hoa hồng", "Mã CK", "Ngân hàng", "STK", "Trạng thái"]}
        rows={rows.map(([id, amt, p]) => {
          const a = agents.get(id);
          return [a?.agent_code, a?.name, amt, p?.txn_id, a?.bank_name, a?.account_no, p ? statusText(p.status === "paid" ? "paid" : "unpaid") : "Tạm tính"];
        })}
      />
      {rows.length ? (
        <ul className="divide-y divide-slate-100 text-sm">
          {rows.map(([id, amt, p]) => {
            const a = agents.get(id);
            return (
              <li key={id} className="flex items-center justify-between gap-2 py-2">
                <span className="min-w-0">
                  <Link href={`/admin/hoa-hong/${id}`} className="underline">
                    <b>{a?.agent_code}</b> {a?.name}
                  </Link>
                  {p && <span className="block font-mono text-xs text-slate-500">mã CK {p.txn_id}</span>}
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <b>{formatVnd(amt)}</b>
                  {p && <Badge status={p.status === "paid" ? "paid" : "unpaid"} />}
                  {p?.status === "pending" && (
                    <form action={markPayoutPaid}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="back" value="/admin/hoa-hong" />
                      <ConfirmButton message={`Đánh dấu đã chi hoa hồng ${formatVnd(amt)}?`} className={`${btnSm} bg-slate-200`}>
                        Đã chi
                      </ConfirmButton>
                    </form>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty>Chưa có đại lý nào đủ điều kiện</Empty>
      )}
    </Card>
  );
}
