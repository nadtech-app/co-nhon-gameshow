# 0006. Firebase: log hoạt động đại lý (Firestore) và thông báo đẩy (FCM)
- Ngày: 2026-12-07 · Trạng thái: Chấp nhận. Bổ sung cho [0001](0001-ha-tang-vercel-d1-r2.md) (D1 vẫn là nguồn dữ liệu chính).

## Bối cảnh
Chủ dự án muốn admin xem realtime hoạt động bán cược của đại lý và nhận thông báo khi đại lý nộp tịch; đại lý nhận thông báo khi đã được chuyển khoản. Yêu cầu bắt buộc: Firebase lỗi thì mọi chức năng khác vẫn chạy bình thường.

## Quyết định
- Project Firebase `co-nhon-gameshow`, Firestore vùng `asia-southeast1`, gói Spark (miễn phí).
- **Log đại lý:** bản sao (D1 vẫn là gốc). Collection `agent_logs`, **1 document / đại lý / ngày** (`{ngày}_{mã đại lý}`), mảng `events`: bán cược (kèm các mã loto sinh ra), xoá dòng ghi cược (kèm mã bị huỷ), sửa tên/SĐT trên mã. Không ghi bước nộp tịch.
- **Trang admin "Nhật ký":** server nghe Firestore (`onSnapshot`) và đẩy xuống trình duyệt qua SSE. Không dùng Firebase SDK/Auth trên trình duyệt (Identity Platform cần bật billing); rules Firestore để đóng, chỉ server đọc/ghi bằng service account.
- **FCM:** xin quyền thông báo ngay khi bấm Đăng nhập; vào app là lấy token và lưu collection `push_tokens` (1 doc / thiết bị, gắn tài khoản vừa đăng nhập, ghi đè khi đổi tài khoản); đăng xuất thì xoá token của máy đó. Gửi thông báo đọc token từ Firestore theo tài khoản/vai trò. Admin nhận "Đại lý X đã nộp tịch với số tiền Y" khi đại lý nộp tịch; đại lý nhận "Hệ thống đã chuyển khoản số tiền Y, vui lòng kiểm tra tài khoản" khi khoản chi (trúng thưởng hoặc hoa hồng) chuyển "đã chi" (webhook hoặc admin đánh dấu tay). SDK trình duyệt dùng bản compat từ cdnjs.
- **Không chặn lẫn nhau:** mọi ghi log/gửi thông báo chạy bằng `after()` sau khi đã phản hồi, có timeout, nuốt lỗi; thiếu env thì bỏ qua.
- API key web chỉ cho phép referrer `conhon-gameshow.vercel.app` và localhost.

## Hệ quả
- Thêm phụ thuộc `firebase-admin` (server). Env: `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`.
- Trang Nhật ký giữ 1 function Vercel mở tối đa 5 phút mỗi lần kết nối (EventSource tự nối lại).
- Web push trên iPhone chỉ chạy khi đã "Thêm vào MH chính" (giới hạn của Safari).
