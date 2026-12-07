import fs from "node:fs/promises";
import path from "node:path";
import { AwsClient } from "aws4fetch";

// R2 qua API S3. Không cấu hình R2 → lưu vào .data/uploads (chỉ dùng khi dev).
function r2() {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME } = process.env;
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME) return null;
  return {
    client: new AwsClient({ accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY, service: "s3", region: "auto" }),
    base: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${R2_BUCKET_NAME}`,
  };
}

const localPath = (key: string) => path.join(process.cwd(), ".data/uploads", key);

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 4 * 1024 * 1024;

/** Lưu ảnh, trả về key. Key bắt đầu bằng `<loại>/<agentId>/` để kiểm quyền khi đọc. */
export async function saveImage(kind: "tich" | "cccd", agentId: number, file: File): Promise<string> {
  if (!ALLOWED.has(file.type)) throw new Error("Tệp này không phải ảnh. Bạn chụp lại hoặc chọn ảnh khác nhé");
  if (file.size === 0 || file.size > MAX_BYTES) throw new Error("Ảnh bị lỗi hoặc quá nặng. Bạn chụp lại giúp nhé");
  const ext = file.type.split("/")[1];
  const key = `${kind}/${agentId}/${crypto.randomUUID()}.${ext}`;
  const body = await file.arrayBuffer();
  const c = r2();
  if (!c) {
    await fs.mkdir(path.dirname(localPath(key)), { recursive: true });
    await fs.writeFile(localPath(key), Buffer.from(body));
    return key;
  }
  // Ký rồi fetch với body gốc: aws4fetch.fetch bọc body thành stream → gửi chunked, R2 trả 411 (thiếu Content-Length).
  const signed = await c.client.sign(`${c.base}/${key}`, { method: "PUT", body, headers: { "Content-Type": file.type } });
  const res = await fetch(signed.url, { method: "PUT", headers: signed.headers, body });
  if (!res.ok) throw new Error(`Chưa gửi được ảnh, bạn thử lại giúp nhé (lỗi ${res.status})`);
  return key;
}

export async function readImage(key: string): Promise<{ body: ArrayBuffer; type: string } | null> {
  const type = `image/${key.split(".").pop() === "jpg" ? "jpeg" : key.split(".").pop()}`;
  const c = r2();
  if (!c) {
    try {
      const buf = await fs.readFile(localPath(key));
      return { body: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer, type };
    } catch {
      return null;
    }
  }
  const res = await c.client.fetch(`${c.base}/${key}`);
  if (!res.ok) return null;
  return { body: await res.arrayBuffer(), type: res.headers.get("Content-Type") ?? type };
}
