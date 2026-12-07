@AGENTS.md

# Cổ Nhơn Gameshow

## Quy trình làm việc (bắt buộc)
1. Đầu mỗi phiên/task: đọc `docs/SPEC.md`, `docs/TASKS.md`, mục trên cùng của `docs/PROGRESS.md`.
2. Yêu cầu mới mâu thuẫn hoặc nằm ngoài `docs/SPEC.md` → DỪNG và hỏi. Chỉ cập nhật SPEC khi chủ dự án đồng ý.
3. Mỗi lần làm 1 task trong `docs/TASKS.md`; xong thì chạy `npm run lint && npm run build && npm test`, đánh `[x]`; commit nhỏ khi user cho phép.
4. Cuối phiên: thêm mục bàn giao lên đầu `docs/PROGRESS.md` (đã làm / đang dở / bước tiếp theo).
5. Đổi SPEC (khi chủ dự án đồng ý): thay đổi lớn → viết ADR trong `docs/adr/` (xem `docs/adr/README.md`); sửa SPEC cho đúng hiện trạng, thêm dòng vào bảng "Quyết định đã chốt", cập nhật TASKS. Không sửa/xoá ADR cũ.
