import Link from "next/link";
import { ExportTable } from "@/components/export-table";
import { ConfirmButton } from "@/components/confirm-button";
import {
  AnnounceForm,
  CauThaiForm,
  type LotoWin,
  LotoDrawForm,
  LotoWinners,
} from "@/components/draw-forms";
import {
  btnSm,
  Card,
  Empty,
  Flash,
  formatVnd,
  param,
  TetBanner,
  Title,
} from "@/components/ui";
import { animalLabel } from "@/lib/animals";
import { requireUser } from "@/lib/auth";
import { agentsById, getSettings } from "@/lib/data";
import { all } from "@/lib/db";
import {
  addDays,
  formatDate,
  isSessionClosed,
  openSession,
  type Override,
  sessionsFor,
  vnToday,
} from "@/lib/time";
import { setSessionsClosed } from "./actions";

export default async function AdminHome({ searchParams }: PageProps<"/admin">) {
  const now = new Date();
  const today = vnToday(now);
  const [u, settings, unmatched] = await Promise.all([
    requireUser("admin"),
    getSettings(),
    all<{
      id: number;
      direction: string;
      amount: number;
      content: string;
      note: string | null;
      created_at: string;
    }>(
      "SELECT id, direction, amount, content, note, created_at FROM bank_txns WHERE matched_kind IS NULL ORDER BY id DESC LIMIT 20",
    ),
  ]);
  // Mọi ngày của mùa (thêm hôm nay nếu nằm ngoài mùa); chưa cấu hình mùa thì chỉ hôm nay.
  const days: string[] = [];
  if (settings.season_start && settings.season_end)
    for (
      let d = settings.season_start;
      d <= settings.season_end && days.length < 62;
      d = addDays(d, 1)
    )
      days.push(d);
  if (!days.includes(today)) days.push(today);
  days.sort();
  const [from, to] = [days[0], days[days.length - 1]];
  const keyRange = [`${from}_`, `${to}_Z`];
  const [overrides, stats, draws, lotoDraws, lotoWins, lotoCount, agents, assigns, cau] =
    await Promise.all([
      all<Override>(
        "SELECT date, slot, start, end FROM session_overrides WHERE date BETWEEN ? AND ?",
        [from, to],
      ),
      all<{ session_key: string; status: string; n: number; total: number }>(
        "SELECT session_key, status, COUNT(*) AS n, SUM(total) AS total FROM tiches WHERE session_key BETWEEN ? AND ? GROUP BY session_key, status",
        keyRange,
      ),
      all<{ session_key: string; animal: number }>(
        "SELECT session_key, animal FROM draws WHERE session_key BETWEEN ? AND ?",
        keyRange,
      ),
      all<{ date: string }>(
        "SELECT date FROM loto_draws WHERE date BETWEEN ? AND ?",
        [from, to],
      ),
      all<LotoWin & { date: string }>(
        "SELECT * FROM loto_codes WHERE date BETWEEN ? AND ? AND drawn = 1 ORDER BY id",
        [from, to],
      ),
      all<{ date: string; n: number }>(
        "SELECT date, COUNT(*) AS n FROM loto_codes WHERE date BETWEEN ? AND ? GROUP BY date",
        [from, to],
      ),
      agentsById(u),
      all<{ session_key: string; cau_id: number }>(
        "SELECT * FROM cau_thai_assign WHERE session_key BETWEEN ? AND ?",
        keyRange,
      ),
      all<{ id: number; content: string }>(
        "SELECT id, content FROM cau_thai ORDER BY id",
      ),
    ]);
  const open = openSession(now, overrides);
  const stat = (key: string, status: string) =>
    stats.find((s) => s.session_key === key && s.status === status);

  const closedKey = settings.sessions_closed;
  const closed = !!open && open.key === closedKey;

  return (
    <>
      <TetBanner />
      <Flash
        ok={await param(searchParams, "ok")}
        err={await param(searchParams, "err")}
      />
      <form
        action={setSessionsClosed}
        className={`flex items-center justify-between gap-2 rounded-xl p-3 text-sm ring-1 ${closed ? "bg-red-50 text-red-900 ring-red-200" : "bg-white ring-slate-200"}`}
      >
        <span>
          <i
            className={`fa-solid ${closed ? "fa-ban" : "fa-circle-check text-green-700"} mr-1`}
            aria-hidden="true"
          />
          {closed
            ? "Đợt đang mở đã bị đóng — đại lý không mua/nộp tịch được tới đợt sau"
            : "Phiên hoạt động bình thường theo khung giờ"}
        </span>
        <input type="hidden" name="closed" value={closed ? "0" : "1"} />
        <ConfirmButton
          message={
            closed
              ? "Mở lại phiên cho đại lý?"
              : "Đóng đợt đang mở ngay? Đại lý không mua/nộp tịch được cho đợt này; đợt sau tự mở theo giờ."
          }
          className={`${btnSm} shrink-0 ${closed ? "bg-green-700 text-white" : "bg-red-700 text-white"}`}
        >
          {closed ? "Mở lại phiên" : "Đóng phiên"}
        </ConfirmButton>
      </form>
      {(!settings.admin_bank_bin || !settings.season_start) && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <i
            className="fa-solid fa-triangle-exclamation mr-1"
            aria-hidden="true"
          />
          Chưa cấu hình {!settings.admin_bank_bin && "tài khoản nhận tiền"}{" "}
          {!settings.season_start && "ngày mùa gameshow"}.{" "}
          <Link href="/admin/cai-dat" className="underline">
            Vào cài đặt
          </Link>
        </p>
      )}
      <ExportTable
        sheet="Các đợt"
        head={["Ngày", "Đợt", "Giờ", "Tịch chờ (số)", "Tịch chờ (tiền)", "Tịch xác nhận (số)", "Tịch xác nhận (tiền)", "Con trúng"]}
        rows={days.flatMap((date) =>
          sessionsFor(date, overrides).map((s) => {
            const draw = draws.find((d) => d.session_key === s.key);
            return [formatDate(date), s.slot === "S" ? "Sáng" : "Chiều", `${s.start}–${s.end}`, stat(s.key, "pending")?.n ?? 0, stat(s.key, "pending")?.total ?? 0, stat(s.key, "confirmed")?.n ?? 0, stat(s.key, "confirmed")?.total ?? 0, draw ? animalLabel(draw.animal) : ""];
          }),
        )}
      />
      <ExportTable
        sheet="Loto trúng"
        head={["Ngày", "Mã loto", "Mã ĐL", "Người chơi", "SĐT", "Giải"]}
        rows={lotoWins.map((w) => [formatDate(w.date), w.numbers, agents.get(w.agent_id)?.agent_code, w.player_name, w.player_phone, w.prize])}
      />
      <ExportTable
        sheet="GD chưa khớp"
        head={["Chiều", "Số tiền", "Nội dung", "Ghi chú", "Lúc (UTC)"]}
        rows={unmatched.map((t) => [t.direction === "in" ? "Tiền vào" : "Tiền ra", t.amount, t.content, t.note, t.created_at])}
      />
      {days.length > 1 && (
        <a
          href="#hom-nay"
          className="inline-block text-sm text-blue-800 underline"
        >
          <i className="fa-solid fa-arrow-down mr-1" aria-hidden="true" />
          Tới hôm nay
        </a>
      )}
      {days.map((date, i) => {
        const isToday = date === today;
        const lotoDrawn = lotoDraws.some((l) => l.date === date);
        return (
          <section
            key={date}
            id={isToday ? "hom-nay" : undefined}
            className={`scroll-mt-4 rounded-2xl p-2 ${isToday ? "bg-blue-50 ring-2 ring-blue-500" : ""}`}
          >
            <h2
              className={`mb-2 px-1 font-bold ${isToday ? "text-blue-900" : "text-slate-700"}`}
            >
              Ngày {i + 1} · {formatDate(date)}
              {isToday && (
                <span className="ml-2 rounded-full bg-blue-600 px-2 py-0.5 text-xs text-white">
                  Hôm nay
                </span>
              )}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {sessionsFor(date, overrides).map((s) => {
                const upcoming =
                  open?.key !== s.key &&
                  !isSessionClosed(s.key, now, overrides, closedKey);
                const draw = draws.find((d) => d.session_key === s.key);
                const pending = stat(s.key, "pending");
                const confirmed = stat(s.key, "confirmed");
                const cauThai = (
                  <div className="mt-3">
                    <p className="mb-1 text-sm font-semibold text-slate-700">
                      Câu thai
                    </p>
                    <CauThaiForm
                      sessionKey={s.key}
                      back="/admin"
                      value={
                        assigns.find((a) => a.session_key === s.key)?.cau_id
                      }
                      cau={cau}
                    />
                  </div>
                );
                return (
                  <div key={s.key}>
                    <div className="relative">
                      <div
                        inert={upcoming}
                        className={
                          upcoming
                            ? "pointer-events-none select-none opacity-60 blur-[2px]"
                            : undefined
                        }
                      >
                        <Card>
                          <Title
                            icon={s.slot === "S" ? "fa-sun" : "fa-cloud-sun"}
                          >
                            Đợt {s.slot === "S" ? "sáng" : "chiều"} {s.start}–
                            {s.end}
                          </Title>
                          <p className="mb-2 text-sm">
                            {open?.key === s.key ? (
                              <span className="font-semibold text-green-700">
                                Đang mở
                              </span>
                            ) : isSessionClosed(
                                s.key,
                                now,
                                overrides,
                                closedKey,
                              ) ? (
                              <span className="text-slate-500">Đã đóng</span>
                            ) : (
                              <span className="text-slate-500">Chưa mở</span>
                            )}
                          </p>
                          <dl className="grid grid-cols-2 gap-y-1 text-sm">
                            <dt className="text-slate-500">Tịch chờ duyệt</dt>
                            <dd className="text-right">
                              {pending?.n ?? 0} ·{" "}
                              {formatVnd(pending?.total ?? 0)}
                            </dd>
                            <dt className="text-slate-500">Tịch đã xác nhận</dt>
                            <dd className="text-right font-semibold">
                              {confirmed?.n ?? 0} ·{" "}
                              {formatVnd(confirmed?.total ?? 0)}
                            </dd>
                          </dl>
                          {!upcoming && cauThai}
                          <div
                            className={`mt-3 rounded-xl p-3 ${draw ? "bg-green-50" : "bg-slate-50"}`}
                          >
                            <p
                              className={`mb-2 ${draw ? "text-lg font-bold text-green-800" : "text-sm font-semibold text-slate-700"}`}
                            >
                              {draw
                                ? `Con trúng: ${animalLabel(draw.animal)}`
                                : "Chọn con trúng"}
                            </p>
                            <AnnounceForm
                              sessionKey={s.key}
                              back="/admin"
                              drawn={draw?.animal}
                              closed={isSessionClosed(
                                s.key,
                                now,
                                overrides,
                                closedKey,
                              )}
                            />
                          </div>
                          {s.slot === "C" && (
                            <div
                              className={`mt-2 space-y-2 rounded-xl p-3 ${lotoDrawn ? "bg-amber-50" : "bg-slate-50"}`}
                            >
                              <p className="text-sm font-semibold text-slate-700">
                                Loto trong ngày
                              </p>
                              <LotoDrawForm
                                date={date}
                                back="/admin"
                                drawn={lotoDrawn}
                                closed={isSessionClosed(
                                  s.key,
                                  now,
                                  overrides,
                                  closedKey,
                                )}
                                hasCodes={
                                  (lotoCount.find((l) => l.date === date)?.n ??
                                    0) > 0
                                }
                              />
                              <LotoWinners
                                winners={lotoWins.filter(
                                  (w) => w.date === date,
                                )}
                                agents={agents}
                                back="/admin"
                                drawn={lotoDrawn}
                              />
                            </div>
                          )}
                          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm">
                            <Link
                              href={`/admin/tich?date=${s.date}&slot=${s.slot}`}
                              className="text-blue-800 underline"
                            >
                              Xem tịch
                            </Link>
                            <Link
                              href={`/admin/ket-qua?date=${s.date}`}
                              className="text-blue-800 underline"
                            >
                              Công bố
                            </Link>
                            <Link
                              href={`/admin/loto?date=${s.date}`}
                              className="text-blue-800 underline"
                            >
                              Loto
                            </Link>
                            <Link
                              href={`/admin/chi-tra?date=${s.date}&slot=${s.slot}`}
                              className="text-blue-800 underline"
                            >
                              Chi trả
                            </Link>
                          </div>
                        </Card>
                      </div>
                      {upcoming && (
                        <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-white/30 backdrop-blur-[1px]">
                          <span className="rounded-full bg-slate-800 px-3 py-1 text-sm font-semibold text-white">
                            <i
                              className="fa-solid fa-lock mr-1"
                              aria-hidden="true"
                            />
                            Chưa diễn ra · mở {s.start}
                          </span>
                        </div>
                      )}
                    </div>
                    {/* Đợt chưa diễn ra vẫn phải gán trước câu thai được (ngoài lớp khoá). */}
                    {upcoming && (
                      <div className="-mt-1 rounded-b-2xl bg-white px-4 pb-3 ring-1 ring-slate-200">
                        {cauThai}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      <Card>
        <Title icon="fa-building-columns">Giao dịch ngân hàng chưa khớp</Title>
        <p className="mb-2 text-xs text-slate-500">
          Tiền về/đi nhưng không khớp mã + số tiền nào. Đối chiếu rồi xác nhận
          tay tịch hoặc khoản chi tương ứng.
        </p>
        {unmatched.length ? (
          <ul className="divide-y divide-slate-100 text-sm">
            {unmatched.map((t) => (
              <li key={t.id} className="flex justify-between gap-2 py-2">
                <span className="min-w-0">
                  <i
                    className={`fa-solid ${t.direction === "in" ? "fa-arrow-down text-green-700" : "fa-arrow-up text-red-700"} mr-1`}
                    aria-hidden="true"
                  />
                  {t.content}
                  {t.note && (
                    <span className="block text-xs text-red-700">{t.note}</span>
                  )}
                  <span className="block text-xs text-slate-500">
                    {t.created_at} UTC
                  </span>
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
