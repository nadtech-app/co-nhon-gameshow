-- Admin tạm khoá thao tác của 1 đại lý (nghi gian lận): vẫn đăng nhập xem được, không ghi cược/nộp tịch/sửa mã loto.
ALTER TABLE users ADD COLUMN paused INTEGER NOT NULL DEFAULT 0;
