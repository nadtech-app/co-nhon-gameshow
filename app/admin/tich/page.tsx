import { AutoExportNewTich } from "@/components/auto-export-tich";
import { AutoRefresh } from "@/components/auto-refresh";
import { ConfirmButton } from "@/components/confirm-button";
import { ExportTable } from "@/components/export-table";
import { SessionPicker } from "@/components/session-picker";
import { Badge, btnSm, Card, Empty, Flash, formatVnd, param, statusText, Title } from "@/components/ui";
import { animalLabel } from "@/lib/animals";
import { requireUser, STAFF } from "@/lib/auth";
import { agentScope, agentsById, type Tich } from "@/lib/data";
import { all } from "@/lib/db";
import { parseLines } from "@/lib/settlement";
import { sessionKey, sessionLabel, tichFileName, vnToday, type Slot } from "@/lib/time";
import { confirmTich } from "../actions";

export default async function AdminTichPage({ searchParams }: PageProps<"/admin/tich">) {
  const date = (await param(searchParams, "date")) || vnToday();
  const slot = ((await param(searchParams, "slot")) || "S") as Slot;
  const status = (await param(searchParams, "status")) || "";
  const key = sessionKey(date, slot);
  const self = `/admin/tich?date=${date}&slot=${slot}&status=${status}`;

  const u = await requireUser(STAFF);
  const [scope, sp] = agentScope(u);
  const [allTiches, agents] = await Promise.all([
    all<Tich>(`SELECT * FROM tiches WHERE session_key = ?${scope} ORDER BY status DESC, id DESC`, [key, ...sp]),
    agentsById(u),
  ]);
  const newest = allTiches.reduce<Tich | undefined>((m, t) => (!m || t.id > m.id ? t : m), undefined);
  const sum = (s: string) => allTiches.filter((t) => t.status === s).reduce((a, t) => a + t.total, 0);
  // Bắt buộc: hiện mọi đại lý, chưa nộp thì ghi "Chưa nộp tịch" — chỉ lọc khi người dùng tự chọn.
  const submitted = new Set(allTiches.map((t) => t.agent_id));
  const missing = [...agents.values()].filter((a) => !submitted.has(a.id));
  const tiches = status === "none" ? [] : status ? allTiches.filter((t) => t.status === status) : allTiches;
  const others = !status || status === "none" ? missing : [];

  return (
    <Card>
      <Title icon="fa-file-invoice-dollar">Tịch {sessionLabel(key)}</Title>
      <Flash ok={await param(searchParams, "ok")} err={await param(searchParams, "err")} />
      <SessionPicker date={date} slot={slot} />
      {date === vnToday() && <AutoRefresh />}
      <AutoExportNewTich userId={u.id} maxId={newest?.id ?? 0} fileName={newest ? tichFileName(date, slot, agents.get(newest.agent_id)?.agent_code, newest.id) : ""} />
      <div className="mb-3 flex flex-wrap gap-2 text-sm">
        {[
          ["", "Tất cả"],
          ["pending", "Chờ nhận tiền"],
          ["confirmed", "Đã xác nhận"],
          ["none", `Chưa nộp tịch (${missing.length})`],
        ].map(([v, t]) => (
          <a key={v} href={`/admin/tich?date=${date}&slot=${slot}&status=${v}`} className={`rounded-full px-3 py-1 ${status === v ? "bg-blue-900 text-white" : "bg-slate-100"}`}>
            {t}
          </a>
        ))}
        <span className="ml-auto text-slate-600">
          Đã xác nhận <b>{formatVnd(sum("confirmed"))}</b> · chờ {formatVnd(sum("pending"))}
        </span>
      </div>
      <ExportTable
        sheet={`Tịch ${sessionLabel(key)}`}
        head={["Mã ĐL", "Đại lý", "Mã GD", "Trạng thái", "Số con", "Tổng tiền", "Chi tiết", "Nộp lúc (UTC)", "Xác nhận bởi"]}
        rows={tiches.map((t) => {
          const a = agents.get(t.agent_id);
          const lines = Object.entries(parseLines(t.lines));
          return [a?.agent_code, a?.name, t.txn_id, statusText(t.status), lines.length, t.total, lines.map(([n, v]) => `${animalLabel(Number(n))}: ${v}`).join("; "), t.created_at, t.confirmed_by];
        }).concat(others.map((a) => [a.agent_code, a.name, "", "Chưa nộp tịch", 0, 0, "", "", ""]))}
      />
      <ExportTable
        sheet="Tịch theo con"
        head={["Mã ĐL", "Đại lý", "Mã GD", "Trạng thái", "Con", "Tiền"]}
        rows={tiches.flatMap((t) => {
          const a = agents.get(t.agent_id);
          return Object.entries(parseLines(t.lines)).map(([n, v]) => [a?.agent_code, a?.name, t.txn_id, statusText(t.status), animalLabel(Number(n)), v]);
        })}
      />
      {tiches.length + others.length ? (
        <ul className="space-y-2">
          {tiches.map((t) => {
            const a = agents.get(t.agent_id);
            const lines = Object.entries(parseLines(t.lines));
            return (
              <li key={t.id} className="rounded-xl p-3 ring-1 ring-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">
                    {a?.agent_code} · {a?.name}
                  </span>
                  <Badge status={t.status} />
                </div>
                <p className="text-sm text-slate-600">
                  Mã <span className="font-mono font-bold">{t.txn_id}</span> · <b>{formatVnd(t.total)}</b> · {lines.length} con · nộp {t.created_at} UTC
                  {t.confirmed_by && ` · xác nhận bởi ${t.confirmed_by}`}
                </p>
                <details className="mt-1 text-sm">
                  <summary className="cursor-pointer text-blue-800">Chi tiết & ảnh tịch</summary>
                  <ul className="mt-2 grid grid-cols-2 gap-x-4 sm:grid-cols-3">
                    {lines.map(([n, v]) => (
                      <li key={n} className="flex justify-between border-b border-slate-100 py-0.5">
                        <span>{animalLabel(Number(n))}</span>
                        <span>{formatVnd(v)}</span>
                      </li>
                    ))}
                  </ul>
                  <a href={`/api/files/${t.photo_key}`} target="_blank">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/files/${t.photo_key}`} alt="Ảnh tịch" loading="lazy" className="mt-2 max-h-96 rounded-lg" />
                  </a>
                </details>
                {t.status === "pending" && (
                  <form action={confirmTich} className="mt-2">
                    <input type="hidden" name="id" value={t.id} />
                    <input type="hidden" name="back" value={self} />
                    <ConfirmButton message={`Xác nhận tay tịch ${t.txn_id} — ${formatVnd(t.total)}? Chỉ làm khi đã thấy tiền về.`} className={`${btnSm} bg-green-700 text-white`}>
                      <i className="fa-solid fa-check" aria-hidden="true" /> Xác nhận tịch
                    </ConfirmButton>
                  </form>
                )}
              </li>
            );
          })}
          {others.map((a) => (
            <li key={`a${a.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl p-3 ring-1 ring-slate-200">
              <span className="font-semibold">
                {a.agent_code} · {a.name}
              </span>
              <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">Chưa nộp tịch</span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>Không có tịch</Empty>
      )}
    </Card>
  );
}
