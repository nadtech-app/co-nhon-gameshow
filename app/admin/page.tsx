import Link from "next/link";
import { ConfirmButton } from "@/components/confirm-button";
import { AnnounceForm, CauThaiForm, type LotoWin, LotoDrawForm, LotoWinners } from "@/components/draw-forms";
import { btnSm, Card, Empty, Flash, formatVnd, param, Title } from "@/components/ui";
import { animalLabel } from "@/lib/animals";
import { requireUser } from "@/lib/auth";
import { agentsById, getOverrides, getSettings, isLotoDrawn } from "@/lib/data";
import { all } from "@/lib/db";
import { isSessionClosed, openSession, sessionsFor, vnToday } from "@/lib/time";
import { setSessionsClosed } from "./actions";

export default async function AdminHome({ searchParams }: PageProps<"/admin">) {
  await requireUser("admin");
  const now = new Date();
  const today = vnToday(now);
  const overrides = await getOverrides([today]);
  const sessions = sessionsFor(today, overrides);
  const open = openSession(now, overrides);
  const settings = await getSettings();

  const stats = await all<{ session_key: string; status: string; n: number; total: number }>(
    "SELECT session_key, status, COUNT(*) AS n, SUM(total) AS total FROM tiches WHERE session_key IN (?, ?) GROUP BY session_key, status",
    sessions.map((s) => s.key),
  );
  const draws = await all<{ session_key: string; animal: number }>("SELECT session_key, animal FROM draws WHERE session_key IN (?, ?)", sessions.map((s) => s.key));
  const lotoDrawn = await isLotoDrawn(today);
  const [lotoWins, lotoCount, agents, assigns, cau] = await Promise.all([
    all<LotoWin>("SELECT * FROM loto_codes WHERE date = ? AND drawn = 1 ORDER BY id", [today]),
    all<{ n: number }>("SELECT COUNT(*) AS n FROM loto_codes WHERE date = ?", [today]),
    agentsById(),
    all<{ session_key: string; cau_id: number }>("SELECT * FROM cau_thai_assign WHERE session_key IN (?, ?)", sessions.map((s) => s.key)),
    all<{ id: number; content: string }>("SELECT id, content FROM cau_thai ORDER BY id"),
  ]);
  const unmatched = await all<{ id: number; direction: string; amount: number; content: string; created_at: string }>(
    "SELECT id, direction, amount, content, created_at FROM bank_txns WHERE matched_kind IS NULL ORDER BY id DESC LIMIT 20",
  );
  const stat = (key: string, status: string) => stats.find((s) => s.session_key === key && s.status === status);

  const closed = settings.sessions_closed === "1";

  return (
    <>
      <Flash ok={await param(searchParams, "ok")} err={await param(searchParams, "err")} />
      <form
        action={setSessionsClosed}
        className={`flex items-center justify-between gap-2 rounded-xl p-3 text-sm ring-1 ${closed ? "bg-red-50 text-red-900 ring-red-200" : "bg-white ring-slate-200"}`}
      >
        <span>
          <i className={`fa-solid ${closed ? "fa-ban" : "fa-circle-check text-green-700"} mr-1`} aria-hidden="true" />
          {closed ? "Phiên đang bị đóng khẩn cấp — đại lý không ghi cược/nộp tịch được" : "Phiên hoạt động bình thường theo khung giờ"}
        </span>
        <input type="hidden" name="closed" value={closed ? "0" : "1"} />
        <ConfirmButton
          message={closed ? "Mở lại phiên cho đại lý?" : "Đóng phiên ngay? Mọi đại lý sẽ không ghi cược/nộp tịch được cho tới khi mở lại."}
          className={`${btnSm} shrink-0 ${closed ? "bg-green-700 text-white" : "bg-red-700 text-white"}`}
        >
          {closed ? "Mở lại phiên" : "Đóng phiên"}
        </ConfirmButton>
      </form>
      {(!settings.admin_bank_bin || !settings.season_start) && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <i className="fa-solid fa-triangle-exclamation mr-1" aria-hidden="true" />
          Chưa cấu hình {!settings.admin_bank_bin && "tài khoản nhận tiền"} {!settings.season_start && "ngày mùa gameshow"}.{" "}
          <Link href="/admin/cai-dat" className="underline">
            Vào cài đặt
          </Link>
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {sessions.map((s) => {
          const draw = draws.find((d) => d.session_key === s.key);
          const pending = stat(s.key, "pending");
          const confirmed = stat(s.key, "confirmed");
          return (
            <Card key={s.key}>
              <Title icon={s.slot === "S" ? "fa-sun" : "fa-cloud-sun"}>
                Đợt {s.slot === "S" ? "sáng" : "chiều"} {s.start}–{s.end}
              </Title>
              <p className="mb-2 text-sm">
                {open?.key === s.key ? (
                  <span className="font-semibold text-green-700">Đang mở</span>
                ) : isSessionClosed(s.key, now, overrides) ? (
                  <span className="text-slate-500">Đã đóng</span>
                ) : (
                  <span className="text-slate-500">Chưa mở</span>
                )}
              </p>
              <dl className="grid grid-cols-2 gap-y-1 text-sm">
                <dt className="text-slate-500">Tịch chờ duyệt</dt>
                <dd className="text-right">
                  {pending?.n ?? 0} · {formatVnd(pending?.total ?? 0)}
                </dd>
                <dt className="text-slate-500">Tịch đã xác nhận</dt>
                <dd className="text-right font-semibold">
                  {confirmed?.n ?? 0} · {formatVnd(confirmed?.total ?? 0)}
                </dd>
              </dl>
              <div className="mt-3">
                <p className="mb-1 text-sm font-semibold text-slate-700">Câu thai</p>
                <CauThaiForm sessionKey={s.key} back="/admin" value={assigns.find((a) => a.session_key === s.key)?.cau_id} cau={cau} />
              </div>
              <div className={`mt-3 rounded-xl p-3 ${draw ? "bg-green-50" : "bg-slate-50"}`}>
                <p className={`mb-2 ${draw ? "text-lg font-bold text-green-800" : "text-sm font-semibold text-slate-700"}`}>
                  {draw ? `Con trúng: ${animalLabel(draw.animal)}` : "Chọn con trúng"}
                </p>
                <AnnounceForm sessionKey={s.key} back="/admin" drawn={draw?.animal} closed={isSessionClosed(s.key, now, overrides)} />
              </div>
              {s.slot === "C" && (
                <div className={`mt-2 space-y-2 rounded-xl p-3 ${lotoDrawn ? "bg-amber-50" : "bg-slate-50"}`}>
                  <p className="text-sm font-semibold text-slate-700">Loto hôm nay</p>
                  <LotoDrawForm date={today} back="/admin" drawn={lotoDrawn} closed={isSessionClosed(s.key, now, overrides)} hasCodes={(lotoCount[0]?.n ?? 0) > 0} />
                  <LotoWinners winners={lotoWins} agents={agents} back="/admin" drawn={lotoDrawn} />
                </div>
              )}
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm">
                <Link href={`/admin/tich?date=${today}&slot=${s.slot}`} className="text-blue-800 underline">
                  Xem tịch
                </Link>
                <Link href={`/admin/ket-qua?date=${today}`} className="text-blue-800 underline">
                  Công bố
                </Link>
                <Link href={`/admin/loto?date=${today}`} className="text-blue-800 underline">
                  Loto
                </Link>
                <Link href={`/admin/chi-tra?date=${today}&slot=${s.slot}`} className="text-blue-800 underline">
                  Chi trả
                </Link>
              </div>
            </Card>
          );
        })}
      </div>

      <Card>
        <Title icon="fa-building-columns">Giao dịch ngân hàng chưa khớp</Title>
        <p className="mb-2 text-xs text-slate-500">Tiền về/đi nhưng không khớp mã + số tiền nào. Đối chiếu rồi xác nhận tay tịch hoặc khoản chi tương ứng.</p>
        {unmatched.length ? (
          <ul className="divide-y divide-slate-100 text-sm">
            {unmatched.map((t) => (
              <li key={t.id} className="flex justify-between gap-2 py-2">
                <span className="min-w-0">
                  <i className={`fa-solid ${t.direction === "in" ? "fa-arrow-down text-green-700" : "fa-arrow-up text-red-700"} mr-1`} aria-hidden="true" />
                  {t.content}
                  <span className="block text-xs text-slate-500">{t.created_at} UTC</span>
                </span>
                <b className="shrink-0">{formatVnd(t.amount)}</b>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Không có</Empty>
        )}
      </Card>
    </>
  );
}
