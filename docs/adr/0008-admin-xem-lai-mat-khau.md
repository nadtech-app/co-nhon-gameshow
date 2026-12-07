# 0008. Admin xem lại mật khẩu đại lý
- Ngày: 2026-12-07 · Trạng thái: Chấp nhận
## Bối cảnh
Trước đây mật khẩu đại lý chỉ lưu hash và chỉ hiện 1 lần khi bấm "Tạo tài khoản". Chủ dự án muốn admin xem lại được tài khoản đăng nhập (username + mật khẩu) bất cứ lúc nào.
## Quyết định
- Thêm cột `users.password_enc` (migration 0006): mật khẩu mã hoá AES-256-GCM, khoá = SHA-256(`password-enc:` + `SESSION_SECRET`). Đăng nhập vẫn chỉ kiểm `password_hash`.
- Trang chi tiết đại lý (admin) hiện username + mật khẩu giải mã.
## Hệ quả
- Lộ cả DB lẫn `SESSION_SECRET` = lộ mật khẩu mọi đại lý (trước chỉ lộ hash).
- Đổi `SESSION_SECRET` → không xem lại được mật khẩu cũ (hiện "chưa lưu"), bấm Tạo lại.
- Đại lý tạo trước thay đổi này chưa có bản mã hoá: bấm "Tạo lại mật khẩu" để có.
