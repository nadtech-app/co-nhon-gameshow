import { AnimalPicker } from "@/components/animal-picker";
import { ConfirmButton } from "@/components/confirm-button";
import { btn, btnSm, Card, Flash, input, param, Title } from "@/components/ui";
import { animalLabel } from "@/lib/animals";
import { requireUser } from "@/lib/auth";
import { getOverrides } from "@/lib/data";
import { all } from "@/lib/db";
import { addDays, isSessionClosed, sessionKey, sessionLabel, vnToday } from "@/lib/time";
import { announceDraw, assignCauThai } from "../actions";

export default async function KetQuaPage({ searchParams }: PageProps<"/admin/ket-qua">) {
  await requireUser("admin");
  const date = (await param(searchParams, "date")) || vnToday();
  const self = `/admin/ket-qua?date=${date}`;
  const keys = [sessionKey(date, "S"), sessionKey(date, "C")];
  const assignKeys = [...keys, sessionKey(addDays(date, 1), "S"), sessionKey(addDays(date, 1), "C")];
  const overrides = await getOverrides([date]);
  const now = new Date();

  const [draws, assigns, cau] = await Promise.all([
    all<{ session_key: string; animal: number; announced_at: string }>("SELECT * FROM draws WHERE session_key IN (?, ?)", keys),
    all<{ session_key: string; cau_id: number }>(`SELECT * FROM cau_thai_assign WHERE session_key IN (?, ?, ?, ?)`, assignKeys),
    all<{ id: number; content: string }>("SELECT id, content FROM cau_thai ORDER BY id"),
  ]);

  return (
    <>
      <Flash ok={await param(searchParams, "ok")} err={await param(searchParams, "err")} />
      <form className="flex gap-2">
        <input type="date" name="date" defaultValue={date} className={`${input} py-2`} aria-label="Ngày" />
        <button className={`${btnSm} bg-blue-900 text-white`}>Xem</button>
      </form>

      {keys.map((key) => {
        const draw = draws.find((d) => d.session_key === key);
        const closed = isSessionClosed(key, now, overrides);
        return (
          <Card key={key}>
            <Title icon="fa-trophy">Kết quả {sessionLabel(key)}</Title>
            {draw ? (
              <p className="rounded-xl bg-green-50 p-3 text-lg font-bold text-green-800">
                {animalLabel(draw.animal)}
                <span className="block text-xs font-normal">Công bố lúc {draw.announced_at} UTC</span>
              </p>
            ) : !closed ? (
              <p className="text-sm text-slate-500">Đợt chưa đóng — công bố sau khi hết giờ nhận cược.</p>
            ) : (
              <form action={announceDraw} className="space-y-3">
                <input type="hidden" name="session_key" value={key} />
                <input type="hidden" name="back" value={self} />
                <AnimalPicker name="animal" />
                <ConfirmButton message={`Công bố kết quả ${sessionLabel(key)}? Không sửa được sau khi công bố.`} className={`${btn} w-full`}>
                  <i className="fa-solid fa-bullhorn" aria-hidden="true" /> Công bố con trúng
                </ConfirmButton>
              </form>
            )}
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
              <form key={key} action={assignCauThai} className="flex items-center gap-2">
                <input type="hidden" name="session_key" value={key} />
                <input type="hidden" name="back" value={self} />
                <span className="w-32 shrink-0 text-sm font-medium">{sessionLabel(key)}</span>
                <select name="cau_id" defaultValue={a?.cau_id ?? ""} className={`${input} py-2 text-sm`} aria-label={`Câu thai ${sessionLabel(key)}`}>
                  <option value="">— Chưa chọn —</option>
                  {cau.map((c) => (
                    <option key={c.id} value={c.id}>
                      Câu {c.id}: {c.content ? c.content.slice(0, 50) : "(trống)"}
                    </option>
                  ))}
                </select>
                <button className={`${btnSm} bg-blue-900 text-white`} aria-label="Lưu câu thai">
                  <i className="fa-solid fa-check" aria-hidden="true" />
                </button>
              </form>
            );
          })}
        </div>
      </Card>
    </>
  );
}
