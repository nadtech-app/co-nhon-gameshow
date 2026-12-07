# 0009. Hoa hồng đại lý cần ≥ 21 con
- Ngày: 2026-12-07 · Trạng thái: Chấp nhận

## Bối cảnh
ADR 0003 cho hoa hồng khi đợt có ≥ 20/36 con có cược. Chủ dự án chốt lại: nộp tịch **từ 20 con trở xuống** thì không được hoa hồng.

## Quyết định
Điều kiện đủ con đổi thành **≥ 21/36** (`MIN_ANIMALS_FOR_COMMISSION = 21`). Các quy tắc khác của ADR 0003/0005 giữ nguyên. Form nộp tịch hiện cảnh báo khi số con ≤ 20.

## Hệ quả
- Báo cáo và danh sách chi hoa hồng tính lại theo ngưỡng mới cho mọi đợt (kể cả đợt cũ), vì hoa hồng được tính từ tịch khi xuất.
- Khoản chi hoa hồng đã lưu trước đó (nếu có) không tự đổi.
