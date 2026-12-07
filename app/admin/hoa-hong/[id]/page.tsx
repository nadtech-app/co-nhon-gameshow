import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, Empty, Title } from "@/components/ui";
import { animalLabel } from "@/lib/animals";
import { requireUser } from "@/lib/auth";
import { agentsById, getSettings, seasonCommissionDetail } from "@/lib/data";
import { linesTotal } from "@/lib/settlement";
import { formatDate, sessionLabel } from "@/lib/time";
import { ExportButton } from "../../bao-cao/export-button";

// data-t/data-v để SheetJS ghi ô số thật, không phải chuỗi "10.000".
const Num = ({ v, bold }: { v: number; bold?: boolean }) => (
  <td data-t="n" data-v={v} className={`text-right ${bold ? "font-bold" : ""}`}>
    {v.toLocaleString("vi-VN")}
  </td>
);

export default async function HoaHongAgentPage({ params }: PageProps<"/admin/hoa-hong/[id]">) {
  await requireUser("admin");
  const s = await getSettings();
  if (!s.season_start || !s.season_end) notFound();
  const id = Number((await params).id);
  const [detail, agents] = await Promise.all([seasonCommissionDetail(s.season_start, s.season_end), agentsById()]);
  const a = agents.get(id);
  if (!a) notFound();
  // "_S" trước "_C" trong cùng ngày
  const sessions = (detail.get(id) ?? []).sort((x, y) => x.sessionKey.replace("_S", "_A").localeCompare(y.sessionKey.replace("_S", "_A")));
  const days = Map.groupBy(sessions, (x) => x.sessionKey.slice(0, 10));
  const sum = (list: typeof sessions, k: "bought" | "commission") => list.reduce((t, x) => t + linesTotal(x[k]), 0);

  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Title icon="fa-percent">
          Hoa hồng {a.agent_code} · {a.name}
        </Title>
        <span className="flex gap-2">
          <Link href="/admin/hoa-hong" className="text-sm underline">
            ← Danh sách
          </Link>
          <ExportButton filename={`hoa-hong_${a.agent_code}_${s.season_start}_${s.season_end}.xlsx`} />
        </span>
      </div>
      {sessions.length ? (
        <div className="overflow-x-auto">
          <table data-sheet={a.agent_code ?? "Hoa hồng"} className="w-full min-w-[520px] text-sm">
            <thead>
              <tr>
                <th colSpan={5} className="py-1 text-left">
                  Hoa hồng đại lý {a.agent_code} · {a.name} · mùa {formatDate(s.season_start)} → {formatDate(s.season_end)}
                </th>
              </tr>
              <tr className="border-b border-slate-200 text-left text-slate-500">
                <th className="py-1">Phiên</th>
                <th>Con</th>
                <th className="text-right">Tiền mua</th>
                <th className="text-right">% HH</th>
                <th className="text-right">Tiền hoa hồng</th>
              </tr>
            </thead>
            <tbody>
              {[...days].map(([date, list]) => (
                <DayRows key={date} date={date} list={list} sum={sum} />
              ))}
              <tr className="border-t-2 border-slate-400 font-bold text-blue-900">
                <td className="py-2" colSpan={2}>
                  TỔNG CẢ MÙA
                </td>
                <Num v={sum(sessions, "bought")} />
                <td />
                <Num v={sum(sessions, "commission")} />
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>Đại lý chưa có tịch đã xác nhận trong mùa</Empty>
      )}
    </Card>
  );
}

type Session = { sessionKey: string; bought: Record<number, number>; commission: Record<number, number> };

function DayRows({ date, list, sum }: { date: string; list: Session[]; sum: (l: Session[], k: "bought" | "commission") => number }) {
  return (
    <>
      <tr className="bg-slate-100 font-bold">
        <td className="py-1" colSpan={5}>
          Ngày {formatDate(date)}
        </td>
      </tr>
      {list.map((x) => (
        <SessionRows key={x.sessionKey} x={x} />
      ))}
      <tr className="border-b border-slate-300 font-bold">
        <td className="py-1" colSpan={2}>
          Tổng ngày {formatDate(date)}
        </td>
        <Num v={sum(list, "bought")} />
        <td />
        <Num v={sum(list, "commission")} />
      </tr>
    </>
  );
}

function SessionRows({ x }: { x: Session }) {
  const label = sessionLabel(x.sessionKey).split(" ")[0];
  return (
    <>
      {Object.entries(x.bought)
        .map(([k, v]) => [Number(k), v] as const)
        .filter(([, v]) => v > 0)
        .sort(([p], [q]) => p - q)
        .map(([n, v]) => {
          const c = x.commission[n] ?? 0;
          return (
            <tr key={n} className="border-b border-slate-100">
              <td className="py-1 text-slate-500">{label}</td>
              <td>{animalLabel(n)}</td>
              <Num v={v} />
              <td className="text-right">{c ? "10%" : "0%"}</td>
              <Num v={c} />
            </tr>
          );
        })}
      <tr className="border-b border-slate-200 font-semibold">
        <td className="py-1" colSpan={2}>
          Tổng phiên {label}
          {Object.keys(x.commission).length === 0 && " (dưới 21 con, không HH)"}
        </td>
        <Num v={linesTotal(x.bought)} />
        <td />
        <Num v={linesTotal(x.commission)} />
      </tr>
    </>
  );
}
