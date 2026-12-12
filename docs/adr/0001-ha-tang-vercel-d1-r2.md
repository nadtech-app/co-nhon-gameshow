# 0001. Hạ tầng: Vercel + Cloudflare D1 + R2
- Ngày: 2026-12-05 · Trạng thái: Bị thay bởi 0011 (phần hosting Vercel; D1 + R2 giữ nguyên)

## Bối cảnh
Chủ dự án chọn deploy Next.js lên Vercel (có HTTPS cho webhook ngân hàng), dùng Cloudflare D1 làm DB, R2 lưu ảnh (tịch, CCCD). Credential Cloudflare lấy theo env của project nad-company-1.

## Quyết định
- App: Next.js trên Vercel.
- DB: D1, truy cập từ Vercel qua **D1 REST API** (`/accounts/{id}/d1/database/{id}/query`), vì binding D1 chỉ có trong Workers. ORM: Drizzle (có driver `d1-http` cho migrate) hoặc SQL thuần qua fetch. Chốt khi làm T02.
- Ảnh: bucket R2 mới, upload qua API S3-compatible bằng presigned URL.
- Secret (API token, R2 key, khoá webhook) để trong env Vercel, không commit.

## Hệ quả
- Mỗi query là 1 HTTP request tới Cloudflare (thêm khoảng vài chục tới vài trăm ms) và có giới hạn rate. Cần gom query theo batch.
- Không có transaction nhiều bước kiểu ORM. Các bước cần nguyên tử (xác nhận tịch, cấp transaction id) phải viết thành 1 câu lệnh có điều kiện hoặc 1 batch.
- Cần Cloudflare API token có quyền D1 edit (env nad-company-1 chưa có).
- Phương án dự phòng nếu chậm: chạy Next.js trên Cloudflare Workers (OpenNext) để dùng binding D1 trực tiếp. Phải viết ADR mới nếu đổi.
