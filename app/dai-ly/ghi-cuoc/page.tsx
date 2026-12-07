import { AnimalPicker } from "@/components/animal-picker";
import { ConfirmButton } from "@/components/confirm-button";
import { Badge, btn, btnSm, Card, Empty, Flash, formatVnd, input, label, param, Title } from "@/components/ui";
import { animalLabel } from "@/lib/animals";
import { requireUser } from "@/lib/auth";
import { agentSession, confirmedTotalOnDate, isLotoDrawn } from "@/lib/data";
import { all } from "@/lib/db";
import { LOTO_BLOCK, lotoQuota } from "@/lib/loto";
import { sessionKey, sessionLabel, vnToday } from "@/lib/time";
import { addBetLog, deleteBetLog, updateLotoCode } from "../actions";

type Log = { id: number; session_key: string; player_name: string; player_phone: string; animal: number; amount: number; deleted: number };
type Code = { id: number; bet_log_id: number; numbers: string; player_name: string; player_phone: string; status: string; drawn: number; prize: string | null };

export default async function GhiCuocPage({ searchParams }: PageProps<"/dai-ly/ghi-cuoc">) {
  const u = await requireUser("agent");
  const now = new Date();
  const today = vnToday(now);
  const { open, blocked, reason } = await agentSession(u, now);
  const q = (await param(searchParams, "q"))?.replace(/\D/g, "");

  const logs = q
    ? await all<Log>("SELECT * FROM bet_logs WHERE agent_id = ? AND player_phone LIKE ? ORDER BY id DESC LIMIT 200", [u.id, `%${q}%`])
    : await all<Log>("SELECT * FROM bet_logs WHERE agent_id = ? AND session_key IN (?, ?) ORDER BY id DESC", [
        u.id,
        sessionKey(today, "S"),
        sessionKey(today, "C"),
      ]);
  const codes = await all<Code>("SELECT * FROM loto_codes WHERE agent_id = ? AND date = ? ORDER BY id", [u.id, today]);
  const drawn = await isLotoDrawn(today);
  const activeCodes = codes.filter((c) => c.status === "active").length;
  const quota = lotoQuota(await confirmedTotalOnDate(u.id, today));

  return (
    <>
      <Flash ok={await param(searchParams, "ok")} err={await param(searchParams, "err")} />

      <Card>
        <Title icon="fa-pen-to-square">Ghi cược cho người chơi</Title>
        <p className="mb-3 text-xs text-slate-500">
          Sổ ghi cược chỉ để tra lại, không tính vào tịch. Mỗi {formatVnd(LOTO_BLOCK)} trong 1 lần ghi được 1 mã loto.
        </p>
        {open ? (
          <form action={addBetLog} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="player_name" className={label}>
                  Họ tên
                </label>
                <input id="player_name" name="player_name" placeholder="Tuỳ chọn" className={input} />
              </div>
              <div>
                <label htmlFor="player_phone" className={label}>
                  SĐT
                </label>
                <input id="player_phone" name="player_phone" placeholder="Tuỳ chọn" className={input} />
              </div>
            </div>
            <AnimalPicker name="animal" required={false} />
            <div>
              <label htmlFor="amount_k" className={label}>
                Số tiền (nghìn đồng)
              </label>
              <input id="amount_k" name="amount_k" type="number" inputMode="decimal" step="any" className={input} placeholder="vd 100 = 100.000đ" />
            </div>
            <button className={`${btn} w-full`}>
              <i className="fa-solid fa-floppy-disk" aria-hidden="true" /> Lưu
            </button>
          </form>
        ) : (
          <Empty>
            <i className="fa-solid fa-lock mr-1" aria-hidden="true" /> {reason}
          </Empty>
        )}
      </Card>

      <Card>
        <Title icon="fa-ticket">Mã loto hôm nay</Title>
        <p className="mb-2 text-xs text-slate-500">
          {activeCodes} mã · tịch đã xác nhận đủ cho {quota} mã. Mã vượt số này (tạo sau cùng) sẽ bị huỷ khi xổ.
          {drawn ? " Đã xổ hôm nay — không sửa được nữa." : " Sửa người nhận được cả ngày."}
        </p>
        {codes.length ? (
          <ul className="space-y-2">
            {codes.map((c) => (
              <li key={c.id} className="rounded-xl bg-slate-50 p-2 ring-1 ring-slate-200">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-base font-bold tracking-wide">{c.numbers}</span>
                  <span className="flex gap-1">
                    {c.prize && <span className="rounded-full bg-yellow-200 px-2 text-xs font-bold">{c.prize}</span>}
                    <Badge status={c.status} />
                  </span>
                </div>
                {c.status === "active" && !drawn && !blocked ? (
                  <form action={updateLotoCode} className="mt-2 flex gap-1">
                    <input type="hidden" name="id" value={c.id} />
                    <input name="player_name" defaultValue={c.player_name} aria-label="Họ tên" placeholder="Họ tên" className={`${input} py-2 text-sm`} />
                    <input name="player_phone" defaultValue={c.player_phone} aria-label="SĐT" placeholder="SĐT" className={`${input} py-2 text-sm`} />
                    <button className={`${btnSm} bg-blue-900 text-white`} aria-label="Lưu người nhận">
                      <i className="fa-solid fa-check" aria-hidden="true" />
                    </button>
                  </form>
                ) : (
                  <p className="text-xs text-slate-600">
                    {[c.player_name, c.player_phone].filter(Boolean).join(" · ") || "Chưa có người nhận"}
                  </p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Chưa có mã loto</Empty>
        )}
      </Card>

      <Card>
        <Title icon="fa-book">Sổ ghi cược</Title>
        <form className="mb-3 flex gap-2">
          <input name="q" defaultValue={q} type="tel" inputMode="numeric" placeholder="Tìm theo SĐT (mọi ngày)" className={`${input} py-2`} aria-label="Tìm theo SĐT" />
          <button className={`${btnSm} bg-slate-200`} aria-label="Tìm">
            <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
          </button>
        </form>
        {logs.length ? (
          <ul className="divide-y divide-slate-100 text-sm">
            {logs.map((l) => (
              <li key={l.id} className={`flex items-center justify-between gap-2 py-2 ${l.deleted ? "opacity-50 line-through" : ""}`}>
                <div>
                  <p className="font-medium">
                    {[l.player_name, l.player_phone].filter(Boolean).join(" · ") || "(không tên)"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {sessionLabel(l.session_key)} · {animalLabel(l.animal)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{formatVnd(l.amount)}</span>
                  {!l.deleted && open?.key === l.session_key && (
                    <form action={deleteBetLog}>
                      <input type="hidden" name="id" value={l.id} />
                      <ConfirmButton message="Xoá dòng này? Mã loto của dòng sẽ bị huỷ." className={`${btnSm} text-red-700`}>
                        <i className="fa-solid fa-trash" aria-hidden="true" />
                        <span className="sr-only">Xoá</span>
                      </ConfirmButton>
                    </form>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Chưa có dòng ghi cược</Empty>
        )}
      </Card>
    </>
  );
}
