import { notFound } from "next/navigation";
import { btn, Card, Flash, input, label, param, Title } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { USER_COLS, type User } from "@/lib/data";
import { first } from "@/lib/db";
import { AgentLoginButton } from "@/components/agent-login-button";
import { updateAgent } from "../../actions";

export default async function AgentDetailPage({ params, searchParams }: PageProps<"/admin/dai-ly/[id]">) {
  await requireUser("admin");
  const a = await first<User>(`SELECT ${USER_COLS} FROM users WHERE id = ? AND role = 'agent'`, [Number((await params).id)]);
  if (!a) notFound();

  return (
    <>
      <Flash ok={await param(searchParams, "ok")} err={await param(searchParams, "err")} />
      <Card>
        <Title icon="fa-user-pen">
          Đại lý {a.agent_code} · {a.username.startsWith("_") ? "chưa có tài khoản" : `@${a.username}`}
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
              <input id={name} name={name} defaultValue={value ?? ""} required={name === "agent_code" || name === "name"} className={input} />
            </div>
          ))}
          <div>
            <label htmlFor="password" className={label}>
              Đặt lại mật khẩu (bỏ trống nếu không đổi)
            </label>
            <input id="password" name="password" type="password" autoComplete="new-password" className={input} />
          </div>
          <label className="flex items-center gap-2 self-end py-3 text-sm">
            <input type="checkbox" name="active" defaultChecked={!!a.active} className="h-5 w-5" /> Đang hoạt động (bỏ chọn để khoá đăng nhập)
          </label>
          <label className="flex items-center gap-2 py-3 text-sm font-medium text-red-700">
            <input type="checkbox" name="paused" defaultChecked={!!a.paused} className="h-5 w-5" /> Tạm khoá thao tác (vẫn xem được, không ghi cược/nộp tịch/sửa mã loto)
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
            <img src={`/api/files/${a.cccd_key}`} alt="Ảnh CCCD" className="mt-3 max-h-64 rounded-lg" />
          </a>
        )}
      </Card>
    </>
  );
}
