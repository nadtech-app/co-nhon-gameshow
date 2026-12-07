import { homeOf } from "@/lib/session";
import { redirect } from "next/navigation";
import { LoginButton } from "@/components/login-button";
import { Flash, input, label, param } from "@/components/ui";
import { getUser } from "@/lib/auth";
import { login } from "./actions";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const u = await getUser();
  if (u) redirect(homeOf(u.role));
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center p-5">
      <div className="mb-6 text-center">
        <i className="fa-solid fa-dragon text-4xl text-blue-900" aria-hidden="true" />
        <h1 className="mt-2 text-2xl font-bold text-blue-900">Cổ Nhơn</h1>
        <p className="text-sm text-slate-500">Đăng nhập dành cho admin và đại lý</p>
      </div>
      <Flash err={await param(searchParams, "err")} />
      <form action={login} className="space-y-3">
        <div>
          <label htmlFor="username" className={label}>
            Tên đăng nhập
          </label>
          <input id="username" name="username" autoComplete="username" autoCapitalize="none" required className={input} />
        </div>
        <div>
          <label htmlFor="password" className={label}>
            Mật khẩu
          </label>
          <input id="password" name="password" type="password" autoComplete="current-password" required className={input} />
        </div>
        <LoginButton />
      </form>
    </main>
  );
}
