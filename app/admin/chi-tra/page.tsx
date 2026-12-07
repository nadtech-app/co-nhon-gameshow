import Link from "next/link";
import { AutoRefresh } from "@/components/auto-refresh";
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
import { vietQrUrl, winPayoutContent } from "@/lib/vietqr";
import { requireUser, STAFF } from "@/lib/auth";
import { agentScope, agentsById, type Payout } from "@/lib/data";
import { all, first } from "@/lib/db";
import { sessionKey, sessionLabel, vnToday, type Slot } from "@/lib/time";
import { markPayoutPaid, regenerateWinPayouts } from "../actions";

export default async function ChiTraPage({
  searchParams,
}: PageProps<"/admin/chi-tra">) {
  const date = (await param(searchParams, "date")) || vnToday();
  const slot = ((await param(searchParams, "slot")) || "S") as Slot;
  const key = sessionKey(date, slot);
  const self = `/admin/chi-tra?date=${date}&slot=${slot}`;

  const u = await requireUser(STAFF);
  const [scope, sp] = agentScope(u);
  const [draw, payouts, agents] = await Promise.all([
    first<{ animal: number }>(
      "SELECT animal FROM draws WHERE session_key = ?",
      [key],
    ),
    all<Payout>(
      `SELECT * FROM payouts WHERE kind = 'win' AND ref = ?${scope} ORDER BY status, amount DESC`,
      [key, ...sp],
    ),
    agentsById(u),
  ]);
  const total = payouts.reduce((a, p) => a + p.amount, 0);
  const paid = payouts
    .filter((p) => p.status === "paid")
    .reduce((a, p) => a + p.amount, 0);
  // Bắt buộc: hiện mọi đại lý, kể cả không trúng — không tự ẩn dòng nào.
  const winIds = new Set(payouts.map((p) => p.agent_id));
  const others = [...agents.values()].filter((a) => !winIds.has(a.id));
  const noWin = draw ? "Không trúng" : "Chưa công bố kết quả";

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
        sheet={`Chi trả ${sessionLabel(key)}`}
        head={[
          "Mã ĐL",
          "Đại lý",
          "Con trúng",
          "Tiền đặt",
          "Tiền chi",
          "Mã CK",
          "Ngân hàng",
          "STK",
          "Trạng thái",
        ]}
        rows={payouts
          .map((p) => {
            const a = agents.get(p.agent_id);
            return [
              a?.agent_code,
              a?.name,
              draw ? animalLabel(draw.animal) : "",
              (JSON.parse(p.detail) as { bet: number }).bet,
              p.amount,
              p.txn_id,
              a?.bank_name,
              a?.account_no,
              statusText(p.status === "paid" ? "paid" : "unpaid"),
            ];
          })
          .concat(
            others.map((a) => [
              a.agent_code,
              a.name,
              "",
              "",
              0,
              "",
              a.bank_name,
              a.account_no,
              noWin,
            ]),
          )}
      />
      {!draw && <Empty>Đợt chưa công bố kết quả</Empty>}
      {draw && (
        <>
          {payouts.some((p) => p.status === "pending") && (
            <AutoRefresh seconds={10} />
          )}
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
              </button>
            </form>
          </div>
        </>
      )}
      {payouts.length + others.length ? (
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
                  {p.status === "pending" && a?.bank_bin && a.account_no && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={vietQrUrl({
                        bin: a.bank_bin,
                        accountNo: a.account_no,
                        accountName: a.account_name,
                        amount: p.amount,
                        content: winPayoutContent(a.agent_code, p.txn_id),
                      })}
                      alt={`QR chi ${a.agent_code}`}
                      className="mt-1 w-40"
                    />
                  )}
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
          {others.map((a) => (
            <li
              key={`a${a.id}`}
              className="flex flex-wrap items-center justify-between gap-2 py-2 text-slate-500"
            >
              <span>
                <b>{a.agent_code}</b> {a.name}
              </span>
              <span>{noWin}</span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>Chưa có đại lý nào</Empty>
      )}
    </Card>
  );
}
