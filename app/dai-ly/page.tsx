import Link from "next/link";
import { ExportTable } from "@/components/export-table";
import { Badge, btn, Card, Empty, formatVnd, statusText, Title } from "@/components/ui";
import { animalLabel } from "@/lib/animals";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { all } from "@/lib/db";
import { addDays, isCauThaiVisible, prevSessionKey, sessionKey, sessionLabel, vnToday } from "@/lib/time";

export default async function AgentHome() {
  const u = await requireUser("agent");
  const today = vnToday();
  const upcoming = [sessionKey(today, "S"), sessionKey(today, "C"), sessionKey(addDays(today, 1), "S")];

  const draws = await all<{ session_key: string; animal: number }>("SELECT session_key, animal FROM draws ORDER BY session_key DESC LIMIT 10");
  const drawn = new Set(draws.map((d) => d.session_key));
  // Lấy kết quả của đợt liền trước từng đợt sắp tới (có thể cũ hơn 10 đợt gần nhất)
  for (const d of await all<{ session_key: string }>(
    `SELECT session_key FROM draws WHERE session_key IN (${upcoming.map(() => "?").join(",")})`,
    upcoming.map(prevSessionKey),
  ))
    drawn.add(d.session_key);

  const { season_start: seasonStart } = await getSettings();
  const visible = upcoming.filter((k) => isCauThaiVisible(k, drawn, seasonStart));
  const cauThai = visible.length
    ? await all<{ session_key: string; id: number; content: string }>(
        `SELECT a.session_key, c.id, c.content FROM cau_thai_assign a JOIN cau_thai c ON c.id = a.cau_id WHERE a.session_key IN (${visible.map(() => "?").join(",")})`,
        visible,
      )
    : [];

  const tiches = await all<{ id: number; session_key: string; total: number; status: string; txn_id: string }>(
    "SELECT id, session_key, total, status, txn_id FROM tiches WHERE agent_id = ? AND session_key IN (?, ?) ORDER BY id DESC",
    [u.id, sessionKey(today, "S"), sessionKey(today, "C")],
  );

  return (
    <>
      <ExportTable sheet="Câu thai" head={["Đợt", "Câu số", "Nội dung"]} rows={cauThai.map((c) => [sessionLabel(c.session_key), c.id, c.content])} />
      <ExportTable
        sheet="Tịch hôm nay"
        head={["Đợt", "Mã chuyển khoản", "Tiền", "Trạng thái"]}
        rows={tiches.map((t) => [sessionLabel(t.session_key), t.txn_id, t.total, statusText(t.status)])}
      />
      <ExportTable sheet="Kết quả gần đây" head={["Đợt", "Con trúng"]} rows={draws.map((d) => [sessionLabel(d.session_key), animalLabel(d.animal)])} />
      <Card>
        <Title icon="fa-scroll">Câu thai</Title>
        {cauThai.length ? (
          cauThai.map((c) => (
            <div key={c.session_key} className="mb-3 last:mb-0">
              <p className="text-xs font-semibold text-slate-500">
                {sessionLabel(c.session_key)} · Câu {c.id}
              </p>
              <p className="whitespace-pre-line font-medium text-slate-800">{c.content || "(admin chưa nhập nội dung)"}</p>
            </div>
          ))
        ) : (
          <Empty>Đợt tới chưa có câu thai, bạn quay lại sau nhé</Empty>
        )}
      </Card>

      <Card>
        <Title icon="fa-file-invoice-dollar">Tịch hôm nay</Title>
        {tiches.length ? (
          <ul className="divide-y divide-slate-100">
            {tiches.map((t) => (
              <li key={t.id}>
                <Link href={`/dai-ly/tich/${t.id}`} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <span className="min-w-0">
                    {sessionLabel(t.session_key)} · <span className="font-mono">{t.txn_id}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    {formatVnd(t.total)} <Badge status={t.status} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Hôm nay bạn chưa nộp tịch nào</Empty>
        )}
        <Link href="/dai-ly/nop-tich" className={`${btn} mt-3 w-full`}>
          <i className="fa-solid fa-plus" aria-hidden="true" /> Nộp tịch
        </Link>
      </Card>

      <Card>
        <Title icon="fa-trophy">Kết quả gần đây</Title>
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
