import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { USER_COLS, type User } from "./data";
import { first } from "./db";
import { SESSION_COOKIE, verifySession, type Role } from "./session";

/** Người dùng đang đăng nhập (kiểm lại DB để đại lý bị khoá mất quyền ngay). */
export const getUser = cache(async (): Promise<User | null> => {
  const s = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!s) return null;
  return (await first<User>(`SELECT ${USER_COLS} FROM users WHERE id = ? AND active = 1`, [s.uid])) ?? null;
});

export async function requireUser(role: Role): Promise<User> {
  const u = await getUser();
  if (!u) redirect("/login");
  if (u.role !== role) redirect(u.role === "admin" ? "/admin" : "/dai-ly");
  return u;
}
