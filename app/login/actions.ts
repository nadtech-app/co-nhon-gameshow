"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { first, run } from "@/lib/db";
import { encryptSecret, hashPassword, verifyPassword } from "@/lib/password";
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

/** Đại lý / moderator tự đổi mật khẩu. Cập nhật cả bản mã hoá để admin vẫn xem lại đúng mật khẩu mới (ADR 0008). */
export async function changePassword(form: FormData) {
  const u = await requireUser(["agent", "mod"]);
  const back = u.role === "agent" ? "/dai-ly/ho-so" : "/admin/mat-khau";
  const to = (msg: Record<string, string>) => redirect(`${back}?${new URLSearchParams({ ...msg, sec: "pw" })}#mat-khau`);
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  if (next.length < 6) to({ err: "Mật khẩu mới cần ít nhất 6 ký tự" });
  if (next !== String(form.get("confirm") ?? "")) to({ err: "Hai lần nhập mật khẩu mới chưa giống nhau" });
  const row = await first<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", [u.id]);
  if (!row || !(await verifyPassword(current, row.password_hash))) to({ err: "Mật khẩu hiện tại chưa đúng" });
  await run("UPDATE users SET password_hash = ?, password_enc = ? WHERE id = ?", [await hashPassword(next), encryptSecret(next), u.id]);
  to({ ok: "Đã đổi mật khẩu. Lần sau đăng nhập dùng mật khẩu mới nhé" });
}
