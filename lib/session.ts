// Cookie phiên ký HMAC bằng Web Crypto: dùng được cả trong proxy lẫn server.
export type Role = "admin" | "mod" | "agent";

/** Trang chủ theo vai trò: moderator dùng khu /admin nhưng không có trang Tổng quan. */
export const homeOf = (role: Role) => (role === "agent" ? "/dai-ly" : role === "mod" ? "/admin/tich" : "/admin");
export type Session = { uid: number; role: Role; exp: number };

export const SESSION_COOKIE = "cn_session";
export const SESSION_DAYS = 14;

const enc = new TextEncoder();

async function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET thiếu hoặc ngắn hơn 32 ký tự");
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);
}

function toB64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(str: string): Uint8Array<ArrayBuffer> {
  const s = atob(str.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

export async function signSession(s: Session): Promise<string> {
  const body = toB64url(enc.encode(JSON.stringify(s)));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await key(), enc.encode(body)));
  return `${body}.${toB64url(sig)}`;
}

export async function verifySession(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await key(), fromB64url(sig), enc.encode(body));
    if (!ok) return null;
    const s = JSON.parse(new TextDecoder().decode(fromB64url(body))) as Session;
    return s.exp > Date.now() ? s : null;
  } catch {
    return null;
  }
}
