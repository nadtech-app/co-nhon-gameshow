# TASKS — Danh sách việc
> Mỗi task nhỏ, làm xong trong 1 phiên, kiểm tra độc lập được. Xong thì đánh `[x]` và ghi mã commit.

## Đang làm
- [ ] T24 Firebase log + FCM ([ADR 0006](adr/0006-firebase-log-va-thong-bao.md)): code xong, lint/build/test qua, đã thử ghi + onSnapshot Firestore thật và gọi FCM từ server. Đã kiểm trên production: log 3 loại lên Nhật ký realtime; token admin lưu Firestore khi đăng nhập; FCM gửi tới máy admin. **Còn:** xác nhận thông báo hiện trên máy đại lý (`npm run push-test`).

## Chờ làm
- [ ] T24 Deploy Cloudflare Workers ([ADR 0011](adr/0011-cloudflare-workers-opennext.md)) lên duyna.online: build OpenNext trên Workers Builds, đặt secret, gắn domain, kiểm đăng nhập/ghi cược/ảnh/webhook, Firebase.
- [ ] T22 Adapter Pay2S ([ADR 0007](adr/0007-pay2s-webhook.md)): code + test xong (`/api/webhooks/pay2s`). **Còn:** tạo Hook trên Pay2S, đặt `PAY2S_WEBHOOK_TOKEN` trên Vercel, giao dịch thật 1.000đ vào/ra được khớp (xác nhận `transferType` tiền ra).

## Cần chủ dự án quyết định (chặn task)

## Để sau
- Nhập nội dung 50 câu thai (admin).
- Upload giấy phép tổ chức.

## Đã xong
- [x] T28 Moderator ([ADR 0010](adr/0010-moderator.md)): role `mod`, `users.moderator_id` (migration `0007_moderator.sql`), trang `/admin/moderator`, lọc `agentScope` ở trang + action, FCM nộp tịch tới moderator. **Còn:** chạy `npm run db:migrate` trên D1 trước khi deploy. — 2026-12-07
- [x] T27 Xuất Excel mọi trang có dữ liệu: nút chung ở layout admin/đại lý (`components/export-button.tsx`, tự ẩn khi trang không có bảng), mỗi trang thêm `ExportTable` ẩn theo dữ liệu đang hiển thị. — 2026-12-07
- [x] T26 Chi tiết hoa hồng từng đại lý `/admin/hoa-hong/[id]`: theo ngày → phiên → từng con (tiền mua, % HH, tiền HH), tổng phiên/ngày/cả mùa, xuất Excel (mỗi đại lý 1 file). — 2026-12-07
- [x] T25 Đóng phiên khẩn cấp (setting `sessions_closed`, nút ở `/admin`) + tạm khoá thao tác đại lý (cột `users.paused`, migration `0002_pause.sql`). Chặn ở server action + ẩn form. Test trong `lib/data.test.ts`. Đã migrate D1. — 2026-12-07
- [x] T23 Deploy Vercel: https://conhon-gameshow.vercel.app (`conhon.vercel.app` đã có người dùng). Đủ env (D1 token, R2, Firebase). Admin `admin@gmail.com` đã tạo trên D1. Kiểm trên production: đăng nhập admin, tạo đại lý + sinh tài khoản, đại lý đăng nhập/ghi cược/sửa mã/xoá cược. — 2026-12-07
- [x] T02 Hạ tầng Cloudflare. **Đã tạo** (2026-12-05, vùng APAC): D1 `co-nhon-gameshow` (id `d4aef257-fa34-4537-9f04-fabe898bac96`), bucket R2 `co-nhon-gameshow`. Còn: tạo API token quyền D1 edit cho Vercel; key S3 cho R2 (dùng `R2_*` của nad-company-1 nếu cùng account, không thì tạo mới); ghi vào `.env.local` + `.env.example` (không commit secret). Kiểm: query `SELECT 1` qua D1 REST API và upload/đọc 1 file R2 từ local. — 2026-12-05
- [x] T03 Schema + migration D1: User(admin/agent), AgentProfile, Animal, SessionOverride(mốc giờ theo ngày), Draw(kết quả đợt), BetLog, Tich, TichLine, BankTxn(log webhook thô), Payout, CauThai, CauThaiAssign(đợt → câu), Setting(STK admin). Kiểm: migrate chạy trên D1. — 2026-12-05
- [x] T04 Seed: 36 con theo [con-vat.md](con-vat.md), 50 câu thai trống, 1 admin. Kiểm: đếm đủ 36 + 50. — 2026-12-05
- [x] T05 Đăng nhập username/password (hash), phân quyền admin/agent, đại lý chỉ xem dữ liệu mình. Kiểm: agent gọi route admin → 403. — 2026-12-05
- [x] T06 Hàm `getSession(now)` (đợt đang mở / đợt kế, mặc định + override theo ngày, giờ VN) + test biên 08:29/08:30/13:30/13:31/qua ngày. Kiểm: `npm test`. — 2026-12-05
- [x] T07 Chặn đại lý ghi cược/nộp tịch ngoài giờ (middleware + server action). Lịch sử, kết quả, chi trả vẫn xem được. Kiểm: giả lập giờ → bị chặn đúng chỗ. — 2026-12-05
- [x] T08 Admin: CRUD đại lý (mã, username, password, thông tin) + cấu hình STK admin nhận tiền + ngày bắt đầu/kết thúc mùa. Kiểm: tạo A001 rồi đăng nhập được. — 2026-12-05
- [x] T09 Đại lý: trang hồ sơ (Zalo, SĐT, email, dropdown ngân hàng theo danh sách VietQR, STK, địa chỉ, ảnh CCCD lên R2). Kiểm: không nhập tay được tên ngân hàng. — 2026-12-05
- [x] T10 Admin: sửa mốc giờ đợt theo ngày. Kiểm: override làm đổi kết quả `getSession`. — 2026-12-05
- [x] T11 Đại lý: sổ ghi cược (họ tên, SĐT, con, tiền), chỉ log, có tra cứu. Kiểm: ghi rồi tìm lại theo SĐT. — 2026-12-05
- [x] T11b Mã loto ([ADR 0005](adr/0005-chot-hoa-hong-loto.md)): mỗi dòng ghi cược sinh `floor(tiền/100K)` mã, 5 số khác nhau 1–90 tăng dần, không trùng trong ngày (crypto); xoá/sửa dòng → huỷ/sinh lại mã; đại lý sửa họ tên/SĐT cả ngày, khoá sau khi xổ; hiện số mã hợp lệ tạm tính. Kiểm: test số mã, không trùng, huỷ theo dòng, mã ngày cũ không sửa được. — 2026-12-05
- [x] T12 Đại lý nộp tịch mobile: grid 36 con → nhập tiền từng con → tổng → ảnh bắt buộc (R2) → sinh transaction id 6 số duy nhất → QR VietQR tới STK admin. Bất biến, nộp bù = tịch mới. Kiểm: màn 375px; test id không trùng; QR quét ra đúng tiền + nội dung. — 2026-12-05
- [x] T13 Hàm khớp giao dịch chung (hướng vào/ra, số tiền + transaction id, idempotent, UPDATE có điều kiện) + test. Route webhook có xác thực, lưu log thô, adapter đầu tiên = payload giả lập. Kiểm: test đúng / sai tiền / gửi trùng. — 2026-12-05
- [x] T14 Admin: danh sách tịch theo đợt, xem ảnh, nút "Xác nhận tịch" bằng tay (ghi người + giờ). Kiểm: tịch chờ → đã xác nhận. — 2026-12-05
- [x] T15 Admin công bố con trúng (grid, chỉ sau khi đợt đóng, 1 kết quả/đợt). Kiểm: công bố lần 2 bị chặn. — 2026-12-05
- [x] T16 Câu thai: trang sửa 50 câu; gán câu cho đợt (ngày + buổi), gán trước được; đại lý chỉ thấy khi đợt trước đã công bố. Kiểm: test logic hiện/ẩn. — 2026-12-05
- [x] T17 Kết toán: hàm thuần (tịch đã xác nhận, ×28, con 5 ×68) → tiền chi theo đại lý; tạo Payout có transaction id. Kiểm: kịch bản A001 10.000đ con 1 → 280.000đ. — 2026-12-05
- [x] T17b Hoa hồng: hàm thuần theo ADR 0003 + 0005 (≥ 20 con, A = con nhỏ nhất, ngưỡng `ceil(A×100/15000)×1000`, 10%, cộng dồn cả mùa; hội xuân 6% × doanh thu; lợi nhuận = doanh thu − (trả thưởng + HH đại lý + HH hội xuân)) + test: 19 con, 20 con, biên ngưỡng (A=10K → con 67K được, 67.001đ không), nộp bù cộng dồn, tịch chưa xác nhận bị loại. Kiểm: `npm test`. — 2026-12-05
- [x] T18 PDF in chi trả (tên, mã đại lý, con, tiền đặt, tiền trúng, tổng, QR VietQR tới STK đại lý) + nút đánh dấu "đã chi" bằng tay. Kiểm: PDF mở được, QR quét đúng. — 2026-12-05
- [x] T19 Webhook tiền ra → Payout "đã chi" (dùng hàm T13). Kiểm: test payload giả lập. — 2026-12-05
- [x] T20 Đại lý: xem lịch sử tịch, kết quả các đợt, tiền được chi. Kiểm: ngoài giờ vẫn xem được. — 2026-12-05
- [x] T20b Admin xổ loto: trước khi xổ, cắt mã vượt quota theo từng đại lý (`floor(tịch đã xác nhận trong ngày/100K)`, huỷ mã tạo sau cùng); random 20 mã hợp lệ (crypto, lưu log, 1 lần/ngày); gán giải; lưu mã trúng + đại lý + họ tên + SĐT + giải; đại lý xem kết quả. Kiểm: test ví dụ 2,5 triệu/30 mã → còn 25; chọn đúng 20 mã khác nhau của ngày. — 2026-12-05
- [x] T21a Chi hoa hồng cuối mùa: danh sách HH theo đại lý + PDF + QR + transaction id, webhook tiền ra → "đã chi" (dùng lại T18/T19). Kiểm: chỉ mở sau ngày kết thúc mùa. — 2026-12-05
- [x] T21 Báo cáo doanh thu/lợi nhuận (1 trang): lọc đại lý (1/tất cả), con (1/tất cả), khoảng ngày + buổi; 3 dạng (từng đại lý, toàn bộ, theo con); doanh thu = tịch đã xác nhận; cột hoa hồng đại lý 10% + hội xuân 6% (dùng T17b); cột trả thưởng + lợi nhuận = doanh thu − (trả thưởng + HH đại lý + HH hội xuân); xuất Excel. Kiểm: test số liệu với dữ liệu mẫu. — 2026-12-05
- [x] T01 Khởi tạo Next.js (App Router, TS, Tailwind) + Font Awesome CDN + vitest. Kiểm: `npm run lint && npm run build && npm test` qua. — 2026-12-05, chưa commit (chưa có git)
