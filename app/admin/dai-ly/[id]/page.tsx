import { ExportTable } from "@/components/export-table";
import { notFound } from "next/navigation";
import { Badge, btn, btnSm, Card, Empty, Flash, formatVnd, input, label, param, statusText, Title } from "@/components/ui";
import { linesLabel } from "@/lib/animals";
import { sessionLabel } from "@/lib/time";
import { requireUser, STAFF } from "@/lib/auth";
import { agentScope, USER_COLS, type User } from "@/lib/data";
import { all, first } from "@/lib/db";
import { decryptSecret } from "@/lib/password";
import { AgentLoginButton } from "@/components/agent-login-button";
import { ConfirmButton } from "@/components/confirm-button";
import { confirmTich, updateAgent } from "../../actions";

export default async function AgentDetailPage({
  params,
  searchParams,
}: PageProps<"/admin/dai-ly/[id]">) {
  const id = Number((await params).id);
  const u = await requireUser(STAFF);
  const [scope, sp] = agentScope(u, "id");
  const [a, encRow] = await Promise.all([
    first<User>(`SELECT ${USER_COLS} FROM users WHERE id = ? AND role = 'agent'${scope}`, [id, ...sp]),
    first<{ password_enc: string | null }>(`SELECT password_enc FROM users WHERE id = ? AND role = 'agent'${scope}`, [id, ...sp]),
  ]);
  if (!a) notFound();
  const enc = encRow?.password_enc;
  const password = enc ? decryptSecret(enc) : null;
  const [tiches, logs] = await Promise.all([
    all<{ id: number; session_key: string; total: number; status: string; txn_id: string; photo_key: string; lines: string; created_at: string }>(
      "SELECT id, session_key, total, status, txn_id, photo_key, lines, created_at FROM tiches WHERE agent_id = ? ORDER BY id DESC LIMIT 100",
      [a.id],
    ),
    all<{ id: number; session_key: string; player_name: string; player_phone: string; lines: string; amount: number; deleted: number }>(
      "SELECT id, session_key, player_name, player_phone, lines, amount, deleted FROM bet_logs WHERE agent_id = ? ORDER BY id DESC LIMIT 200",
      [a.id],
    ),
  ]);

  return (
    <>
      <Flash
        ok={await param(searchParams, "ok")}
        err={await param(searchParams, "err")}
      />
      <Card>
        <Title icon="fa-user-pen">
          Đại lý {a.agent_code} ·{" "}
          {a.username.startsWith("_") ? "chưa có tài khoản" : `@${a.username}`}
        </Title>
        <form action={updateAgent} className="grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="id" value={a.id} />
          {(
            [
              ["agent_code", "Mã đại lý", a.agent_code],
              ["name", "Tên đại lý", a.name],
              ["phone", "SĐT", a.phone],
              ["address", "Địa chỉ", a.address],
            ] as const
          ).map(([name, text, value]) => (
            <div key={name}>
              <label htmlFor={name} className={label}>
                {text}
              </label>
              <input
                id={name}
                name={name}
                defaultValue={value ?? ""}
                required={name === "agent_code" || name === "name"}
                {...(name === "agent_code" && {
                  pattern: "\\d{6}",
                  inputMode: "numeric",
                  maxLength: 6,
                  title: "6 chữ số, vd 000001",
                })}
                className={input}
              />
            </div>
          ))}
          <label className="flex items-center gap-2 self-end py-3 text-sm">
            <input
              type="checkbox"
              name="active"
              defaultChecked={!!a.active}
              className="h-5 w-5"
            />{" "}
            Đang hoạt động (bỏ chọn để khoá đăng nhập)
          </label>
          <label className="flex items-center gap-2 py-3 text-sm font-medium text-red-700">
            <input
              type="checkbox"
              name="paused"
              defaultChecked={!!a.paused}
              className="h-5 w-5"
            />{" "}
            Tạm khoá thao tác (vẫn xem được, không mua/nộp tịch/sửa mã
            loto)
          </label>
          <button className={`${btn} sm:col-span-2`}>
            <i className="fa-solid fa-floppy-disk" aria-hidden="true" /> Lưu
          </button>
        </form>
      </Card>
      <Card>
        <Title icon="fa-key">Tài khoản đăng nhập</Title>
        {!a.username.startsWith("_") && (
          <dl className="mb-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            <dt className="text-slate-500">Username</dt>
            <dd className="font-mono font-bold select-all">{a.username}</dd>
            <dt className="text-slate-500">Mật khẩu</dt>
            <dd className={password ? "font-mono font-bold select-all" : "text-slate-500"}>
              {password ?? "chưa lưu (tạo trước khi có tính năng xem lại) — bấm Tạo lại mật khẩu"}
            </dd>
          </dl>
        )}
        <AgentLoginButton id={a.id} hasLogin={!a.username.startsWith("_")} />
      </Card>
      <Card>
        <Title icon="fa-id-card">Thông tin đại lý tự cập nhật</Title>
        <dl className="grid grid-cols-2 gap-y-1 text-sm">
          <dt className="text-slate-500">Zalo</dt>
          <dd>{a.zalo ?? "—"}</dd>
          <dt className="text-slate-500">Email</dt>
          <dd>{a.email ?? "—"}</dd>
          <dt className="text-slate-500">Ngân hàng</dt>
          <dd>{a.bank_name ?? "—"}</dd>
          <dt className="text-slate-500">Số TK</dt>
          <dd className="font-mono">{a.account_no ?? "—"}</dd>
          <dt className="text-slate-500">Chủ TK</dt>
          <dd>{a.account_name ?? "—"}</dd>
        </dl>
        {a.cccd_key && (
          <a href={`/api/files/${a.cccd_key}`} target="_blank">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/files/${a.cccd_key}`}
              alt="Ảnh CCCD"
              className="mt-3 max-h-64 rounded-lg"
            />
          </a>
        )}
      </Card>
      {/* không xuất mật khẩu */}
      <ExportTable
        sheet="Thông tin"
        head={["Mục", "Giá trị"]}
        rows={[
          ["Mã ĐL", a.agent_code],
          ["Tên", a.name],
          ["Tài khoản", a.username.startsWith("_") ? "" : a.username],
          ["SĐT", a.phone],
          ["Zalo", a.zalo],
          ["Email", a.email],
          ["Địa chỉ", a.address],
          ["Ngân hàng", a.bank_name],
          ["STK", a.account_no],
          ["Chủ TK", a.account_name],
          ["Trạng thái", !a.active ? "Đã khoá" : a.paused ? "Tạm khoá" : "Hoạt động"],
        ]}
        file={`dai-ly_${a.agent_code}.xlsx`}
      />
      <ExportTable
        sheet="Tịch đã nộp"
        head={["Đợt", "Mã GD", "Trạng thái", "Tổng tiền", "Chi tiết", "Nộp lúc (UTC)"]}
        rows={tiches.map((t) => [sessionLabel(t.session_key), t.txn_id, statusText(t.status), t.total, linesLabel(JSON.parse(t.lines)), t.created_at])}
      />
      <ExportTable
        sheet="Sổ mua"
        head={["Đợt", "Người chơi", "SĐT", "Con", "Tiền", "Trạng thái"]}
        rows={logs.map((l) => [sessionLabel(l.session_key), l.player_name, l.player_phone, linesLabel(JSON.parse(l.lines)), l.amount, l.deleted ? "Đã xoá" : ""])}
      />
      <Card>
        <Title icon="fa-file-invoice-dollar">Tịch đã nộp ({tiches.length})</Title>
        {tiches.length ? (
          <ul className="divide-y divide-slate-100 text-sm">
            {tiches.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 py-2">
                <span className="min-w-0">
                  {sessionLabel(t.session_key)} <span className="font-mono text-xs text-slate-500">{t.txn_id}</span>
                  <span className="block text-xs text-slate-500">
                    nộp {t.created_at} UTC ·{" "}
                    <a href={`/api/files/${t.photo_key}`} target="_blank" className="text-blue-800 underline">
                      ảnh tịch
                    </a>
                  </span>
                  <span className="block text-slate-700">{linesLabel(JSON.parse(t.lines))}</span>
                  {t.status === "pending" && (
                    <form action={confirmTich} className="mt-1">
                      <input type="hidden" name="id" value={t.id} />
                      <input type="hidden" name="back" value={`/admin/dai-ly/${a.id}`} />
                      <ConfirmButton message={`Xác nhận tay tịch ${t.txn_id} — ${formatVnd(t.total)}? Chỉ làm khi đã thấy tiền về.`} className={`${btnSm} bg-green-700 text-white`}>
                        <i className="fa-solid fa-check" aria-hidden="true" /> Xác nhận tịch
                      </ConfirmButton>
                    </form>
                  )}
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  {formatVnd(t.total)} <Badge status={t.status} />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Chưa nộp tịch</Empty>
        )}
      </Card>
      <Card>
        <Title icon="fa-pen-to-square">Sổ mua ({logs.length})</Title>
        {logs.length ? (
          <ul className="divide-y divide-slate-100 text-sm">
            {logs.map((l) => (
              <li key={l.id} className={`flex items-center justify-between gap-2 py-2 ${l.deleted ? "text-slate-400 line-through" : ""}`}>
                <span className="min-w-0">
                  {l.player_name} · <span className="font-mono">{l.player_phone}</span>
                  <span className="block text-xs text-slate-500">{sessionLabel(l.session_key)}</span>
                </span>
                <span className="shrink-0 text-right">
                  {linesLabel(JSON.parse(l.lines))} · <b>{formatVnd(l.amount)}</b>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Chưa có lượt mua</Empty>
        )}
      </Card>
    </>
  );
}
