import Link from "next/link";
import { ExportTable } from "@/components/export-table";
import { ConfirmButton } from "@/components/confirm-button";
import { Badge, btnSm, Card, Empty, Flash, formatVnd, input, param, statusText, TetBanner, Title } from "@/components/ui";
import { ANIMALS, linesLabel } from "@/lib/animals";
import { requireUser } from "@/lib/auth";
import { agentSession, confirmedTotalOnDate, isLotoDrawn } from "@/lib/data";
import { all, first } from "@/lib/db";
import { LOTO_BLOCK, lotoQuota } from "@/lib/loto";
import { BetForm } from "./bet-form";
import { sessionKey, sessionLabel, vnToday } from "@/lib/time";
import { deleteBetLog, updateLotoCode } from "../actions";

type Log = { id: number; session_key: string; player_name: string; player_phone: string; lines: string; amount: number; deleted: number };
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
  const billId = Number(await param(searchParams, "bill"));
  const bill = billId ? await first<Log & { created_at: string }>("SELECT * FROM bet_logs WHERE id = ? AND agent_id = ?", [billId, u.id]) : undefined;
  // Lượt N = lần ghi thứ N trong ngày của đại lý (tính cả dòng đã xoá để số không nhảy)
  const billTurn = bill
    ? (await first<{ n: number }>("SELECT COUNT(*) AS n FROM bet_logs WHERE agent_id = ? AND session_key IN (?, ?) AND id <= ?", [
        u.id,
        sessionKey(bill.session_key.slice(0, 10), "S"),
        sessionKey(bill.session_key.slice(0, 10), "C"),
        bill.id,
      ]))?.n ?? 1
    : 0;
  const billCodes = bill ? await all<{ numbers: string }>("SELECT numbers FROM loto_codes WHERE bet_log_id = ? ORDER BY id", [bill.id]) : [];

  return (
    <>
      <Flash ok={await param(searchParams, "ok")} err={await param(searchParams, "err")} />
      {bill && <Receipt bill={bill} turn={billTurn} codes={billCodes.map((c) => c.numbers)} agentCode={u.agent_code ?? ""} agent={u.name} />}

      <ExportTable
        sheet="Sổ mua"
        head={["Đợt", "Người chơi", "SĐT", "Con", "Tiền", "Trạng thái"]}
        rows={logs.map((l) => [sessionLabel(l.session_key), l.player_name, l.player_phone, linesLabel(JSON.parse(l.lines)), l.amount, l.deleted ? "Đã xoá" : ""])}
      />
      <ExportTable
        sheet="Mã loto hôm nay"
        head={["Mã loto", "Người nhận", "SĐT", "Trạng thái", "Giải"]}
        rows={codes.map((c) => [c.numbers, c.player_name, c.player_phone, statusText(c.status), c.prize])}
      />
      <Card>
        <Title icon="fa-pen-to-square">Bán cho khách</Title>
        <p className="mb-3 text-xs text-slate-500">
          Ghi lại để bạn tra cứu, không tự tính vào tịch. Mỗi lần bán đủ {formatVnd(LOTO_BLOCK)} thì khách được 1 mã loto.
        </p>
        {open ? (
          <BetForm />
        ) : (
          <Empty>
            <i className="fa-solid fa-lock mr-1" aria-hidden="true" /> {reason}
          </Empty>
        )}
      </Card>

      <Card>
        <Title icon="fa-ticket">Mã loto hôm nay</Title>
        <p className="mb-2 text-xs text-slate-500">
          Có {activeCodes} mã. Tiền tịch đã nhận đủ cho {quota} mã; nếu nhiều hơn thì các mã tạo sau cùng sẽ bị huỷ lúc xổ.
          {drawn ? " Hôm nay đã xổ nên không sửa được nữa." : " Bạn sửa tên người nhận được tới lúc xổ."}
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
                    <input name="player_name" defaultValue={c.player_name} aria-label="Tên người nhận" placeholder="Tên" className={`${input} py-2 text-sm`} />
                    <input name="player_phone" defaultValue={c.player_phone} aria-label="Số điện thoại" placeholder="Số điện thoại" type="tel" inputMode="numeric" className={`${input} py-2 text-sm`} />
                    <button className={`${btnSm} bg-blue-900 text-white`} aria-label="Lưu người nhận">
                      <i className="fa-solid fa-check" aria-hidden="true" />
                    </button>
                  </form>
                ) : (
                  <p className="text-xs text-slate-600">
                    {[c.player_name, c.player_phone].filter(Boolean).join(" · ") || "Chưa ghi tên người nhận"}
                  </p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Hôm nay chưa có mã loto</Empty>
        )}
      </Card>

      <Card>
        <Title icon="fa-book">Các lần đã bán</Title>
        <form className="mb-3 flex gap-2">
          <input name="q" defaultValue={q} type="tel" inputMode="numeric" placeholder="Tìm theo số điện thoại khách" className={`${input} py-2`} aria-label="Tìm theo số điện thoại khách" />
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
                    {[l.player_name, l.player_phone].filter(Boolean).join(" · ") || "(không ghi tên)"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {sessionLabel(l.session_key)} · {linesLabel(JSON.parse(l.lines))}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{formatVnd(l.amount)}</span>
                  {!l.deleted && open?.key === l.session_key && (
                    <form action={deleteBetLog}>
                      <input type="hidden" name="id" value={l.id} />
                      <ConfirmButton message="Xoá lần bán này? Mã loto đi kèm cũng sẽ bị huỷ." className={`${btnSm} text-red-700`}>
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
          <Empty>Chưa bán lần nào</Empty>
        )}
      </Card>
    </>
  );
}

/** Hoá đơn sau khi lưu mua: để đại lý chụp màn hình gửi người chơi. */
function Receipt({ bill, turn, codes, agentCode, agent }: { bill: Log & { created_at: string }; turn: number; codes: string[]; agentCode: string; agent: string }) {
  const lines = Object.entries(JSON.parse(bill.lines) as Record<string, number>);
  const at = new Date(`${bill.created_at.replace(" ", "T")}Z`).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="bill-title" className="w-full max-w-sm rounded-2xl bg-white p-4 shadow-xl">
        <TetBanner />
        <div className="mt-3 text-center">
          <i className="fa-solid fa-circle-check text-3xl text-green-600" aria-hidden="true" />
          <p className="mt-1 flex justify-center gap-2">
            {agentCode && <span className="rounded-full bg-amber-400 px-3 py-0.5 text-sm font-bold text-blue-950">Đại lý {agentCode}</span>}
            <span className="rounded-full bg-blue-900 px-3 py-0.5 text-sm font-bold text-white">Lượt {turn}</span>
          </p>
          <h2 id="bill-title" className="mt-1 text-lg font-bold">
            Đã mua {lines.length} con · {formatVnd(bill.amount)}
          </h2>
          <p className="text-xs text-slate-500">
            {sessionLabel(bill.session_key)} · {at} · Đại lý {agent}
          </p>
          {(bill.player_name || bill.player_phone) && (
            <p className="mt-1 text-sm font-medium">{[bill.player_name, bill.player_phone].filter(Boolean).join(" · ")}</p>
          )}
        </div>
        <ul className="mt-3 divide-y divide-dashed divide-slate-300 border-y border-dashed border-slate-300 text-sm">
          {lines.map(([n, a]) => (
            <li key={n} className="flex justify-between gap-2 py-1">
              <span>
                <b>{n.padStart(2, "0")}</b> {ANIMALS[Number(n) - 1]?.name} <span className="text-slate-500">({ANIMALS[Number(n) - 1]?.animal})</span>
              </span>
              <span className="font-semibold">{formatVnd(a)}</span>
            </li>
          ))}
          <li className="flex justify-between py-1 font-bold">
            <span>Tổng</span>
            <span>{formatVnd(bill.amount)}</span>
          </li>
        </ul>
        <p className="mt-3 text-sm font-semibold">Mã dự thưởng ({codes.length})</p>
        {codes.length ? (
          <ol className="mt-1 space-y-1">
            {codes.map((c, i) => (
              <li key={c} className="flex justify-between rounded-lg bg-yellow-50 px-2 py-1 ring-1 ring-yellow-200">
                <span className="text-xs text-slate-500">Mã {i + 1}</span>
                <span className="font-mono font-bold tracking-wide">{c}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-xs text-slate-500">Chưa đủ {formatVnd(LOTO_BLOCK)} nên chưa có mã dự thưởng.</p>
        )}
        <Link href="/dai-ly/ghi-cuoc" className="mt-4 block rounded-xl bg-blue-900 py-3 text-center font-semibold text-white">
          Đóng
        </Link>
      </div>
    </div>
  );
}
