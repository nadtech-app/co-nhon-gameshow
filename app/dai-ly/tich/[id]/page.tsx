import { notFound } from "next/navigation";
import { ExportTable } from "@/components/export-table";
import { AutoRefresh } from "@/components/auto-refresh";
import { Badge, Card, formatVnd, statusText, Title } from "@/components/ui";
import { ANIMALS, animalLabel } from "@/lib/animals";
import { requireUser } from "@/lib/auth";
import { getSettings, type Tich } from "@/lib/data";
import { first } from "@/lib/db";
import { parseLines } from "@/lib/settlement";
import { sessionLabel } from "@/lib/time";
import { vietQrUrl } from "@/lib/vietqr";
import { QrDownloadButton } from "@/components/qr-download-button";

export default async function TichPage({ params }: PageProps<"/dai-ly/tich/[id]">) {
  const u = await requireUser("agent");
  const t = await first<Tich>("SELECT * FROM tiches WHERE id = ? AND agent_id = ?", [Number((await params).id), u.id]);
  if (!t) notFound();
  const s = await getSettings();
  const lines = parseLines(t.lines);
  const count = Object.values(lines).filter((a) => a > 0).length;
  // Webhook chỉ cần mã 6 số + số tiền (lib/data.ts extractCodes), nên đại lý gõ tay sai phần chữ vẫn khớp.
  const content = `CONHON ${u.agent_code ?? ""} ${t.txn_id}`.replace(/\s+/g, " ");
  const qr = s.admin_bank_bin && s.admin_account_no ? vietQrUrl({ bin: s.admin_bank_bin, accountNo: s.admin_account_no, accountName: s.admin_account_name, amount: t.total, content }) : "";

  return (
    <>
      {t.status === "pending" && <AutoRefresh seconds={8} />}
      <ExportTable
        sheet={`Tịch ${t.txn_id}`}
        head={["Con", "Tiền"]}
        rows={[...ANIMALS.map(({ n }) => [animalLabel(n), lines[n] ?? 0]), [`Tổng (${count}/36 con) · ${sessionLabel(t.session_key)} · ${statusText(t.status)}`, t.total]]}
        file={`tich_${t.txn_id}.xlsx`}
      />
      <Card>
        <Title icon="fa-qrcode">Chuyển tiền cho tịch này</Title>
        <div className="mb-3 flex items-center justify-between text-sm">
          <span>{sessionLabel(t.session_key)}</span>
          <Badge status={t.status} />
        </div>
        {t.status === "pending" && s.admin_bank_bin && s.admin_account_no ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qr}
              alt={`QR chuyển ${formatVnd(t.total)} nội dung ${content}`}
              className="mx-auto w-full max-w-xs rounded-xl ring-1 ring-slate-200"
            />
            <QrDownloadButton src={qr} fileName={`QR_${t.txn_id}.png`} />
            <dl className="mt-3 grid grid-cols-2 gap-y-1 text-sm">
              <dt className="text-slate-500">Ngân hàng</dt>
              <dd className="text-right font-medium">{s.admin_bank_name}</dd>
              <dt className="text-slate-500">Số tài khoản</dt>
              <dd className="text-right font-mono font-medium">{s.admin_account_no}</dd>
              <dt className="text-slate-500">Chủ tài khoản</dt>
              <dd className="text-right font-medium">{s.admin_account_name}</dd>
              <dt className="text-slate-500">Số tiền</dt>
              <dd className="text-right text-lg font-bold text-blue-900">{formatVnd(t.total)}</dd>
              <dt className="text-slate-500">Nội dung chuyển khoản</dt>
              <dd className="text-right font-mono text-lg font-bold text-blue-900">{content}</dd>
            </dl>
            <p className="mt-3 rounded-xl bg-amber-50 p-2 text-xs text-amber-900">
              Mở app ngân hàng, quét mã QR (hoặc tải mã về rồi quét). Nhớ chuyển đúng số tiền; nếu gõ tay thì nội dung chỉ cần có số {t.txn_id}. Tiền về là trang này tự báo “Đã xác nhận”. Lỡ chuyển sai số tiền hoặc chờ lâu chưa thấy: gọi admin.
            </p>
          </>
        ) : (
          <p className="rounded-xl bg-green-50 p-3 text-sm text-green-800">
            <i className="fa-solid fa-circle-check mr-1" aria-hidden="true" />
            Tịch {t.txn_id} — {formatVnd(t.total)} đã nhận đủ tiền. Cảm ơn bạn!
          </p>
        )}
      </Card>

      <Card>
        <Title icon="fa-list">Chi tiết tịch</Title>
        <ul className="divide-y divide-slate-100 text-sm">
          {ANIMALS.map(({ n }) => (
            <li key={n} className={`flex justify-between py-1.5 ${lines[n] ? "" : "text-slate-400"}`}>
              <span>{animalLabel(n)}</span>
              <span className="font-medium">{formatVnd(lines[n] ?? 0)}</span>
            </li>
          ))}
          <li className="flex justify-between py-2 font-bold">
            <span>Tổng ({count}/36 con)</span>
            <span>{formatVnd(t.total)}</span>
          </li>
        </ul>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/files/${t.photo_key}`} alt="Ảnh tờ tịch" className="mt-3 w-full rounded-xl" />
      </Card>
    </>
  );
}
