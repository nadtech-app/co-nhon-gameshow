import { ExportButton } from "@/components/export-button";
import { btn } from "@/components/ui";
import { NavLink } from "@/components/nav-link";
import { AdminSidebar } from "@/components/admin-sidebar";
import { PushRegister } from "@/components/push-register";
import { requireUser } from "@/lib/auth";
import { logout } from "../login/actions";

const LINKS: [string, string, string][] = [
  ["/admin", "fa-gauge", "Tổng quan"],
  ["/admin/tich", "fa-file-invoice-dollar", "Tịch"],
  ["/admin/ket-qua", "fa-trophy", "Kết quả"],
  ["/admin/chi-tra", "fa-money-bill-transfer", "Chi trả"],
  ["/admin/loto", "fa-ticket", "Loto"],
  ["/admin/bao-cao", "fa-chart-column", "Báo cáo"],
  ["/admin/hoa-hong", "fa-percent", "Hoa hồng"],
  ["/admin/nhat-ky", "fa-satellite-dish", "Nhật ký"],
  ["/admin/dai-ly", "fa-users", "Đại lý"],
  ["/admin/cau-thai", "fa-scroll", "Câu thai"],
  ["/admin/cai-dat", "fa-gear", "Cài đặt"],
];

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const u = await requireUser("admin");
  return (
    <div className="flex flex-1 flex-col">
      <AdminSidebar
        links={LINKS.map(([href, icon, text]) => (
          <NavLink
            key={href}
            variant="side"
            href={href}
            icon={icon}
            exact={href === "/admin"}
          >
            {text}
          </NavLink>
        ))}
        actions={
          <form
            action={logout}
            className="flex items-center gap-2 text-sm text-blue-100"
          >
            {u.name}
            <PushRegister />
            <button className="rounded-lg p-2" aria-label="Đăng xuất">
              <i
                className="fa-solid fa-right-from-bracket"
                aria-hidden="true"
              />
            </button>
          </form>
        }
      />
      <main className="min-w-0 max-w-5xl flex-1 md:ml-60 print:ml-0 space-y-4 p-4 print:max-w-none print:p-0">
        <div className="flex justify-end empty:hidden print:hidden">
          <ExportButton className={btn} />
        </div>
        {children}
      </main>
    </div>
  );
}
