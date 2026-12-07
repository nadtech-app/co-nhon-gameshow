import { announceDraw, assignCauThai, drawLotoAction, setLotoPrize } from "@/app/admin/actions";
import { AnimalPicker } from "@/components/animal-picker";
import { ConfirmButton } from "@/components/confirm-button";
import { btn, btnSm, Empty, input } from "@/components/ui";
import type { User } from "@/lib/data";
import { LOTO_PICK } from "@/lib/loto";
import { formatDate, sessionLabel } from "@/lib/time";

/** Chọn con + công bố 1 đợt. Luôn hiện, khoá khi chưa đóng đợt hoặc đã công bố. Dùng ở tổng quan + Kết quả. */
export function AnnounceForm({ sessionKey, back, drawn, closed }: { sessionKey: string; back: string; drawn?: number; closed: boolean }) {
  return (
    <form action={announceDraw}>
      <input type="hidden" name="session_key" value={sessionKey} />
      <input type="hidden" name="back" value={back} />
      {!drawn && !closed && <p className="mb-2 text-sm text-amber-700">Đợt chưa đóng — công bố sau khi hết giờ bán.</p>}
      <fieldset disabled={!!drawn || !closed} className="space-y-3 disabled:opacity-60">
        <AnimalPicker name="animal" defaultValue={drawn} />
        <ConfirmButton message={`Công bố kết quả ${sessionLabel(sessionKey)}? Không sửa được sau khi công bố.`} className={`${btn} w-full`}>
          <i className="fa-solid fa-bullhorn" aria-hidden="true" /> {drawn ? "Đã công bố" : "Công bố con trúng"}
        </ConfirmButton>
      </fieldset>
    </form>
  );
}

/** Nút xổ loto 1 ngày. Luôn hiện, khoá khi đợt chiều chưa đóng / chưa có mã / đã xổ. */
export function LotoDrawForm({ date, back, drawn, closed, hasCodes }: { date: string; back: string; drawn: boolean; closed: boolean; hasCodes: boolean }) {
  return (
    <form action={drawLotoAction}>
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="back" value={back} />
      {!drawn && (!closed || !hasCodes) && (
        <p className="mb-2 text-sm text-amber-700">{!closed ? "Đợt chiều chưa đóng — xổ sau khi hết giờ bán." : "Chưa có mã loto để xổ."}</p>
      )}
      <fieldset disabled={drawn || !closed || !hasCodes}>
        <ConfirmButton
          message={`Xổ loto ngày ${formatDate(date)}? Mã vượt quota sẽ bị huỷ, chọn ngẫu nhiên ${LOTO_PICK} mã dự thưởng (ít hơn ${LOTO_PICK} thì lấy tất cả). Chỉ xổ 1 lần.`}
          className={`${btn} w-full`}
        >
          <i className="fa-solid fa-shuffle" aria-hidden="true" /> {drawn ? "Đã xổ" : `Xổ loto: chọn ngẫu nhiên ${LOTO_PICK} mã (ít hơn thì lấy tất cả)`}
        </ConfirmButton>
      </fieldset>
    </form>
  );
}

export type LotoWin = { id: number; agent_id: number; numbers: string; player_name: string; player_phone: string; prize: string | null };

/** Danh sách mã trúng + ô gán giải ngay tại chỗ. */
export function LotoWinners({ winners, agents, back, drawn }: { winners: LotoWin[]; agents: Map<number, User>; back: string; drawn: boolean }) {
  if (!winners.length) return <Empty>{drawn ? "Không có mã hợp lệ để xổ" : "Chưa xổ — xổ xong mới gán giải cho mã trúng"}</Empty>;
  return (
    <ul className="space-y-2">
      {winners.map((w) => (
        <li key={w.id} className="rounded-xl bg-white p-2 ring-1 ring-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-base font-bold">{w.numbers}</span>
            <span className="text-sm">
              {agents.get(w.agent_id)?.agent_code} · {w.player_name} · {w.player_phone}
            </span>
          </div>
          <form action={setLotoPrize} className="mt-1 flex gap-1">
            <input type="hidden" name="id" value={w.id} />
            <input type="hidden" name="back" value={back} />
            <input name="prize" defaultValue={w.prize ?? ""} placeholder="vd Giải nhất" className={`${input} py-2 text-sm`} aria-label={`Giải cho mã ${w.numbers}`} />
            <button className={`${btnSm} bg-blue-900 text-white`} aria-label="Lưu giải">
              <i className="fa-solid fa-check" aria-hidden="true" />
            </button>
          </form>
        </li>
      ))}
    </ul>
  );
}

/** Chọn câu thai cho 1 đợt (gán trước được). */
export function CauThaiForm({ sessionKey, back, value, cau }: { sessionKey: string; back: string; value?: number; cau: { id: number; content: string }[] }) {
  return (
    <form action={assignCauThai} className="flex items-center gap-2">
      <input type="hidden" name="session_key" value={sessionKey} />
      <input type="hidden" name="back" value={back} />
      <select name="cau_id" defaultValue={value ?? ""} className={`${input} py-2 text-sm`} aria-label={`Câu thai ${sessionLabel(sessionKey)}`}>
        <option value="">— Chưa chọn —</option>
        {cau.map((c) => (
          <option key={c.id} value={c.id}>
            Câu {c.id}: {c.content ? c.content.slice(0, 50) : "(trống)"}
          </option>
        ))}
      </select>
      <button className={`${btnSm} shrink-0 bg-blue-900 text-white`} aria-label="Lưu câu thai">
        <i className="fa-solid fa-check" aria-hidden="true" />
      </button>
    </form>
  );
}
