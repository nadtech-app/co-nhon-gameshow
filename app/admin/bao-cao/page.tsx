import { btn, Card, Empty, formatVnd, input, label, param, Title } from "@/components/ui";
import { ANIMALS, animalLabel } from "@/lib/animals";
import { requireUser, STAFF } from "@/lib/auth";
import { agentScope, agentsById, getSettings, type Tich } from "@/lib/data";
import { all } from "@/lib/db";
import { buildReport, type Figures } from "@/lib/report";
import { vnToday } from "@/lib/time";

const COLS: [keyof Figures, string][] = [
  ["revenue", "Doanh thu"],
  ["winnings", "Trả thưởng"],
  ["commission", "HH đại lý 10%"],
  ["hoiXuan", "HH hội xuân 6%"],
  ["profit", "Lợi nhuận"],
];

function FigureTable({ file, sheet, head, rows, total }: { file?: string; sheet: string; head: string; rows: [string, Figures][]; total?: Figures }) {
  return (
    <div className="overflow-x-auto">
      <table data-sheet={sheet} data-file={file} className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left text-slate-500">
            <th className="py-1">{head}</th>
            {COLS.map(([, t]) => (
              <th key={t} className="text-right">
                {t}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, f]) => (
            <tr key={name} className="border-b border-slate-100">
              <td className="py-1">{name}</td>
              {COLS.map(([k]) => (
                <td key={k} data-t="n" data-v={f[k]} className={`text-right ${k === "profit" && f[k] < 0 ? "text-red-700" : ""}`}>
                  {f[k].toLocaleString("vi-VN")}
                </td>
              ))}
            </tr>
          ))}
          {total && (
            <tr className="font-bold">
              <td className="py-1">Tổng</td>
              {COLS.map(([k]) => (
                <td key={k} data-t="n" data-v={total[k]} className="text-right">
                  {total[k].toLocaleString("vi-VN")}
                </td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default async function BaoCaoPage({ searchParams }: PageProps<"/admin/bao-cao">) {
  const [u, s] = await Promise.all([requireUser(STAFF), getSettings()]);
  const from = (await param(searchParams, "from")) || s.season_start || vnToday();
  const to = (await param(searchParams, "to")) || vnToday();
  const slot = (await param(searchParams, "slot")) || "";
  const agentId = Number(await param(searchParams, "agent")) || null;
  const animal = Number(await param(searchParams, "animal")) || null;

  const where = ["session_key >= ?", "session_key <= ?"];
  const params: (string | number)[] = [`${from}_`, `${to}_Z`];
  if (slot === "S" || slot === "C") where.push(`session_key LIKE '%_${slot}'`);
  if (agentId) {
    where.push("agent_id = ?");
    params.push(agentId);
  }
  const [scope, sp] = agentScope(u);
  const [tiches, draws, agents] = await Promise.all([
    all<Tich>(`SELECT agent_id, session_key, lines FROM tiches WHERE status = 'confirmed' AND ${where.join(" AND ")}${scope}`, [...params, ...sp]),
    all<{ session_key: string; animal: number }>("SELECT session_key, animal FROM draws WHERE session_key >= ? AND session_key <= ?", [`${from}_`, `${to}_Z`]),
    agentsById(u),
  ]);
  const r = buildReport(tiches, new Map(draws.map((d) => [d.session_key, d.animal])), animal);

  const byAgent = [...r.byAgent].map(([id, f]) => [`${agents.get(id)?.agent_code ?? id} · ${agents.get(id)?.name ?? ""}`, f] as [string, Figures]);
  const byAnimal = [...r.byAnimal].sort(([a], [b]) => a - b).map(([n, f]) => [animalLabel(n), f] as [string, Figures]);

  return (
    <>
      <Card>
        <Title icon="fa-chart-column">Báo cáo doanh thu / lợi nhuận</Title>
        <form className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
          <div>
            <label htmlFor="from" className={label}>
              Từ ngày
            </label>
            <input id="from" name="from" type="date" defaultValue={from} className={input} />
          </div>
          <div>
            <label htmlFor="to" className={label}>
              Đến ngày
            </label>
            <input id="to" name="to" type="date" defaultValue={to} className={input} />
          </div>
          <div>
            <label htmlFor="slot" className={label}>
              Buổi
            </label>
            <select id="slot" name="slot" defaultValue={slot} className={input}>
              <option value="">Cả hai</option>
              <option value="S">Sáng</option>
              <option value="C">Chiều</option>
            </select>
          </div>
          <div>
            <label htmlFor="agent" className={label}>
              Đại lý
            </label>
            <select id="agent" name="agent" defaultValue={agentId ?? ""} className={input}>
              <option value="">Tất cả</option>
              {[...agents.values()].map((a) => (
                <option key={a.id} value={a.id}>
                  {a.agent_code} · {a.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="animal" className={label}>
              Con
            </label>
            <select id="animal" name="animal" defaultValue={animal ?? ""} className={input}>
              <option value="">Tất cả</option>
              {ANIMALS.map((a) => (
                <option key={a.n} value={a.n}>
                  {animalLabel(a.n)}
                </option>
              ))}
            </select>
          </div>
          <button className={`${btn} self-end`}>Xem</button>
        </form>
        <p className="mt-2 text-xs text-slate-500">
          Doanh thu = tịch đã xác nhận. Lợi nhuận = doanh thu − (trả thưởng + HH đại lý + HH hội xuân). Hoa hồng xét điều kiện ≥ 21 con trên toàn bộ tịch của đợt, rồi mới lọc theo con.
        </p>
      </Card>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold text-blue-900">Tổng toàn bộ: {formatVnd(r.total.profit)} lợi nhuận</h2>
        </div>
        <FigureTable file={`bao-cao_${from}_${to}.xlsx`} sheet="Tổng" head="" rows={[["Toàn bộ đại lý", r.total]]} />
      </Card>

      <Card>
        <Title icon="fa-users">Theo từng đại lý</Title>
        {byAgent.length ? <FigureTable sheet="Theo đại lý" head="Đại lý" rows={byAgent} total={r.total} /> : <Empty>Không có dữ liệu</Empty>}
      </Card>

      <Card>
        <Title icon="fa-paw">Theo từng con {agentId ? `· ${agents.get(agentId)?.agent_code}` : "· toàn bộ đại lý"}</Title>
        {byAnimal.length ? <FigureTable sheet="Theo con" head="Con" rows={byAnimal} total={r.total} /> : <Empty>Không có dữ liệu</Empty>}
      </Card>
    </>
  );
}
