import { notFound } from "next/navigation";
import { Badge, btn, Card, Empty, Flash, formatVnd, input, label, param, Title } from "@/components/ui";
import { animalLabel } from "@/lib/animals";
import { sessionLabel } from "@/lib/time";
import { requireUser } from "@/lib/auth";
import { USER_COLS, type User } from "@/lib/data";
import { all, first } from "@/lib/db";
import { AgentLoginButton } from "@/components/agent-login-button";
import { updateAgent } from "../../actions";

export default async function AgentDetailPage({
  params,
  searchParams,
}: PageProps<"/admin/dai-ly/[id]">) {
  await requireUser("admin");
  const a = await first<User>(
    `SELECT ${USER_COLS} FROM users WHERE id = ? AND role = 'agent'`,
    [Number((await params).id)],
  );
  if (!a) notFound();
  const [tiches, logs] = await Promise.all([
    all<{ id: number; session_key: string; total: number; status: string; txn_id: string; photo_key: string; created_at: string }>(
      "SELECT id, session_key, total, status, txn_id, photo_key, created_at FROM tiches WHERE agent_id = ? ORDER BY id DESC LIMIT 100",
      [a.id],
    ),
    all<{ id: number; session_key: string; player_name: string; player_phone: string; animal: number; amount: number; deleted: number }>(
      "SELECT id, session_key, player_name, player_phone, animal, amount, deleted FROM bet_logs WHERE agent_id = ? ORDER BY id DESC LIMIT 200",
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
          <div>
            <label htmlFor="password" className={label}>
              Đặt lại mật khẩu (bỏ trống nếu không đổi)
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              className={input}
            />
          </div>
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
            Tạm khoá thao tác (vẫn xem được, không ghi cược/nộp tịch/sửa mã
            loto)
          </label>
          <button className={`${btn} sm:col-span-2`}>
            <i className="fa-solid fa-floppy-disk" aria-hidden="true" /> Lưu
          </button>
        </form>
      </Card>
      <Card>
        <Title icon="fa-key">Tài khoản đăng nhập</Title>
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
        <Title icon="fa-pen-to-square">Sổ ghi cược ({logs.length})</Title>
        {logs.length ? (
          <ul className="divide-y divide-slate-100 text-sm">
            {logs.map((l) => (
              <li key={l.id} className={`flex items-center justify-between gap-2 py-2 ${l.deleted ? "text-slate-400 line-through" : ""}`}>
                <span className="min-w-0">
                  {l.player_name} · <span className="font-mono">{l.player_phone}</span>
                  <span className="block text-xs text-slate-500">{sessionLabel(l.session_key)}</span>
                </span>
                <span className="shrink-0 text-right">
                  {animalLabel(l.animal)} · <b>{formatVnd(l.amount)}</b>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Chưa ghi cược</Empty>
        )}
      </Card>
    </>
  );
}
