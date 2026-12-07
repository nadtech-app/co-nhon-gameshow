import { AgentLoginButton } from "@/components/agent-login-button";
import { ExportTable } from "@/components/export-table";
import { btn, Card, Empty, Flash, input, label, param, Title } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { agentsById } from "@/lib/data";
import { all } from "@/lib/db";
import { decryptSecret } from "@/lib/password";
import { createModerator, saveModerator } from "../actions";

/** Admin tạo moderator và giao đại lý (ADR 0010). Mỗi đại lý thuộc tối đa 1 moderator. */
export default async function ModeratorPage({ searchParams }: PageProps<"/admin/moderator">) {
  const u = await requireUser("admin");
  const [mods, agents] = await Promise.all([
    all<{ id: number; username: string; name: string; active: number; has_login: number; password_enc: string | null }>(
      "SELECT id, username, name, active, password_hash != '' AS has_login, password_enc FROM users WHERE role = 'mod' ORDER BY id",
    ),
    agentsById(u),
  ]);
  const agentList = [...agents.values()];
  const modName = new Map(mods.map((m) => [m.id, m.username]));

  return (
    <>
      <Flash ok={await param(searchParams, "ok")} err={await param(searchParams, "err")} />
      <Card>
        <Title icon="fa-user-shield">Tạo moderator</Title>
        <p className="mb-3 text-xs text-slate-500">
          Moderator xem tịch, chi trả, báo cáo, hoa hồng, nhật ký và quản lý tài khoản của các đại lý được giao; xác nhận tịch tay, đánh dấu đã chi, tạm khoá
          đại lý. Không công bố kết quả, xổ loto, đóng phiên, sửa câu thai/cài đặt hay tạo đại lý.
        </p>
        <form action={createModerator} className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className={label}>
              Tên
            </label>
            <input id="name" name="name" required className={input} />
          </div>
          <div>
            <label htmlFor="username" className={label}>
              Username
            </label>
            <input id="username" name="username" required pattern="[a-z0-9_.]{3,30}" title="3–30 ký tự a-z, 0-9, _ ." autoCapitalize="none" className={input} />
          </div>
          <button className={`${btn} sm:col-span-2`}>
            <i className="fa-solid fa-plus" aria-hidden="true" /> Tạo moderator
          </button>
        </form>
      </Card>
      <ExportTable
        sheet="Moderator"
        head={["Username", "Tên", "Trạng thái", "Số đại lý", "Mã đại lý"]}
        rows={mods.map((m) => {
          const mine = agentList.filter((a) => a.moderator_id === m.id);
          return [m.username, m.name, m.active ? "Hoạt động" : "Đã khoá", mine.length, mine.map((a) => a.agent_code).join(", ")];
        })}
      />
      {mods.length ? (
        mods.map((m) => {
          const password = m.password_enc ? decryptSecret(m.password_enc) : null;
          const count = agentList.filter((a) => a.moderator_id === m.id).length;
          return (
            <Card key={m.id}>
              <Title icon="fa-user-shield">
                {m.name} · @{m.username} {!m.active && <span className="ml-1 rounded bg-slate-200 px-1 text-xs">Đã khoá</span>}
              </Title>
              {password && (
                <p className="mb-2 text-sm">
                  Mật khẩu: <b className="select-all font-mono">{password}</b>
                </p>
              )}
              <AgentLoginButton id={m.id} hasLogin={!!m.has_login} />
              <form action={saveModerator} className="mt-3 grid gap-3">
                <input type="hidden" name="id" value={m.id} />
                <div>
                  <label htmlFor={`name-${m.id}`} className={label}>
                    Tên
                  </label>
                  <input id={`name-${m.id}`} name="name" defaultValue={m.name} required className={input} />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="active" defaultChecked={!!m.active} className="h-5 w-5" /> Đang hoạt động (bỏ chọn để khoá đăng nhập)
                </label>
                <details open={count === 0}>
                  <summary className="cursor-pointer text-sm font-semibold text-blue-800">Đại lý được giao ({count})</summary>
                  <div className="mt-2 grid max-h-80 gap-1 overflow-y-auto sm:grid-cols-2">
                    {agentList.map((a) => (
                      <label key={a.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50">
                        <input type="checkbox" name="agent" value={a.id} defaultChecked={a.moderator_id === m.id} className="h-5 w-5 shrink-0" />
                        <span className="min-w-0">
                          <b>{a.agent_code}</b> · {a.name}
                          {a.moderator_id && a.moderator_id !== m.id && (
                            <span className="block text-xs text-amber-700">đang thuộc @{modName.get(a.moderator_id)} — tick để chuyển</span>
                          )}
                        </span>
                      </label>
                    ))}
                  </div>
                </details>
                <button className={btn}>
                  <i className="fa-solid fa-floppy-disk" aria-hidden="true" /> Lưu
                </button>
              </form>
            </Card>
          );
        })
      ) : (
        <Card>
          <Empty>Chưa có moderator</Empty>
        </Card>
      )}
    </>
  );
}
