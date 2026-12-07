import { getUser } from "@/lib/auth";
import { first } from "@/lib/db";
import { readImage } from "@/lib/storage";

// Ảnh tịch/CCCD là dữ liệu riêng tư: admin xem tất cả, moderator xem của đại lý được giao, đại lý chỉ xem ảnh của mình (key = <loại>/<agentId>/...).
export async function GET(_req: Request, ctx: RouteContext<"/api/files/[...key]">) {
  const u = await getUser();
  if (!u) return new Response("Unauthorized", { status: 401 });
  const parts = (await ctx.params).key;
  if (parts.some((p) => p === ".." || p === "")) return new Response("Bad request", { status: 400 });
  const owner = Number(parts[1]);
  const ok =
    u.role === "admin" ||
    owner === u.id ||
    (u.role === "mod" && !!(await first("SELECT 1 AS x FROM users WHERE id = ? AND moderator_id = ?", [owner, u.id])));
  if (!ok) return new Response("Forbidden", { status: 403 });
  const img = await readImage(parts.join("/"));
  if (!img) return new Response("Not found", { status: 404 });
  return new Response(img.body, { headers: { "Content-Type": img.type, "Cache-Control": "private, max-age=3600" } });
}
