# 0005. Chốt chi tiết hoa hồng, lợi nhuận và mã loto
- Ngày: 2026-12-05 · Trạng thái: Chấp nhận. Bổ sung cho [0003](0003-hoa-hong.md) và [0004](0004-ma-du-thuong-loto.md).

## Bối cảnh
Chủ dự án trả lời các câu hỏi mở về hoa hồng và mã loto.

## Quyết định
**Mùa gameshow và hoa hồng**
- Gameshow chạy theo **mùa** khoảng 10 ngày. Admin cấu hình ngày bắt đầu và ngày kết thúc.
- Hoa hồng đại lý vẫn tính theo từng đợt (quy tắc ở ADR 0003), cộng dồn cả mùa, và **chỉ trả 1 lần sau khi mùa kết thúc**. Không cộng vào khoản chi trả trúng thưởng của từng đợt.
- Hoa hồng hội xuân = **6% × tổng tiền đại lý nộp tịch cho admin** (tổng tịch đã xác nhận), không có điều kiện.
- **Lợi nhuận admin = tổng doanh thu − (tổng trả thưởng + tổng hoa hồng đại lý + tổng hoa hồng hội xuân).**

**Mã loto**
- Mỗi lần ghi cược tính riêng: số mã = `floor(tiền / 100.000)`, phần dư bỏ, không cộng dồn giữa các lần ghi.
- 5 số khác nhau trong 1–90, xếp tăng dần. Không trùng bộ số trong ngày.
- Xoá hoặc sửa dòng ghi cược → các mã sinh từ dòng đó bị huỷ (sửa số tiền thì sinh lại mã theo số tiền mới).
- **Chống khai khống:** số mã hợp lệ của 1 đại lý trong ngày tối đa bằng `floor(tổng tịch đã xác nhận trong ngày / 100.000)`. Nếu vượt thì huỷ các mã tạo sau cùng. Ví dụ tịch 2,5 triệu → 25 mã; đại lý tạo 30 mã → huỷ 5 mã cuối.
  - Thời điểm cắt: **ngay trước khi admin xổ loto** (sau khi đợt chiều đóng), thay vì sau mỗi lần xác nhận tịch. Nếu cắt ngay sau khi xác nhận tịch buổi sáng thì các mã tạo buổi chiều sẽ bị huỷ oan, vì tịch buổi chiều chưa nộp. Trong ngày, đại lý được xem số mã hợp lệ tạm tính.
  - Mã bị huỷ được đánh dấu `đã huỷ` chứ không xoá khỏi DB, để còn tra lại.
- Xổ: random 20 mã hợp lệ của ngày. Có khoảng 10 giải; admin gán nhãn giải cho từng mã. Hệ thống chỉ lưu mã trúng, đại lý, họ tên, SĐT, giải. Liên hệ trao giải làm offline.
- Đại lý xem được kết quả loto.

## Hệ quả
- Thêm cấu hình mùa (Season) và danh sách chi hoa hồng cuối mùa (dùng lại cơ chế Payout: transaction id + QR + webhook tiền ra).
- Báo cáo có các cột: doanh thu, trả thưởng, HH đại lý, HH hội xuân, lợi nhuận.
