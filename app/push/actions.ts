"use server";

import { getUser } from "@/lib/auth";
import { saveToken } from "@/lib/push";

/** Lưu FCM token của thiết bị đang đăng nhập. Lỗi chỉ trả false, không ảnh hưởng trang. */
export async function savePushToken(token: string): Promise<boolean> {
  const u = await getUser();
  if (!u || typeof token !== "string" || token.length < 20 || token.length > 4096) return false;
  try {
    return await saveToken(u, token);
  } catch (e) {
    console.error("[push] lưu token lỗi", e);
    return false;
  }
}
