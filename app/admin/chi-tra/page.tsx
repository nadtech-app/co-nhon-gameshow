import Link from "next/link";
import { ConfirmButton } from "@/components/confirm-button";
import { ExportTable } from "@/components/export-table";
import { SessionPicker } from "@/components/session-picker";
import {
  Badge,
  btn,
  btnGhost,
  btnSm,
  Card,
  Empty,
  Flash,
  formatVnd,
  param,
  statusText,
  Title,
} from "@/components/ui";
import { animalLabel } from "@/lib/animals";
import { requireUser, STAFF } from "@/lib/auth";
import { agentScope, agentsById, type Payout, type Tich } from "@/lib/data";
import { all, first } from "@/lib/db";
import { sessionKey, sessionLabel, vnToday, type Slot } from "@/lib/time";
import { confirmTich, markPayoutPaid, regenerateWinPayouts } from "../actions";

export default async function ChiTraPage({
  searchParams,
}: PageProps<"/admin/chi-tra">) {
  const date = (await param(searchParams, "date")) || vnToday();
  const slot = ((await param(searchParams, "slot")) || "S") as Slot;
  const key = sessionKey(date, slot);
  const status = (await param(searchParams, "status")) || "";
  const self = `/admin/chi-tra?date=${date}&slot=${slot}&status=${status}`;

  const u = await requireUser(STAFF);
  const [scope, sp] = agentScope(u);
  const [draw, payouts, tiches, agents] = await Promise.all([
    first<{ animal: number }>("SELECT animal FROM draws WHERE session_key = ?", [key]),
    all<Payout>(
      `SELECT * FROM payouts WHERE kind = 'win' AND ref = ?${scope} ORDER BY status, amount DESC`,
      [key, ...sp],
    ),
    all<Tich>(
      `SELECT * FROM tiches WHERE session_key = ?${scope} ORDER BY status DESC, id DESC`,
      [key, ...sp],
    ),
    agentsById(u),
  ]);
  const shown = status ? tiches.filter((t) => t.status === status) : tiches;
  const sumTich = (s: string) =>
    tiches.filter((t) => t.status === s).reduce((a, t) => a + t.total, 0);
  const total = payouts.reduce((a, p) => a + p.amount, 0);
  const paid = payouts
    .filter((p) => p.status === "paid")
    .reduce((a, p) => a + p.amount, 0);

  return (
    <Card>
      <Title icon="fa-money-bill-transfer">
        Chi trả trúng thưởng {sessionLabel(key)}
      </Title>
      <Flash
        ok={await param(searchParams, "ok")}
        err={await param(searchParams, "err")}
      />
      <SessionPicker date={date} slot={slot} />
      <ExportTable
        sheet="Tịch trong đợt"
        head={["Mã ĐL", "Đại lý", "Mã GD", "Trạng thái", "Tiền", "Nộp lúc (UTC)"]}
        rows={shown.map((t) => [agents.get(t.agent_id)?.agent_code, agents.get(t.agent_id)?.name, t.txn_id, statusText(t.status), t.total, t.created_at])}
      />
      {draw && (
        <ExportTable
          sheet={`Chi trả ${sessionLabel(key)}`}
          head={["Mã ĐL", "Đại lý", "Con trúng", "Tiền đặt", "Tiền chi", "Mã CK", "Ngân hàng", "STK", "Trạng thái"]}
          rows={payouts.map((p) => {
            const a = agents.get(p.agent_id);
            return [a?.agent_code, a?.name, animalLabel(draw.animal), (JSON.parse(p.detail) as { bet: number }).bet, p.amount, p.txn_id, a?.bank_name, a?.account_no, statusText(p.status === "paid" ? "paid" : "unpaid")];
          })}
        />
      )}
      {tiches.length > 0 && (
        <div className="mb-4 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
          <p className="mb-2 text-sm font-semibold">
            Tịch trong đợt: {tiches.length} · đã xác nhận{" "}
            {formatVnd(sumTich("confirmed"))} · chờ{" "}
            {formatVnd(sumTich("pending"))}
            <span className="block text-xs font-normal text-slate-500">
              Chỉ tịch đã xác nhận được tính vào chi trả
            </span>
          </p>
          <div className="mb-2 flex flex-wrap gap-2 text-sm">
            {[
              ["", "Tất cả"],
              ["pending", "Đang chờ"],
              ["confirmed", "Đã xác nhận"],
            ].map(([v, t]) => (
              <Link
                key={v}
                href={`/admin/chi-tra?date=${date}&slot=${slot}&status=${v}`}
                className={`rounded-full px-3 py-1 ${status === v ? "bg-blue-900 text-white" : "bg-white ring-1 ring-slate-200"}`}
              >
                {t}
              </Link>
            ))}
            <Link
              href={`/admin/tich?date=${date}&slot=${slot}&status=${status}`}
              className="ml-auto self-center text-blue-800 underline"
            >
              Xem chi tiết & ảnh
            </Link>
          </div>
          <ul className="divide-y divide-slate-200 text-sm">
            {shown.map((t) => {
              const a = agents.get(t.agent_id);
              return (
                <li
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-1.5"
                >
                  <span>
                    <b>{a?.agent_code}</b> {a?.name}
                    <span className="block text-xs text-slate-500">
                      Mã <span className="font-mono">{t.txn_id}</span> · nộp{" "}
                      {t.created_at} UTC
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <b>{formatVnd(t.total)}</b>
                    <Badge status={t.status} />
                    {t.status === "pending" && (
                      <form action={confirmTich}>
                        <input type="hidden" name="id" value={t.id} />
                        <input type="hidden" name="back" value={self} />
                        <ConfirmButton
                          message={`Xác nhận tay tịch ${t.txn_id} — ${formatVnd(t.total)}? Chỉ làm khi đã thấy tiền về.`}
                          className={`${btnSm} bg-green-700 text-white`}
                        >
                          Xác nhận
                        </ConfirmButton>
                      </form>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
          {!shown.length && <Empty>Không có tịch</Empty>}
        </div>
      )}
      {!draw ? (
        <Empty>Đợt chưa công bố kết quả</Empty>
      ) : (
        <>
          <p className="mb-3 text-sm">
            Con trúng: <b>{animalLabel(draw.animal)}</b> (×
            {draw.animal === 5 ? 68 : 28}) · Tổng chi <b>{formatVnd(total)}</b>{" "}
            · đã chi {formatVnd(paid)}
          </p>
          <div className="mb-3 flex flex-wrap gap-2">
            <Link
              href={`/admin/in?kind=win&ref=${key}`}
              target="_blank"
              className={btn}
            >
              <i className="fa-solid fa-print" aria-hidden="true" /> In danh
              sách chi (PDF)
            </Link>
            <form action={regenerateWinPayouts}>
              <input type="hidden" name="session_key" value={key} />
              <input type="hidden" name="back" value={self} />
              <button className={btnGhost}>
                <i className="fa-solid fa-rotate" aria-hidden="true" /> Tính lại
                (sau khi xác nhận tay tịch trễ)
              </button>
            </form>
          </div>
          {payouts.length ? (
            <ul className="divide-y divide-slate-100 text-sm">
              {payouts.map((p) => {
                const a = agents.get(p.agent_id);
                const d = JSON.parse(p.detail) as { bet: number };
                return (
                  <li
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2"
                  >
                    <span>
                      <b>{a?.agent_code}</b> {a?.name}
                      <span className="block text-xs text-slate-500">
                        Đặt {formatVnd(d.bet)} · mã CK{" "}
                        <span className="font-mono">{p.txn_id}</span>
                        {!a?.account_no && (
                          <span className="text-red-700"> · chưa có STK</span>
                        )}
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <b>{formatVnd(p.amount)}</b>
                      <Badge status={p.status === "paid" ? "paid" : "unpaid"} />
                      {p.status === "pending" && (
                        <form action={markPayoutPaid}>
                          <input type="hidden" name="id" value={p.id} />
                          <input type="hidden" name="back" value={self} />
                          <ConfirmButton
                            message={`Đánh dấu đã chi ${formatVnd(p.amount)} cho ${a?.agent_code}?`}
                            className={`${btnSm} bg-slate-200`}
                          >
                            Đã chi
                          </ConfirmButton>
                        </form>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty>Không đại lý nào trúng</Empty>
          )}
        </>
      )}
    </Card>
  );
}
