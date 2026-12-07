---
name: feature
description: Làm task tiếp theo theo quy trình SPEC → TASKS → build → PROGRESS. Dùng khi user gõ /feature hoặc nói "làm tiếp".
---

1. Đọc `docs/SPEC.md`, `docs/TASKS.md`, mục trên cùng của `docs/PROGRESS.md`.
2. Chọn task chưa xong đầu tiên (hoặc task user chỉ định qua args). Nếu task mâu thuẫn SPEC → dừng, hỏi user.
3. Nêu kế hoạch ngắn (file sẽ sửa, cách kiểm tra) rồi mới code.
4. Code xong: chạy `npm run lint && npm run build && npm test`; lỗi thì sửa đến khi qua.
5. Đánh `[x]` task trong `docs/TASKS.md`, thêm mục bàn giao lên đầu `docs/PROGRESS.md`.
6. Báo user: đã làm gì, kết quả build, bước tiếp theo. Không tự commit/push nếu user chưa bảo.
