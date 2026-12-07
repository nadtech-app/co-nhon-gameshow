import { ExportTable } from "@/components/export-table";
import Link from "next/link";
import { Badge, Card, Empty, formatVnd, Title } from "@/components/ui";
import { ANIMALS, animalLabel } from "@/lib/animals";
import { requireUser } from "@/lib/auth";
import { agentSession, getSettings } from "@/lib/data";
import { all } from "@/lib/db";
import { parseLines, unpaidLines } from "@/lib/settlement";
import { SLOT_LABEL } from "@/lib/time";
import { TichForm } from "./tich-form";

export default async function NopTichPage() {
  const u = await requireUser("agent");
  const { open, reason } = await agentSession(u);
  const settings = await getSettings();
  // Điền sẵn từ sổ mua của đợt, trừ phần đã nộp tịch (nộp bù chỉ còn phần thiếu).
  const rows = async (table: string, extra: string) =>
    open ? (await all<{ lines: string }>(`SELECT lines FROM ${table} WHERE agent_id = ? AND session_key = ?${extra}`, [u.id, open.key])).map((r) => parseLines(r.lines)) : [];
  const tiches = open
    ? await all<{ id: number; txn_id: string; total: number; status: string; lines: string }>(
        "SELECT id, txn_id, total, status, lines FROM tiches WHERE agent_id = ? AND session_key = ? ORDER BY id DESC",
        [u.id, open.key],
      )
    : [];
  const paidTiches = tiches.map((t) => parseLines(t.lines));
  const pending = tiches.filter((t) => t.status === "pending").length;
  const unpaid = unpaidLines(await rows("bet_logs", " AND deleted = 0"), paidTiches);
  // Hoa hồng xét số con trên tổng tịch cả đợt, nên cảnh báo phải đếm cả con đã nộp.
  const paid = [...new Set(paidTiches.flatMap((l) => Object.keys(l).filter((n) => l[Number(n)] > 0).map(Number)))];
  const paidSum: Record<number, number> = {};
  for (const l of paidTiches) for (const [n, v] of Object.entries(l)) paidSum[Number(n)] = (paidSum[Number(n)] ?? 0) + v;
  const initial = Object.fromEntries(Object.entries(unpaid).map(([n, v]) => [n, String(v / 1000)]));

  return (
    <Card>
      <Title icon="fa-file-invoice-dollar">Nộp tịch {open && `đợt ${SLOT_LABEL[open.slot]}`}</Title>
      {!open ? (
        <Empty>
          <i className="fa-solid fa-lock mr-1" aria-hidden="true" /> {reason}
        </Empty>
      ) : !settings.admin_bank_bin ? (
        <Empty>Chưa có tài khoản nhận tiền nên chưa nộp tịch được. Bạn gọi admin giúp nhé.</Empty>
      ) : (
        <>
          <p className="mb-3 text-xs text-slate-500">
            Lưu ý: tịch đã nộp thì không sửa được, nếu thiếu thì nộp thêm một tịch mới. Nộp xong, bạn chuyển khoản đúng số tiền là được xác nhận tự động.
          </p>
          {paidTiches.length > 0 && (
            <ExportTable
              sheet={`Đã nộp đợt ${SLOT_LABEL[open.slot]}`}
              head={["Con", "Đã nộp", "Bán chưa nộp"]}
              rows={ANIMALS.map((a) => [animalLabel(a.n), paidSum[a.n] ?? 0, unpaid[a.n] ?? 0])}
            />
          )}
          {paidTiches.length > 0 && (
            <div className={`mb-3 rounded-xl p-2 ${pending ? "bg-amber-50 text-amber-900" : "bg-green-50 text-green-900"}`}>
              <p className="text-sm font-semibold">
                <i className={`fa-solid ${pending ? "fa-hourglass-half" : "fa-circle-check"} mr-1`} aria-hidden="true" />
                Đã nộp {paidTiches.length} tịch trong đợt — {formatVnd(Object.values(paidSum).reduce((a, b) => a + b, 0))}
                {pending > 0 && ` · ${pending} tịch đang chờ nhận tiền`}
              </p>
              <ul className="mt-2 divide-y divide-black/5 rounded-lg bg-white/70">
                {tiches.map((t) => (
                  <li key={t.id}>
                    <Link href={`/dai-ly/tich/${t.id}`} className="flex items-center justify-between gap-2 px-2 py-1.5 text-sm">
                      <span className="min-w-0 truncate font-mono">{t.txn_id}</span>
                      <span className="flex shrink-0 items-center gap-2">
                        {formatVnd(t.total)} <Badge status={t.status} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <ul className="mt-2 grid grid-cols-2 gap-x-3 sm:grid-cols-3 gap-y-0.5 text-xs">
                {ANIMALS.map((a) => (
                  <li key={a.n} className={`flex justify-between ${paidSum[a.n] ? "font-semibold" : "text-slate-400"}`}>
                    <span>{String(a.n).padStart(2, "0")} {a.name}</span>
                    <span>{formatVnd(paidSum[a.n] ?? 0)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {Object.keys(initial).length > 0 && (
            <p className="mb-3 rounded-lg bg-blue-50 px-2 py-1.5 text-xs text-blue-900">
              <i className="fa-solid fa-wand-magic-sparkles mr-1" aria-hidden="true" />
              App đã điền sẵn số tiền bạn bán trong đợt mà chưa nộp. Bạn xem lại, sửa nếu cần, rồi chụp ảnh tờ tịch.
            </p>
          )}
          <TichForm initial={initial} paid={paid} />
        </>
      )}
    </Card>
  );
}
