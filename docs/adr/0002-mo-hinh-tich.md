# 0002. Mô hình tịch: sổ ghi cược tách khỏi tịch
- Ngày: 2026-12-05 · Trạng thái: Chấp nhận

## Bối cảnh
Prompt gốc mô tả tịch là danh sách người chơi, con, tiền. Chủ dự án làm rõ: phần ghi cược theo người chơi chỉ để tra lại.

## Quyết định
- **Sổ ghi cược** (BetLog): họ tên, SĐT người chơi, con, tiền. Chỉ để tra, không vào tịch và kết toán.
- **Tịch**: đại lý nhập tổng tiền theo từng con trên grid 36 con, kèm ảnh tờ tịch giấy bắt buộc, có tổng tiền và transaction id + QR.
- Tịch đã nộp không sửa, không xoá. Muốn bổ sung thì nộp tịch mới (nộp bù) trong cùng đợt.

## Hệ quả
- Kết toán chỉ đọc các dòng tịch (con, tiền) của tịch đã xác nhận.
- Không đối chiếu tự động giữa sổ ghi cược và tịch.
