# 0010. Vai trò Moderator quản lý một nhóm đại lý
- Ngày: 2026-12-07 · Trạng thái: Chấp nhận

## Bối cảnh
Chủ dự án cần thêm cấp **moderator**: quyền gần admin nhưng chỉ với các đại lý admin giao (mỗi moderator khoảng 20–30 đại lý, có thể vài chục).

## Quyết định
- Vai trò mới `mod` (`users.role`), đại lý có cột `users.moderator_id`: **mỗi đại lý thuộc tối đa 1 moderator**. Migration `0007_moderator.sql` dựng lại bảng `users` để nới CHECK của role.
- Admin tạo moderator (tên + username), bấm nút sinh mật khẩu giống đại lý (xem lại được, ADR 0008), giao/bỏ đại lý bằng danh sách tick ở `/admin/moderator`, khoá được tài khoản moderator.
- Moderator dùng chung khu `/admin`, trang mặc định `/admin/tich`. Chỉ thấy dữ liệu của đại lý được giao: Tịch, Chi trả (+ trang in), Báo cáo, Hoa hồng (+ chi tiết), Nhật ký realtime, Đại lý (+ chi tiết), ảnh tịch/CCCD.
- Moderator được: xác nhận tịch tay, đánh dấu đã chi, tính lại chi trả của đợt, tạm khoá/sửa thông tin/đặt lại mật khẩu đại lý của mình.
- **Chỉ admin:** tổng quan, công bố kết quả, xổ loto, đóng phiên khẩn cấp, câu thai, cài đặt (mùa, STK, giờ), tạo đại lý, chốt danh sách chi hoa hồng, xoá dòng nhật ký, giao dịch ngân hàng chưa khớp, quản lý moderator.
- Thông báo FCM khi đại lý nộp tịch gửi tới admin **và** moderator quản lý đại lý đó.
- Lọc phạm vi bằng 1 hàm `agentScope(user)` trong `lib/data.ts` (thêm điều kiện SQL `agent_id IN (đại lý của mod)`); mọi server action của moderator đều kèm điều kiện này.

## Hệ quả
- `confirmed_by` / `paid_by` ghi `mod:<id>` khi moderator thao tác.
- "Tính lại chi trả" tính lại cả đợt (mọi đại lý) nhưng kết quả xác định từ tịch đã xác nhận, nên cho moderator bấm.
- Chạy `npm run db:migrate` (0007) trên D1 trước khi deploy.
