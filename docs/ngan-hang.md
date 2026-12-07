# Ngân hàng có Open API / thông báo giao dịch (khảo sát 2026-12-05)

Mục tiêu: nhận thông báo **tiền vào** (xác nhận tịch) và **tiền ra** (xác nhận chi trả) càng ít trung gian càng tốt.
Khung pháp lý: Thông tư 64/2024/TT-NHNN về Open API ngân hàng, hiệu lực từ 01/3/2025.

| Ngân hàng | Kết nối trực tiếp | Ghi chú |
|---|---|---|
| **VietinBank** | Open API Portal (mới ra bản mới 6/2026); có use case "Notify BĐSD nợ có", tức ngân hàng gọi API của mình khi có biến động **cả tiền vào lẫn tiền ra** | Phù hợp nhất với yêu cầu tiền vào + tiền ra. Cần PID/MID và chứng thư số. Dành cho tài khoản doanh nghiệp |
| **BIDV** | Smart Connect / Open API Portal, có sandbox; gói vấn tin tài khoản doanh nghiệp qua iBank | Chưa thấy tài liệu chính thức về webhook đẩy. Có thể phải gọi định kỳ (poll) để vấn tin |
| **MB Bank** | MB Open API đẩy biến động số dư realtime | Tài liệu công khai chủ yếu qua đối tác (GPM Pay). Đăng ký trực tiếp cần làm việc với MB |
| **Techcombank** | Chưa tìm được Open API/webhook công khai; chỉ có thông báo qua app, Zalo, SMS | Phải hỏi trực tiếp bộ phận khách hàng doanh nghiệp. Đã chọn: dùng nếu có API |
| ACB, Vietcombank, OCB… | Chưa tìm được tài liệu webhook công khai | Phải liên hệ bộ phận doanh nghiệp của ngân hàng |

**Trung gian (dự phòng nếu chưa ký được với ngân hàng):** SePay (webhook vào/ra), Casso/payOS, Tingee, GPM Pay.

**Đã chọn (2026-12-05):** VietinBank (tạm), chuyển Techcombank nếu có API. Lý do: VietinBank (tài khoản doanh nghiệp) có tài liệu rõ về notify cả nợ lẫn có. Trong lúc chờ ký, code một hàm khớp giao dịch chung (số tiền + transaction id, hướng vào/ra) với adapter riêng cho từng nguồn, để đổi ngân hàng chỉ cần viết adapter mới.

Nguồn: [VietinBank Notify BĐSD](https://developer.vietinbank.vn/vtb/openbanking/system/files/2025-08/VietinBank_ERP_UseCase_Notify%20B%C4%90SD%20n%E1%BB%A3%20c%C3%B3_v1.0.pdf) · [VietinBank Open API Portal](https://vietinbank.vn/en/doanh-nghiep/tin-tuc-va-su-kien/vietinbank-open-api-portal-phien-ban-moi-don-dau-xu-huong-tai-chinh-so-thong-minh-20260615044700-00-html) · [BIDV Open API](https://openapi.bidv.com.vn/devportal/cs) · [MB Open API (GPM Pay)](https://gpmpay.com/blog/api-mb-bank-mb-open-api-gpmpay) · [Thông tư 64/2024](https://thuvienphapluat.vn/documents/law.aspx?id=c%3DpReE16WXTm)
