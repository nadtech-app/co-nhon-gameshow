import { ConfirmButton } from "@/components/confirm-button";
import { btn, btnSm, Card, Empty, Flash, input, param, Title } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { agentsById, isLotoDrawn } from "@/lib/data";
import { all } from "@/lib/db";
import { LOTO_PICK, lotoQuota } from "@/lib/loto";
import { formatDate, vnToday } from "@/lib/time";
import { drawLotoAction, setLotoPrize } from "../actions";

type Code = { id: number; agent_id: number; numbers: string; player_name: string; player_phone: string; prize: string | null };

export default async function LotoPage({ searchParams }: PageProps<"/admin/loto">) {
  await requireUser("admin");
  const date = (await param(searchParams, "date")) || vnToday();
  const self = `/admin/loto?date=${date}`;
  const drawn = await isLotoDrawn(date);
  const [perAgent, winners, agents] = await Promise.all([
    all<{ agent_id: number; active: number; cancelled: number; confirmed: number | null }>(
      `SELECT l.agent_id,
         SUM(l.status = 'active') AS active, SUM(l.status = 'cancelled') AS cancelled,
         (SELECT SUM(total) FROM tiches t WHERE t.agent_id = l.agent_id AND t.status = 'confirmed' AND t.session_key IN (?, ?)) AS confirmed
       FROM loto_codes l WHERE l.date = ? GROUP BY l.agent_id`,
      [`${date}_S`, `${date}_C`, date],
    ),
    all<Code>("SELECT * FROM loto_codes WHERE date = ? AND drawn = 1 ORDER BY id", [date]),
    agentsById(),
  ]);

  return (
    <>
      <Flash ok={await param(searchParams, "ok")} err={await param(searchParams, "err")} />
      <form className="flex gap-2">
        <input type="date" name="date" defaultValue={date} className={`${input} py-2`} aria-label="Ngày" />
        <button className={`${btnSm} bg-blue-900 text-white`}>Xem</button>
      </form>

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
        {!drawn && perAgent.length > 0 && (
          <form action={drawLotoAction} className="mt-3">
            <input type="hidden" name="date" value={date} />
            <ConfirmButton
              message={`Xổ loto ngày ${formatDate(date)}? Mã vượt quota sẽ bị huỷ, chọn ngẫu nhiên ${LOTO_PICK} mã. Chỉ xổ 1 lần.`}
              className={`${btn} w-full`}
            >
              <i className="fa-solid fa-shuffle" aria-hidden="true" /> Xổ: chọn ngẫu nhiên {LOTO_PICK} mã
            </ConfirmButton>
          </form>
        )}
      </Card>

      {drawn && (
        <Card>
          <Title icon="fa-trophy">Mã trúng · gán giải</Title>
          {winners.length ? (
            <ul className="space-y-2">
              {winners.map((w) => (
                <li key={w.id} className="rounded-xl p-2 ring-1 ring-slate-200">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-base font-bold">{w.numbers}</span>
                    <span className="text-sm">
                      {agents.get(w.agent_id)?.agent_code} · {w.player_name} · {w.player_phone}
                    </span>
                  </div>
                  <form action={setLotoPrize} className="mt-1 flex gap-1">
                    <input type="hidden" name="id" value={w.id} />
                    <input type="hidden" name="back" value={self} />
                    <input name="prize" defaultValue={w.prize ?? ""} placeholder="vd Giải nhất" className={`${input} py-2 text-sm`} aria-label={`Giải cho mã ${w.numbers}`} />
                    <button className={`${btnSm} bg-blue-900 text-white`} aria-label="Lưu giải">
                      <i className="fa-solid fa-check" aria-hidden="true" />
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Không có mã hợp lệ để xổ</Empty>
          )}
        </Card>
      )}
    </>
  );
}
