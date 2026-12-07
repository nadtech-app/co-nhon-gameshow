# 0007. Nhận giao dịch ngân hàng qua Pay2S
- Ngày: 2026-12-07 · Trạng thái: Chấp nhận

## Bối cảnh
Open API VietinBank (T22) còn chờ hồ sơ doanh nghiệp. Chủ dự án chọn dịch vụ trung gian Pay2S để có webhook tiền vào/tiền ra ngay.

## Quyết định
- Route `POST /api/webhooks/pay2s` nhận payload `{ transactions: [...] }` của Pay2S (docs: developer.pay2s.vn/docs/webhook).
- Xác thực header `Authorization: Bearer <PAY2S_WEBHOOK_TOKEN>` (token hiện 1 lần khi tạo Hook), so sánh thời gian hằng.
- `transferType` "IN" → tiền vào (tịch), "OUT" → tiền ra (chi trả); giá trị khác bị bỏ qua. `ref` = `id` của Pay2S.
- Dùng lại `processBankTxn`: log thô vào `bank_txns`, chống trùng theo (provider, ref), UPDATE có điều kiện khớp mã 6 số + số tiền.
- Trả `200 { success: true }` khi đã xử lý (kể cả không khớp đơn nào, để Pay2S không gửi lại); 401/400 khi sai token/payload; lỗi DB → 500 để Pay2S gửi lại.
- Giữ webhook chung `/api/webhooks/bank` để test tay. Thay quyết định "VietinBank (tạm)".

## Hệ quả
- Phụ thuộc trung gian (trái ưu tiên "hạn chế trung gian" trước đây) — chủ dự án chấp nhận.
- Docs Pay2S không ghi rõ giá trị `transferType` của tiền ra; giả định "OUT", cần kiểm bằng giao dịch thật.
