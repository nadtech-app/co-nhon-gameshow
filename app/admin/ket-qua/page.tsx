import { ExportTable } from "@/components/export-table";
import { AnnounceForm, CauThaiForm } from "@/components/draw-forms";
import { btnSm, Card, Flash, input, param, Title } from "@/components/ui";
import { animalLabel } from "@/lib/animals";
import { requireUser } from "@/lib/auth";
import { getOverrides, getSettings } from "@/lib/data";
import { all } from "@/lib/db";
import { addDays, isSessionClosed, sessionKey, sessionLabel, vnToday } from "@/lib/time";

export default async function KetQuaPage({ searchParams }: PageProps<"/admin/ket-qua">) {
  const date = (await param(searchParams, "date")) || vnToday();
  const self = `/admin/ket-qua?date=${date}`;
  const keys = [sessionKey(date, "S"), sessionKey(date, "C")];
  const assignKeys = [...keys, sessionKey(addDays(date, 1), "S"), sessionKey(addDays(date, 1), "C")];
  const now = new Date();

  const [, overrides, settings, draws, assigns, cau] = await Promise.all([
    requireUser("admin"),
    getOverrides([date]),
    getSettings(),
    all<{ session_key: string; animal: number; announced_at: string }>("SELECT * FROM draws WHERE session_key IN (?, ?)", keys),
    all<{ session_key: string; cau_id: number }>(`SELECT * FROM cau_thai_assign WHERE session_key IN (?, ?, ?, ?)`, assignKeys),
    all<{ id: number; content: string }>("SELECT id, content FROM cau_thai ORDER BY id"),
  ]);
  const adminClosed = settings.sessions_closed;

  return (
    <>
      <Flash ok={await param(searchParams, "ok")} err={await param(searchParams, "err")} />
      <form className="flex gap-2">
        <input type="date" name="date" defaultValue={date} className={`${input} py-2`} aria-label="Ngày" />
        <button className={`${btnSm} bg-blue-900 text-white`}>Xem</button>
      </form>

      <ExportTable
        sheet={`Kết quả ${date}`}
        head={["Đợt", "Con trúng", "Công bố lúc (UTC)"]}
        rows={keys.map((key) => {
          const d = draws.find((x) => x.session_key === key);
          return [sessionLabel(key), d ? animalLabel(d.animal) : "Chưa công bố", d?.announced_at];
        })}
      />
      <ExportTable
        sheet="Câu thai theo đợt"
        head={["Đợt", "Câu số", "Nội dung"]}
        rows={assignKeys.map((key) => {
          const id = assigns.find((x) => x.session_key === key)?.cau_id;
          return [sessionLabel(key), id, cau.find((c) => c.id === id)?.content];
        })}
      />
      {keys.map((key) => {
        const draw = draws.find((d) => d.session_key === key);
        const closed = isSessionClosed(key, now, overrides, adminClosed);
        return (
          <Card key={key}>
            <Title icon="fa-trophy">Kết quả {sessionLabel(key)}</Title>
            {draw && (
              <p className="mb-3 rounded-xl bg-green-50 p-3 text-lg font-bold text-green-800">
                {animalLabel(draw.animal)}
                <span className="block text-xs font-normal">Công bố lúc {draw.announced_at} UTC</span>
              </p>
            )}
            <AnnounceForm sessionKey={key} back={self} drawn={draw?.animal} closed={closed} />
          </Card>
        );
      })}

      <Card>
        <Title icon="fa-scroll">Câu thai theo đợt</Title>
        <p className="mb-3 text-xs text-slate-500">Gán trước được. Đại lý chỉ thấy câu thai của 1 đợt sau khi đợt liền trước đã công bố kết quả.</p>
        <div className="space-y-2">
          {assignKeys.map((key) => {
            const a = assigns.find((x) => x.session_key === key);
            return (
              <div key={key} className="flex items-center gap-2">
                <span className="w-32 shrink-0 text-sm font-medium">{sessionLabel(key)}</span>
                <div className="min-w-0 flex-1">
                  <CauThaiForm sessionKey={key} back={self} value={a?.cau_id} cau={cau} />
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </>
  );
}
