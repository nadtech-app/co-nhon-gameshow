import Link from "next/link";
import { ExportTable } from "@/components/export-table";
import { ConfirmButton } from "@/components/confirm-button";
import { PrintButton } from "@/components/print-button";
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
const PAGE = 20;
type Code = { id: number; bet_log_id: number; numbers: string; player_name: string; player_phone: string; status: string; drawn: number; prize: string | null };

export default async function GhiCuocPage({ searchParams }: PageProps<"/dai-ly/ghi-cuoc">) {
  const u = await requireUser("agent");
  const now = new Date();
  const today = vnToday(now);
  const { open, blocked, reason } = await agentSession(u, now);
  const q = (await param(searchParams, "q"))?.replace(/\D/g, "");
  const lq = (await param(searchParams, "lq"))?.trim() ?? "";
  const ls = (await param(searchParams, "ls")) ?? "";
  const pageOf = async (k: string) => Math.max(1, Math.floor(Number(await param(searchParams, k))) || 1);
  const [lp, sp] = [await pageOf("lp"), await pageOf("sp")];
  const sec = await param(searchParams, "sec");
  /** URL giữ bộ lọc + trang của cả 2 danh sách (bỏ ok/err/bill). */
  const link = (o: Record<string, string | number> = {}, hash = "") => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ q: q ?? "", lq, ls, lp, sp, ...o })) if (v !== "" && !((k === "lp" || k === "sp") && v === 1)) p.set(k, String(v));
    return `/dai-ly/ghi-cuoc${p.size ? `?${p}` : ""}${hash}`;
  };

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
  const lqLow = lq.toLowerCase();
  const shownCodes = codes.filter(
    (c) =>
      (!ls || (ls === "noname" ? c.status === "active" && !c.player_name && !c.player_phone : c.status === ls)) &&
      (!lqLow || `${c.numbers} ${c.player_name} ${c.player_phone}`.toLowerCase().includes(lqLow)),
  );
  const lpages = Math.max(1, Math.ceil(shownCodes.length / PAGE));
  const lpage = Math.min(lp, lpages);
  const spages = Math.max(1, Math.ceil(logs.length / PAGE));
  const spage = Math.min(sp, spages);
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
      {sec !== "loto" && <Flash ok={await param(searchParams, "ok")} err={await param(searchParams, "err")} />}
      {bill && <Receipt bill={bill} turn={billTurn} codes={billCodes.map((c) => c.numbers)} agentCode={u.agent_code ?? ""} agent={u.name} />}

      <div className={`space-y-4 ${bill ? "print:hidden" : ""}`}>
      <ExportTable
        sheet="Sổ mua"
        head={["Đợt", "Người chơi", "SĐT", "Con", "Tiền", "Trạng thái"]}
        rows={logs.map((l) => [sessionLabel(l.session_key), l.player_name, l.player_phone, linesLabel(JSON.parse(l.lines)), l.amount, l.deleted ? "Đã xoá" : ""])}
      />
      <ExportTable
        sheet="Mã loto hôm nay"
        head={["Mã loto", "Người nhận", "SĐT", "Trạng thái", "Giải"]}
        rows={shownCodes.map((c) => [c.numbers, c.player_name, c.player_phone, statusText(c.status), c.prize])}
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

      <Card className="scroll-mt-4">
        <span id="ma-loto" />
        <Title icon="fa-ticket">Mã loto hôm nay</Title>
        {sec === "loto" && <Flash ok={await param(searchParams, "ok")} err={await param(searchParams, "err")} />}
        <p className="mb-2 text-xs text-slate-500">
          Có {activeCodes} mã. Tiền tịch đã nhận đủ cho {quota} mã; nếu nhiều hơn thì các mã tạo sau cùng sẽ bị huỷ lúc xổ.
          {drawn ? " Hôm nay đã xổ nên không sửa được nữa." : " Bạn sửa tên người nhận được tới lúc xổ."}
        </p>
        <form action="/dai-ly/ghi-cuoc#ma-loto" className="mb-3 flex gap-2">
          {q && <input type="hidden" name="q" value={q} />}
          <input name="lq" defaultValue={lq} placeholder="Tìm mã, tên, số ĐT" className={`${input} py-2`} aria-label="Tìm mã loto theo số, tên hoặc số điện thoại" />
          <select name="ls" defaultValue={ls} className={`${input} w-auto py-2 text-sm`} aria-label="Lọc mã loto">
            <option value="">Tất cả</option>
            <option value="active">Hợp lệ</option>
            <option value="noname">Chưa ghi tên</option>
            <option value="cancelled">Đã huỷ</option>
          </select>
          <button className={`${btnSm} bg-slate-200`} aria-label="Lọc mã loto">
            <i className="fa-solid fa-filter" aria-hidden="true" />
          </button>
        </form>
        {(lq || ls) && (
          <p className="mb-2 text-xs text-slate-500">
            {shownCodes.length}/{codes.length} mã khớp ·{" "}
            <Link href={link({ lq: "", ls: "", lp: 1 }, "#ma-loto")} className="font-semibold text-blue-800 underline">
              Bỏ lọc
            </Link>
          </p>
        )}
        {shownCodes.length ? (
          <ul className="space-y-2">
            {shownCodes.slice((lpage - 1) * PAGE, lpage * PAGE).map((c) => (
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
                    <input type="hidden" name="qs" value={link({ lp: lpage }).slice("/dai-ly/ghi-cuoc".length)} />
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
          <Empty>{codes.length ? "Không có mã nào khớp" : "Hôm nay chưa có mã loto"}</Empty>
        )}
        <Pager page={lpage} pages={lpages} href={(n) => link({ lp: n }, "#ma-loto")} />
      </Card>

      <Card className="scroll-mt-4">
        <span id="so-mua" />
        <Title icon="fa-book">Các lần đã bán</Title>
        <form action="/dai-ly/ghi-cuoc#so-mua" className="mb-3 flex gap-2">
          {lq && <input type="hidden" name="lq" value={lq} />}
          {ls && <input type="hidden" name="ls" value={ls} />}
          <input name="q" defaultValue={q} type="tel" inputMode="numeric" placeholder="Tìm theo số điện thoại khách" className={`${input} py-2`} aria-label="Tìm theo số điện thoại khách" />
          <button className={`${btnSm} bg-slate-200`} aria-label="Tìm">
            <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
          </button>
        </form>
        {logs.length ? (
          <ul className="divide-y divide-slate-100 text-sm">
            {logs.slice((spage - 1) * PAGE, spage * PAGE).map((l) => (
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
        <Pager page={spage} pages={spages} href={(n) => link({ sp: n }, "#so-mua")} />
      </Card>
      </div>
    </>
  );
}

/** Hoá đơn sau khi lưu mua: để đại lý chụp màn hình gửi người chơi. */
function Receipt({ bill, turn, codes, agentCode, agent }: { bill: Log & { created_at: string }; turn: number; codes: string[]; agentCode: string; agent: string }) {
  const lines = Object.entries(JSON.parse(bill.lines) as Record<string, number>);
  const at = new Date(`${bill.created_at.replace(" ", "T")}Z`).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
  return (
    <div className="fixed inset-0 z-50 flex bg-black/60 p-4 print:static print:block print:bg-white print:p-0">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bill-title"
        className="m-auto flex max-h-full w-full max-w-sm flex-col rounded-2xl bg-white shadow-xl print:max-h-none print:max-w-none print:shadow-none"
      >
        {/* nội dung cuộn trong khung, nút In/Đóng luôn thấy được dù có hàng trăm mã */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 print:overflow-visible">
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
          <ol className="mt-1 grid grid-cols-2 gap-1">
            {codes.map((c, i) => (
              <li key={c} className="flex items-baseline justify-between gap-1 break-inside-avoid rounded-lg bg-yellow-50 px-2 py-1 ring-1 ring-yellow-200">
                <span className="text-[10px] text-slate-500">{i + 1}</span>
                <span className="font-mono text-sm font-bold">{c}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-xs text-slate-500">Chưa đủ {formatVnd(LOTO_BLOCK)} nên chưa có mã dự thưởng.</p>
        )}
        </div>
        <div className="flex gap-2 border-t border-slate-200 p-3 print:hidden">
          <PrintButton label="In" className="flex-1 bg-amber-400 text-blue-950" />
          <Link href="/dai-ly/ghi-cuoc" className="flex-1 rounded-xl bg-blue-900 py-3 text-center font-semibold text-white">
            Đóng
          </Link>
        </div>
      </div>
    </div>
  );
}

function Pager({ page, pages, href }: { page: number; pages: number; href: (n: number) => string }) {
  if (pages <= 1) return null;
  const cls = `${btnSm} bg-slate-100`;
  return (
    <nav aria-label="Phân trang" className="mt-3 flex items-center justify-between text-sm">
      {page > 1 ? (
        <Link href={href(page - 1)} className={cls}>
          <i className="fa-solid fa-chevron-left" aria-hidden="true" /> Trước
        </Link>
      ) : (
        <span />
      )}
      <span className="text-slate-600">
        Trang {page}/{pages}
      </span>
      {page < pages ? (
        <Link href={href(page + 1)} className={cls}>
          Sau <i className="fa-solid fa-chevron-right" aria-hidden="true" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
