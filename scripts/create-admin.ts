// Tạo hoặc đặt lại mật khẩu tài khoản admin.
// Dùng: npm run create-admin -- <username> <password>
// Có CLOUDFLARE_* trong .env.local → ghi lên D1; không có → SQLite local.
import { first, run } from "../lib/db.ts";
import { hashPassword } from "../lib/password.ts";

const [username, password] = process.argv.slice(2);
if (!username || !password || password.length < 8) {
  console.error("Dùng: npm run create-admin -- <username> <password (>= 8 ký tự)>");
  process.exit(1);
}
const hash = await hashPassword(password);
const existing = await first<{ id: number }>("SELECT id FROM users WHERE username = ?", [username.toLowerCase()]);
if (existing) await run("UPDATE users SET password_hash = ?, role = 'admin', active = 1 WHERE id = ?", [hash, existing.id]);
else await run("INSERT INTO users (username, password_hash, role, name) VALUES (?, ?, 'admin', 'Admin')", [username.toLowerCase(), hash]);
console.log(`${existing ? "Đã đặt lại mật khẩu" : "Đã tạo"} admin "${username}"`);
