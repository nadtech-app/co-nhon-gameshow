import Link from "next/link";
import { ExportTable } from "@/components/export-table";
import { Badge, Card, Empty, formatVnd, statusText, Title } from "@/components/ui";
import { animalLabel } from "@/lib/animals";
import { requireUser } from "@/lib/auth";
import type { Payout } from "@/lib/data";
import { all } from "@/lib/db";
import { formatDate, sessionLabel } from "@/lib/time";

export default async function LichSuPage() {
  const u = await requireUser("agent");
  const [tiches, payouts, wins, draws] = await Promise.all([
    all<{ id: number; session_key: string; total: number; status: string; txn_id: string }>(
      "SELECT id, session_key, total, status, txn_id FROM tiches WHERE agent_id = ? ORDER BY id DESC LIMIT 100",
      [u.id],
    ),
    all<Payout>("SELECT * FROM payouts WHERE agent_id = ? ORDER BY id DESC LIMIT 100", [u.id]),
    all<{ date: string; numbers: string; player_name: string; player_phone: string; prize: string | null }>(
      "SELECT date, numbers, player_name, player_phone, prize FROM loto_codes WHERE agent_id = ? AND drawn = 1 ORDER BY date DESC, id LIMIT 100",
      [u.id],
    ),
    all<{ session_key: string; animal: number }>("SELECT session_key, animal FROM draws ORDER BY session_key DESC LIMIT 30"),
  ]);

  return (
    <>
      <ExportTable
        sheet="Tiền được chi"
        head={["Khoản", "Mã chuyển khoản", "Tiền", "Trạng thái"]}
        rows={payouts.map((p) => [p.kind === "win" ? `Trúng thưởng ${sessionLabel(p.ref)}` : "Hoa hồng cả mùa", p.txn_id, p.amount, statusText(p.status === "paid" ? "paid" : "unpaid")])}
      />
      <ExportTable
        sheet="Mã loto trúng"
        head={["Ngày", "Mã loto", "Người chơi", "SĐT", "Giải"]}
        rows={wins.map((w) => [formatDate(w.date), w.numbers, w.player_name, w.player_phone, w.prize ?? "Đang chờ admin báo giải"])}
      />
      <ExportTable
        sheet="Tịch đã nộp"
        head={["Đợt", "Mã chuyển khoản", "Tiền", "Trạng thái"]}
        rows={tiches.map((t) => [sessionLabel(t.session_key), t.txn_id, t.total, statusText(t.status)])}
      />
      <ExportTable sheet="Kết quả các đợt" head={["Đợt", "Con trúng"]} rows={draws.map((d) => [sessionLabel(d.session_key), animalLabel(d.animal)])} />
      <Card>
        <Title icon="fa-money-bill-transfer">Tiền bạn được nhận</Title>
        {payouts.length ? (
          <ul className="divide-y divide-slate-100 text-sm">
            {payouts.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 py-2">
                <span className="min-w-0">
                  {p.kind === "win" ? `Trúng thưởng ${sessionLabel(p.ref)}` : "Hoa hồng cả mùa"}
                  <span className="block font-mono text-xs text-slate-500">{p.txn_id}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <b>{formatVnd(p.amount)}</b> <Badge status={p.status === "paid" ? "paid" : "unpaid"} />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Chưa có khoản tiền nào</Empty>
        )}
      </Card>

      <Card>
        <Title icon="fa-ticket">Mã loto trúng</Title>
        {wins.length ? (
          <ul className="divide-y divide-slate-100 text-sm">
            {wins.map((w) => (
              <li key={`${w.date}-${w.numbers}`} className="py-2">
                <div className="flex justify-between">
                  <span className="font-mono font-bold">{w.numbers}</span>
                  <span className="font-semibold text-amber-700">{w.prize ?? "Đang chờ admin báo giải"}</span>
                </div>
                <p className="text-xs text-slate-500">
                  {formatDate(w.date)} · {w.player_name} · {w.player_phone}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Chưa có mã nào trúng</Empty>
        )}
      </Card>

      <Card>
        <Title icon="fa-file-invoice-dollar">Tịch đã nộp</Title>
        {tiches.length ? (
          <ul className="divide-y divide-slate-100 text-sm">
            {tiches.map((t) => (
              <li key={t.id}>
                <Link href={`/dai-ly/tich/${t.id}`} className="flex items-center justify-between gap-2 py-2">
                  <span className="min-w-0">
                    {sessionLabel(t.session_key)} <span className="font-mono text-xs text-slate-500">{t.txn_id}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    {formatVnd(t.total)} <Badge status={t.status} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Bạn chưa nộp tịch nào</Empty>
        )}
      </Card>

      <Card>
        <Title icon="fa-trophy">Kết quả các đợt</Title>
        {draws.length ? (
          <ul className="divide-y divide-slate-100 text-sm">
            {draws.map((d) => (
              <li key={d.session_key} className="flex justify-between py-2">
                <span className="text-slate-500">{sessionLabel(d.session_key)}</span>
                <span className="font-semibold">{animalLabel(d.animal)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Chưa có kết quả nào</Empty>
        )}
      </Card>
    </>
  );
}
