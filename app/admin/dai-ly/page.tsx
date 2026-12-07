import Link from "next/link";
import { ExportTable } from "@/components/export-table";
import {
  btn,
  Card,
  Empty,
  Flash,
  input,
  label,
  param,
  Title,
} from "@/components/ui";
import { requireUser, STAFF } from "@/lib/auth";
import { agentsById } from "@/lib/data";
import { createAgent } from "../actions";

export default async function DaiLyPage({
  searchParams,
}: PageProps<"/admin/dai-ly">) {
  const u = await requireUser(STAFF);
  const byId = await agentsById(u);
  const agents = [...byId.values()];
  return (
    <>
      <Flash
        ok={await param(searchParams, "ok")}
        err={await param(searchParams, "err")}
      />
      {u.role === "admin" && <Card>
        <Title icon="fa-user-plus">Tạo đại lý</Title>
        <form action={createAgent} className="grid gap-3 sm:grid-cols-2">
          {[
            ["agent_code", "Mã đại lý (6 số)", "vd 000001"],
            ["name", "Tên đại lý", ""],
            ["phone", "SĐT", ""],
            ["address", "Địa chỉ", ""],
          ].map(([name, text, ph]) => (
            <div key={name}>
              <label htmlFor={name} className={label}>
                {text}
              </label>
              <input
                id={name}
                name={name}
                placeholder={ph}
                required={name === "agent_code" || name === "name"}
                {...(name === "agent_code" && {
                  pattern: "\\d{6}",
                  inputMode: "numeric",
                  maxLength: 6,
                  title: "6 chữ số, vd 000001",
                })}
                autoCapitalize="none"
                className={input}
              />
            </div>
          ))}
          <button className={`${btn} sm:col-span-2`}>
            <i className="fa-solid fa-plus" aria-hidden="true" /> Tạo đại lý
          </button>
        </form>
      </Card>}
      <Card>
        <Title icon="fa-users">Danh sách đại lý ({agents.length})</Title>
        <ExportTable
          sheet="Đại lý"
          head={["Mã ĐL", "Tên", "Tài khoản", "SĐT", "Zalo", "Email", "Địa chỉ", "Ngân hàng", "STK", "Trạng thái"]}
          rows={agents.map((a) => [a.agent_code, a.name, a.username.startsWith("_") ? "" : a.username, a.phone, a.zalo, a.email, a.address, a.bank_name, a.account_no, !a.active ? "Đã khoá" : a.paused ? "Tạm khoá" : "Hoạt động"])}
        />
        {agents.length ? (
          <ul className="divide-y divide-slate-100 text-sm">
            {agents.map((a) => (
              <li key={a.id}>
                <Link
                  href={`/admin/dai-ly/${a.id}`}
                  className="flex items-center justify-between gap-2 py-2"
                >
                  <span className="min-w-0">
                    <b>{a.agent_code}</b> · {a.name}{" "}
                    <span className="text-slate-500">
                      {a.username.startsWith("_")
                        ? "chưa có tài khoản"
                        : `@${a.username}`}
                    </span>
                    {!a.active && (
                      <span className="ml-1 rounded bg-slate-200 px-1 text-xs">
                        Đã khoá
                      </span>
                    )}
                    {!!a.paused && (
                      <span className="ml-1 rounded bg-red-100 px-1 text-xs text-red-800">
                        Tạm khoá
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 text-right text-xs text-slate-500">
                    {a.account_no
                      ? `${a.bank_name} ${a.account_no}`
                      : "chưa có STK"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Chưa có đại lý</Empty>
        )}
      </Card>
    </>
  );
}
