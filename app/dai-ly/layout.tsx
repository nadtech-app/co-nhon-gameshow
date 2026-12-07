import { ExportButton } from "@/components/export-button";
import { NavLink } from "@/components/nav-link";
import { TetDeco, tetBg } from "@/components/ui";
import { PushRegister } from "@/components/push-register";
import { requireUser } from "@/lib/auth";
import { agentSession } from "@/lib/data";
import { SLOT_LABEL } from "@/lib/time";
import { logout } from "../login/actions";

export default async function AgentLayout({
  children,
}: LayoutProps<"/dai-ly">) {
  const u = await requireUser("agent");
  const { open, blocked } = await agentSession(u);
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col pb-20">
      <header className={`sticky top-0 z-10 overflow-hidden px-4 py-3 ${tetBg}`}>
        <TetDeco />
        <p className="mb-1 text-center text-xs font-semibold uppercase tracking-widest text-amber-100">
          Cổ Nhơn Bồng Sơn · <span className="font-extrabold text-amber-300">Tết Đinh Mùi</span>
        </p>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-amber-100">{u.agent_code}</p>
            <p className="font-semibold text-amber-300">{u.name}</p>
          </div>
          <div className="flex items-center">
            <ExportButton className="flex items-center gap-1 rounded-lg p-2 text-xs text-amber-100" />
            <PushRegister />
            <form action={logout}>
              <button
                className="rounded-lg p-2 text-amber-100"
                aria-label="Đăng xuất"
              >
                <i
                  className="fa-solid fa-right-from-bracket"
                  aria-hidden="true"
                />
              </button>
            </form>
          </div>
        </div>
        <p
          className={`mt-2 rounded-lg px-2 py-1 text-xs font-medium ${open ? "bg-green-500/20 text-green-100" : "bg-red-500/20 text-red-100"}`}
        >
          <i
            className={`fa-solid ${open ? "fa-lock-open" : "fa-lock"} mr-1`}
            aria-hidden="true"
          />
          {open
            ? `Đang bán đợt ${SLOT_LABEL[open.slot]} (${open.start}–${open.end})`
            : `${blocked ?? "Ngoài giờ bán"} — chỉ xem lịch sử, kết quả`}
        </p>
      </header>
      <main className="flex-1 space-y-4 p-4">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-10 mx-auto flex max-w-lg border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]">
        <NavLink variant="bottom" href="/dai-ly" icon="fa-house" exact>
          Trang chủ
        </NavLink>
        <NavLink
          variant="bottom"
          href="/dai-ly/ghi-cuoc"
          icon="fa-pen-to-square"
        >
          Mua
        </NavLink>
        <NavLink
          variant="bottom"
          href="/dai-ly/nop-tich"
          icon="fa-file-invoice-dollar"
        >
          Nộp tịch
        </NavLink>
        <NavLink
          variant="bottom"
          href="/dai-ly/lich-su"
          icon="fa-clock-rotate-left"
        >
          Lịch sử
        </NavLink>
        <NavLink variant="bottom" href="/dai-ly/ho-so" icon="fa-user">
          Hồ sơ
        </NavLink>
      </nav>
    </div>
  );
}
