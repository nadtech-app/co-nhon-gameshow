# 0011. Chuyển hosting từ Vercel sang Cloudflare Workers (OpenNext)
- Ngày: 2026-12-12 · Trạng thái: Chấp nhận. Thay phần hosting của [0001](0001-ha-tang-vercel-d1-r2.md).

## Bối cảnh
Chủ dự án muốn chạy app trên domain riêng `duyna.online` (DNS đã ở Cloudflare) và gom toàn bộ hạ tầng về Cloudflare, cùng chỗ với D1 + R2.

## Quyết định
- Next.js build bằng `@opennextjs/cloudflare`, deploy thành Worker `co-nhon-gameshow` (`wrangler.jsonc`).
- Deploy qua Cloudflare Workers Builds nối repo GitHub: build `npm run cf:build`, deploy `npm run cf:deploy`.
  `@opennextjs/cloudflare` + `wrangler` cài lúc build (`--no-save`) để không phải sửa `package-lock.json` (bước `npm ci` vẫn chạy với lock cũ).
- Bước 1 giữ nguyên code truy cập dữ liệu: D1 qua REST API, R2 qua API S3 (aws4fetch) — đều là `fetch`, chạy được trên Workers. Worker nằm ở account `3f470df8…` (có zone duyna.online), D1/R2 ở account `00b2fecc…` → không dùng binding được; migrate dùng `wrangler.d1.jsonc`.
- Biến không bí mật nằm trong `vars` của `wrangler.jsonc`; secret đặt trên Dashboard/`wrangler secret put`.
- Cần cờ `nodejs_compat` (node:crypto, process.env).

## Hệ quả
- `firebase-admin` (Firestore/FCM) có thể không chạy trên Workers (gRPC). Theo luật ADR 0006 lỗi bị nuốt → app chính vẫn chạy, chỉ mất log/thông báo. Cần kiểm sau deploy; nếu hỏng, đổi sang REST API của Firestore/FCM.
- API key Firebase web đang giới hạn referrer `conhon-gameshow.vercel.app` → phải thêm `duyna.online`.
- Webhook Pay2S / ngân hàng phải đổi URL sang domain mới.
- Giới hạn body Worker 100MB, CPU theo gói; ảnh đã nén ≤ ~1MB ở client nên ổn.
- Project Vercel cũ giữ lại làm dự phòng cho tới khi Workers chạy ổn.
