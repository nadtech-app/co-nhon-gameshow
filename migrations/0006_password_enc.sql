-- Mật khẩu đại lý mã hoá AES-GCM (khoá từ SESSION_SECRET) để admin xem lại (ADR 0008). Đăng nhập vẫn dùng password_hash.
ALTER TABLE users ADD COLUMN password_enc TEXT;
