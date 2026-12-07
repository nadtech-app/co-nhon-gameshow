"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { first } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { PUSH_COOKIE, removeToken } from "@/lib/push";
import { homeOf, SESSION_COOKIE, SESSION_DAYS, signSession, type Role } from "@/lib/session";

export async function login(form: FormData) {
  const username = String(form.get("username") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const u = await first<{ id: number; role: Role; password_hash: string; active: number }>(
    "SELECT id, role, password_hash, active FROM users WHERE username = ?",
    [username],
  );
  // shortcut: chưa giới hạn số lần thử sai; thêm rate-limit nếu mở app ra ngoài nhóm nội bộ.
  if (!u || !u.active || !(await verifyPassword(password, u.password_hash))) {
    redirect(`/login?err=${encodeURIComponent("Tên đăng nhập hoặc mật khẩu chưa đúng. Bạn kiểm tra lại giúp nhé")}`);
  }
  const exp = Date.now() + SESSION_DAYS * 86400_000;
  (await cookies()).set(SESSION_COOKIE, await signSession({ uid: u.id, role: u.role, exp }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(exp),
  });
  redirect(homeOf(u.role));
}

export async function logout() {
  const jar = await cookies();
  const token = jar.get(PUSH_COOKIE)?.value;
  if (token) await removeToken(token);
  jar.delete(PUSH_COOKIE);
  jar.delete(SESSION_COOKIE);
  redirect("/login");
}
