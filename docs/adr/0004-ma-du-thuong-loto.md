# 0004. Mã dự thưởng loto theo ngày
- Ngày: 2026-12-05 · Trạng thái: Chấp nhận (một số điểm còn chờ chốt, xem "Câu hỏi mở" trong SPEC)

## Bối cảnh
Chủ dự án thêm chương trình dự thưởng loto: cứ mỗi 100K tiền cược mà đại lý ghi trong sổ ghi cược thì sinh 1 mã loto. Mỗi tối admin xổ để chọn mã trúng.

## Quyết định
- **Sinh mã:** khi đại lý ghi cược vào sổ (BetLog), mỗi 100.000đ sinh 1 mã. Mã gồm 5 số trong khoảng 1–90 (ví dụ `1-22-15-46-90`), **duy nhất trong ngày**, sinh bằng bộ random an toàn (crypto).
- **Gắn người:** mỗi mã gắn với 1 họ tên + SĐT người mua. Một người có thể có nhiều mã.
- **Sửa thông tin:** đại lý sửa họ tên/SĐT của mã bất cứ lúc nào trong ngày, **không** bị khoá theo khung giờ đợt. Đây là ngoại lệ của quy tắc khoá ngoài giờ.
- **Hết hạn:** qua ngày hôm sau (giờ VN), mã không còn giá trị dự thưởng.
- **Xổ loto** (admin, khoảng 20h–21h): bấm nút → random chọn 20 mã trong các mã của ngày đó. Admin gán giải cho từng mã trúng (giải nhất, …, giải 5).
- Mã loto không ảnh hưởng tịch, kết toán hay hoa hồng.

## Hệ quả
- Thêm bảng LotoCode (ngày, đại lý, BetLog nguồn, 5 số, họ tên, SĐT, giải) và LotoDraw (ngày, thời điểm xổ, người xổ, seed/log).
- Phải chặn sửa thông tin mã sau khi xổ. Nếu không, đại lý có thể đổi tên người nhận của mã đã trúng.
- Mã sinh từ sổ ghi cược, mà sổ này chưa được đối chiếu tiền (ADR 0002). Đại lý có thể khai khống để có thêm mã (xem câu hỏi mở).
