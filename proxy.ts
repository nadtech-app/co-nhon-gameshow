import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

// Chặn sớm người chưa đăng nhập / sai vai trò. Kiểm quyền thật vẫn nằm ở requireUser và từng server action.
export async function proxy(req: NextRequest) {
  const s = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  const isAdminPath = req.nextUrl.pathname.startsWith("/admin");
  if (!s) return NextResponse.redirect(new URL("/login", req.url));
  if (isAdminPath && s.role !== "admin") return NextResponse.redirect(new URL("/dai-ly", req.url));
  if (!isAdminPath && s.role !== "agent") return NextResponse.redirect(new URL("/admin", req.url));
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/dai-ly/:path*"] };
