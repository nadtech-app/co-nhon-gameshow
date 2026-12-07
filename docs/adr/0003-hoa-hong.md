# 0003. Hoa hồng đại lý 10% và hội xuân 6%
- Ngày: 2026-12-05 · Trạng thái: Chấp nhận — điều kiện ≥ 20 con bị thay bởi 0009 (≥ 21 con) (một số điểm còn chờ chốt, xem "Câu hỏi mở" trong SPEC)

## Bối cảnh
Chủ dự án yêu cầu báo cáo doanh thu có thêm cột hoa hồng đại lý (10%) và hoa hồng hội xuân (6%). Hoa hồng đại lý có điều kiện.

## Quyết định
Hoa hồng đại lý tính **theo từng đại lý × từng đợt**, trên các tịch **đã xác nhận** của đợt đó. Tịch nộp bù được cộng dồn theo con.
1. **Điều kiện đủ con:** số con có tiền cược > 0 phải **≥ 20/36**. Nếu ít hơn (ví dụ 19/36) thì hoa hồng đợt đó = 0.
2. **Mức sàn A** = tổng tiền nhỏ nhất trong các con có cược.
3. **Con được tính hoa hồng:** tiền con ≤ A × 100 / 15. So sánh bằng số nguyên `tiền × 15 ≤ A × 100` để tránh lệch do làm tròn.
4. Hoa hồng đại lý = 10% × tổng tiền các con được tính (làm tròn xuống đến đồng). Các con vượt ngưỡng có hoa hồng = 0.
5. Hoa hồng hội xuân = 6% (cơ sở tính: xem câu hỏi mở).

Ví dụ: con nhỏ nhất 10.000đ → ngưỡng 66.666,67đ. Con 50.000đ được tính hoa hồng 5.000đ. Con 100.000đ được 0.

## Hệ quả
- Cần 1 hàm thuần tính hoa hồng, có test các trường hợp: 19 con, 20 con, ngưỡng biên, nộp bù cộng dồn.
- Báo cáo doanh thu có thêm 2 cột hoa hồng. Công thức lợi nhuận đổi theo.
