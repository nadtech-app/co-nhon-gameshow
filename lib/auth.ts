import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { USER_COLS, type User } from "./data";
import { first } from "./db";
import { homeOf, SESSION_COOKIE, verifySession, type Role } from "./session";

/** Người dùng đang đăng nhập (kiểm lại DB để đại lý bị khoá mất quyền ngay). */
export const getUser = cache(async (): Promise<User | null> => {
  const s = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!s) return null;
  return (await first<User>(`SELECT ${USER_COLS} FROM users WHERE id = ? AND active = 1`, [s.uid])) ?? null;
});

/** Admin + moderator: dùng chung khu /admin; moderator chỉ thấy đại lý được giao (agentScope). */
export const STAFF: Role[] = ["admin", "mod"];

export async function requireUser(role: Role | Role[]): Promise<User> {
  const u = await getUser();
  if (!u) redirect("/login");
  if (![role].flat().includes(u.role)) redirect(homeOf(u.role));
  return u;
}
