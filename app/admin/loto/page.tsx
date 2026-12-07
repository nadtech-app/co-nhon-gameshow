import { ExportTable } from "@/components/export-table";
import { LotoDrawForm, type LotoWin, LotoWinners } from "@/components/draw-forms";
import { btnSm, Card, Empty, Flash, input, param, Title } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { agentsById, getOverrides, getSettings, isLotoDrawn } from "@/lib/data";
import { all } from "@/lib/db";
import { lotoQuota } from "@/lib/loto";
import { formatDate, isSessionClosed, vnToday } from "@/lib/time";

export default async function LotoPage({ searchParams }: PageProps<"/admin/loto">) {
  const date = (await param(searchParams, "date")) || vnToday();
  const self = `/admin/loto?date=${date}`;
  const u = await requireUser("admin");
  const [drawn, overrides, settings, perAgent, winners, agents] = await Promise.all([
    isLotoDrawn(date),
    getOverrides([date]),
    getSettings(),
    all<{ agent_id: number; active: number; cancelled: number; confirmed: number | null }>(
      `SELECT l.agent_id,
         SUM(l.status = 'active') AS active, SUM(l.status = 'cancelled') AS cancelled,
         (SELECT SUM(total) FROM tiches t WHERE t.agent_id = l.agent_id AND t.status = 'confirmed' AND t.session_key IN (?, ?)) AS confirmed
       FROM loto_codes l WHERE l.date = ? GROUP BY l.agent_id`,
      [`${date}_S`, `${date}_C`, date],
    ),
    all<LotoWin>("SELECT * FROM loto_codes WHERE date = ? AND drawn = 1 ORDER BY id", [date]),
    agentsById(u),
  ]);
  const closed = isSessionClosed(`${date}_C`, new Date(), overrides, settings.sessions_closed);

  return (
    <>
      <Flash ok={await param(searchParams, "ok")} err={await param(searchParams, "err")} />
      <form className="flex gap-2">
        <input type="date" name="date" defaultValue={date} className={`${input} py-2`} aria-label="Ngày" />
        <button className={`${btnSm} bg-blue-900 text-white`}>Xem</button>
      </form>

      <ExportTable
        sheet={`Mã loto ${date}`}
        head={["Mã ĐL", "Đại lý", "Mã hợp lệ", "Quota theo tịch", "Đã huỷ", "Tịch xác nhận trong ngày"]}
        rows={perAgent.map((r) => [agents.get(r.agent_id)?.agent_code, agents.get(r.agent_id)?.name, r.active, lotoQuota(r.confirmed ?? 0), r.cancelled, r.confirmed ?? 0])}
      />
      <ExportTable
        sheet="Mã trúng"
        head={["Mã loto", "Mã ĐL", "Người chơi", "SĐT", "Giải"]}
        rows={winners.map((w) => [w.numbers, agents.get(w.agent_id)?.agent_code, w.player_name, w.player_phone, w.prize])}
      />
      <Card>
        <Title icon="fa-ticket">Mã loto ngày {formatDate(date)}</Title>
        {perAgent.length ? (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="py-1">Đại lý</th>
                <th>Mã hợp lệ</th>
                <th>Quota theo tịch</th>
                <th>Đã huỷ</th>
              </tr>
            </thead>
            <tbody>
              {perAgent.map((r) => {
                const quota = lotoQuota(r.confirmed ?? 0);
                return (
                  <tr key={r.agent_id} className="border-t border-slate-100">
                    <td className="py-1">{agents.get(r.agent_id)?.agent_code}</td>
                    <td className={!drawn && r.active > quota ? "font-bold text-red-700" : ""}>{r.active}</td>
                    <td>{quota}</td>
                    <td>{r.cancelled}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <Empty>Không có mã loto</Empty>
        )}
        <div className="mt-3">
          <LotoDrawForm date={date} back={self} drawn={drawn} closed={closed} hasCodes={perAgent.length > 0} />
        </div>
      </Card>

      <Card>
          <Title icon="fa-trophy">Mã trúng · gán giải</Title>
          <LotoWinners winners={winners} agents={agents} back={self} drawn={drawn} />
        </Card>
    </>
  );
}
