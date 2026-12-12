# SPEC — Yêu cầu gốc của dự án

> Nguồn sự thật duy nhất. Agent chỉ được sửa file này khi chủ dự án đồng ý rõ ràng.
> Nguyên văn yêu cầu: [prompt-goc.md](prompt-goc.md) (kèm phần trả lời câu hỏi mở). Chỉ mở khi cần chi tiết. Mẫu tịch: [assets/mau-tich.jpg](assets/mau-tich.jpg). Danh sách 36 con: [con-vat.md](con-vat.md).

## Mục tiêu (không đổi)
Web app nội bộ quản lý gameshow Cổ Nhơn cho **Admin**, **Moderator** và **Đại lý** (người chơi không đăng nhập). Đại lý nộp tịch trong khung giờ, chuyển tiền vào tài khoản admin và được xác nhận tự động qua thông báo ngân hàng. Admin công bố con trúng, kết toán, in danh sách chi trả cho đại lý và được tự đánh dấu "đã chi". Ưu tiên UI/UX mobile.

## Phạm vi
**Làm:**
- Next.js + Tailwind, mobile-first, deploy Cloudflare Workers qua OpenNext ([ADR 0011](adr/0011-cloudflare-workers-opennext.md)). DB Cloudflare D1, ảnh Cloudflare R2 ([ADR 0001](adr/0001-ha-tang-vercel-d1-r2.md)). Icon: Font Awesome 6 CDN.
- **Mùa gameshow** khoảng 10 ngày; admin cấu hình ngày bắt đầu và kết thúc.
- 36 con vật theo mẫu tịch (cả con 25; dấu gạch trên mẫu là lỗi in), chọn dạng grid.
- **Đợt** = ngày + buổi. Sáng 08:30–13:30, Chiều 15:00–20:00 (giờ VN). Admin sửa mốc theo từng ngày, không sửa thì dùng mặc định.
- **Sổ ghi cược (chỉ để tra lại):** đại lý ghi họ tên, SĐT người chơi, con, số tiền — **phải có ít nhất 1 con có tiền > 0** mới lưu được (con bỏ trống thì bỏ qua; tổng dưới 100K → không sinh mã loto), họ tên/SĐT nhập tự do, cập nhật sau trên mã loto. Sổ này **không** tính vào tịch hay kết toán.
- **Tịch:** đại lý chọn từng con trên grid 36 con và nhập tổng tiền cho con đó → app hiện tổng phải nộp + QR + bắt buộc ảnh chụp tờ tịch giấy + bắt buộc tick ô "Tôi đã kiểm tra và đồng ý" mới nộp được. Nộp nhiều lần trong đợt được. Tịch đã nộp **không sửa được**, chỉ nộp bù bằng tịch mới. Grid được điền sẵn tiền bán trong đợt (sổ ghi cược − các tịch đã nộp của đợt, theo từng con); đại lý sửa/thêm trước khi nộp.
- **Nộp tiền:** mỗi tịch có transaction id **6 số, duy nhất** và QR VietQR tới **STK admin** (admin cấu hình) đúng số tiền, nội dung `CONHON <mã đại lý> <transaction id>`; webhook chỉ cần khớp transaction id + số tiền (đại lý gõ tay sai phần chữ vẫn khớp). Trạng thái: chờ duyệt → đã xác nhận.
- **Xác nhận tự động:** thông báo tiền vào từ ngân hàng khớp **số tiền + transaction id** → tịch "đã xác nhận". Các trường hợp tiền về trễ sau giờ, chuyển thiếu hoặc dư: đại lý gọi admin, admin bấm "Xác nhận tịch" bằng tay (ghi lại người duyệt và thời điểm).
- **Ngoài giờ:** đại lý không ghi cược hay nộp tịch được, nhưng **xem được** lịch sử, kết quả và tiền được chi. Riêng thông tin mã loto thì sửa được cả ngày. Admin dùng được mọi lúc.
- **Công bố:** sau khi đợt đóng, admin chọn con trúng trên grid (1 kết quả/đợt).
- **Câu Thai:** ngân hàng 50 câu (1–50, nội dung trống, admin sửa). Admin gán câu thai cho từng đợt (ngày, sáng/chiều) và có thể gán trước. Đại lý chỉ thấy câu thai của đợt N **sau khi đợt liền trước đã công bố kết quả**; riêng đợt đầu tiên của mùa (sáng ngày bắt đầu mùa) hiện câu thai ngay từ trước phiên.
- **Kết toán:** chỉ tính tịch đã xác nhận. Tiền chi = tiền đặt vào con trúng × 28; riêng con 5 Chí Cao (Con Trùn) × 68; con trật = 0. Đặt 1 đồng trúng thì nhận 28 đồng (hoặc 68 với con 5). Cộng lại thành tiền admin phải chi cho từng đại lý.
- **Chi trả:** mỗi khoản chi cho đại lý có transaction id 6 số và QR VietQR tới **STK đại lý**, nội dung `CN TT <mã đại lý> <transaction id>`. PDF in gồm: tên đại lý, mã đại lý, con đặt, tiền đặt, tiền trúng, tổng, QR. Thông báo tiền ra từ ngân hàng khớp số tiền + transaction id → "đã chi". Có nút đánh dấu tay để dự phòng. Danh sách chi trả thưởng (trang, Excel, PDF) **luôn hiện mọi đại lý**: trúng chưa chi, đã chi, và không trúng; tuyệt đối không tự ẩn dữ liệu.
- **Mã dự thưởng loto** ([ADR 0004](adr/0004-ma-du-thuong-loto.md)): mỗi lần ghi cược sinh `floor(tiền/100K)` mã (phần dư bỏ). Mỗi mã gồm 5 số khác nhau trong 1–90, xếp tăng dần, không trùng trong ngày, gắn họ tên + SĐT người mua (1 người có thể có nhiều mã). Đại lý sửa họ tên/SĐT cả ngày (khoá sau khi xổ). Xoá/sửa dòng ghi cược → huỷ mã của dòng đó. Mã hợp lệ tối đa `floor(tổng tịch đã xác nhận trong ngày/100K)`; mã vượt (tạo sau cùng) bị huỷ ngay trước khi xổ ([ADR 0005](adr/0005-chot-hoa-hong-loto.md)). Qua ngày thì mã hết hạn. Khoảng 20h–21h admin random 20 mã hợp lệ của ngày (ít hơn 20 thì lấy tất cả) làm mã dự thưởng; admin tự gán giải cho mã nào, bao nhiêu giải là tuỳ admin (hệ thống không giới hạn). Hệ thống lưu mã trúng, đại lý, họ tên, SĐT, giải; liên hệ trao giải làm offline. Đại lý xem được kết quả.
- **Báo cáo doanh thu / lợi nhuận** (admin, 1 trang): bộ lọc đại lý (1 hoặc tất cả) và con (1 hoặc tất cả). Có 3 dạng: tổng tiền từng đại lý, tổng tiền toàn bộ đại lý, tổng tiền theo từng con (toàn bộ hoặc 1 đại lý). Các cột: doanh thu (tịch đã xác nhận), trả thưởng, **hoa hồng đại lý 10%** ([ADR 0003](adr/0003-hoa-hong.md)), **hoa hồng hội xuân 6% × doanh thu**, **lợi nhuận = doanh thu − (trả thưởng + HH đại lý + HH hội xuân)** ([ADR 0005](adr/0005-chot-hoa-hong-loto.md)). Lọc khoảng ngày + buổi, xuất Excel (.xlsx).
- **Xuất Excel mọi trang có dữ liệu** (admin + đại lý): nút "Xuất Excel" chung ở đầu trang, xuất đúng dữ liệu đang hiển thị (theo bộ lọc/ngày/đợt đang chọn), mỗi bảng 1 sheet. Không áp dụng cho trang chỉ có form (đăng nhập, hồ sơ, cài đặt, trang in). Không xuất mật khẩu. Hoa hồng có trang chi tiết từng đại lý: ngày → phiên → từng con (tiền mua, % HH, tiền HH), tổng phiên/ngày/cả mùa.
- **Tự xuất Excel tịch mới:** trang Tịch của admin/moderator tự refresh 10 giây/lần (khi xem phiên hôm nay); hễ thấy tịch mới nộp (kể cả chưa xác nhận) thì tự tải file Excel của trang về máy, tên file `ngày-tháng-năm <mã đại lý> - Sáng|Chiều - <id tịch 4 số>.xlsx` (theo tịch mới nhất). Lần đầu mở trên một máy chỉ ghi mốc, không tải.
- **Chi hoa hồng cuối mùa:** sau khi mùa kết thúc, admin xuất danh sách chi hoa hồng cho từng đại lý (PDF + QR + transaction id, webhook tiền ra → "đã chi"), giống chi trả trúng thưởng.
- **Admin** (tài khoản cố định `admin@gmail.com`) tạo đại lý: mã đại lý, thông tin; sau đó bấm nút sinh username (theo mã đại lý) + mật khẩu ngẫu nhiên, admin xem lại được username + mật khẩu ở trang chi tiết đại lý (bấm lại = đặt lại; [ADR 0008](adr/0008-admin-xem-lai-mat-khau.md)). **Đại lý** tự cập nhật: SĐT Zalo, SĐT, email, ngân hàng (**dropdown**, không nhập tay), STK nhận tiền, địa chỉ (tùy chọn), ảnh CCCD (tùy chọn). **Đại lý và moderator tự đổi mật khẩu** (nhập mật khẩu đang dùng + mật khẩu mới ≥ 6 ký tự; đại lý ở trang Hồ sơ, moderator ở menu "Đổi mật khẩu"); bản mã hoá cũng được cập nhật để admin vẫn xem lại đúng.

- **Moderator** ([ADR 0010](adr/0010-moderator.md)): admin tạo tài khoản moderator (tên + username, nút sinh mật khẩu) và giao đại lý (mỗi đại lý thuộc tối đa 1 moderator). Moderator chỉ thấy dữ liệu đại lý được giao (tịch, chi trả, báo cáo, hoa hồng, nhật ký, đại lý), được xác nhận tịch tay, đánh dấu đã chi, tạm khoá/sửa/đặt lại mật khẩu đại lý của mình, nhận thông báo khi đại lý đó nộp tịch. Việc ảnh hưởng mọi đại lý (công bố, xổ loto, đóng phiên, câu thai, cài đặt, tạo đại lý, chốt hoa hồng) chỉ admin làm.

- **Đóng phiên khẩn cấp + tạm khoá đại lý:** admin bấm "Đóng phiên" ở trang tổng quan → mọi đại lý không ghi cược, nộp tịch, sửa mã loto được (vẫn xem lịch sử, kết quả) cho tới khi admin "Mở lại phiên"; mở lại vẫn theo khung giờ. Admin "Tạm khoá thao tác" từng đại lý (nghi gian lận) → đại lý đó bị chặn giống vậy, vẫn đăng nhập xem được. Không ảnh hưởng tiền: tịch đã nộp vẫn được webhook xác nhận, kết toán/chi trả/hoa hồng giữ nguyên. Khi đang đóng phiên, đợt đã bắt đầu coi như đã kết thúc: admin công bố kết quả (sinh chi trả thưởng) / xổ loto được ngay, không phải chờ hết giờ.

- **Nhật ký realtime + thông báo** ([ADR 0006](adr/0006-firebase-log-va-thong-bao.md)): bán cược, xoá dòng ghi cược, sửa tên/SĐT trên mã loto, nộp tịch được sao lên Firestore (1 doc / đại lý / ngày); admin xem trang Nhật ký cập nhật trực tiếp. Thông báo FCM: đại lý nộp tịch → admin; khoản chi "đã chi" → đại lý. Firebase lỗi không được ảnh hưởng chức năng khác.

**KHÔNG làm:** tài khoản cho người chơi; tiền giữa người chơi và đại lý; app native; đọc SMS hoặc scrape internet banking.

**Để sau:** nội dung 50 câu thai (admin nhập); upload giấy phép tổ chức.

## Quy tắc không được sai
1. Khung giờ kiểm bằng **giờ server** (Asia/Ho_Chi_Minh), không tin giờ client. Kiểm cả ở middleware lẫn server action.
2. Tịch chưa xác nhận **không** vào kết toán. Tịch đã nộp là bất biến.
3. Transaction id 6 số không trùng nhau, kể cả giữa tịch và chi trả. Webhook phải xác thực nguồn, lưu log thô và idempotent: 1 giao dịch ngân hàng chỉ xác nhận 1 lần. Cập nhật trạng thái bằng điều kiện (`UPDATE … WHERE status='pending'`).
4. Tiền là số nguyên VND, không dùng float. Hệ số ×28, con 5 ×68, trật 0. Mọi khoản chi (trả thưởng, hoa hồng) được tính 1 lần và lưu thành số nguyên. QR, PDF và webhook đều dùng **đúng số đã lưu đó**, không tính lại, để webhook khớp được.
5. Hoa hồng đại lý tính theo đại lý × đợt, trên tịch đã xác nhận: cần ≥ 21/36 con có cược ([ADR 0009](adr/0009-hoa-hong-21-con.md)); A = tiền con nhỏ nhất; ngưỡng T = A × 100 / 15 **làm tròn lên nghìn** (số nguyên: `T = ceil(A × 100 / 15000) × 1000`, ví dụ A = 10K → T = 67K); con được tính khi `tiền ≤ T`; hoa hồng = 10% tổng tiền các con đó. Từ 20 con trở xuống thì hoa hồng = 0 (form nộp tịch báo trước). Cộng dồn cả mùa, chỉ trả sau khi mùa kết thúc. HH hội xuân = 6% × tổng tịch đã xác nhận.
6. Tổng tịch = tổng các con. Tịch phải có ảnh mới cho nộp.
7. Mã loto: 5 số khác nhau trong 1–90, tăng dần, duy nhất trong ngày, random bằng crypto. Chỉ mã của đúng ngày đó mới được dự xổ. Số mã hợp lệ ≤ `floor(tịch đã xác nhận trong ngày/100K)`; mã bị huỷ thì đánh dấu, không xoá. Xổ chọn đúng 20 mã hợp lệ, có lưu log (ai xổ, lúc nào). Sau khi xổ thì không sửa được thông tin mã.
8. Mật khẩu hash (đại lý có thêm bản mã hoá AES-GCM để admin xem lại, ADR 0008). Đại lý chỉ thấy dữ liệu của mình. Moderator chỉ thấy/thao tác đại lý được giao (kiểm ở cả trang lẫn server action). Câu thai chưa tới lượt không lộ ra API của đại lý.

## Tiêu chí hoàn thành
- `npm run lint && npm run build && npm test` qua. Bắt buộc có test cho: khung giờ, hiện câu thai, kết toán, hoa hồng, sinh/xổ mã loto, khớp webhook.
- Trên màn 375px, đại lý nộp tịch (grid → tiền → ảnh → QR) thao tác được bằng 1 tay.
- Kịch bản mẫu: A001 nộp tịch 100.000đ (10.000đ vào con 1) lúc 10:00 → webhook giả lập đúng tiền + mã → "đã xác nhận". 13:31 admin công bố con 1 → A001 được chi 280.000đ. Webhook tiền ra → "đã chi".
- Chạy được trên Cloudflare Workers (HTTPS, domain duyna.online), dữ liệu nằm trên D1, ảnh trên R2.

## Quyết định đã chốt
> Thay đổi lớn → viết ADR trong [adr/](adr/README.md) rồi thêm 1 dòng link ở đây. Thay đổi nhỏ → chỉ cần 1 dòng.

| Ngày | Quyết định | Lý do / ADR |
|---|---|---|
| 2026-12-05 | Next.js + Tailwind, mobile-first | Prompt gốc |
| 2026-12-05 | QR chuyển tiền dùng chuẩn VietQR | Prompt gốc |
| 2026-12-05 | Tiền nộp tịch vào STK admin; tiền chi trả vào STK đại lý | Chủ dự án |
| 2026-12-05 | Con 25 vẫn cược bình thường | Chủ dự án: lỗi in |
| 2026-12-05 | Tiền chi = tiền đặt × 28 (con 5 × 68) | Chủ dự án |
| 2026-12-05 | Sổ ghi cược chỉ là log; tịch nhập lại theo grid, bất biến, chỉ nộp bù | [ADR 0002](adr/0002-mo-hinh-tich.md) |
| 2026-12-05 | Tiền trễ/sai → admin xác nhận tay | Chủ dự án |
| 2026-12-05 | Câu thai gán theo đợt, chỉ hiện sau khi đợt trước công bố | Chủ dự án |
| 2026-12-07 | Đợt đầu tiên của mùa hiện câu thai ngay (không có đợt trước để chờ) | Chủ dự án |
| 2026-12-05 | Vercel + Cloudflare D1 + R2 | [ADR 0001](adr/0001-ha-tang-vercel-d1-r2.md) |
| 2026-12-12 | Chuyển app từ Vercel sang Cloudflare Workers (OpenNext), domain duyna.online | [ADR 0011](adr/0011-cloudflare-workers-opennext.md) |
| 2026-12-05 | Ưu tiên Open API trực tiếp của ngân hàng, hạn chế trung gian | Chủ dự án |
| 2026-12-05 | Thêm trang báo cáo doanh thu/lợi nhuận có lọc đại lý/con | Chủ dự án |
| 2026-12-05 | Ngân hàng tích hợp: VietinBank (tạm); chuyển Techcombank nếu có API — *bị thay bởi ADR 0007* | Chủ dự án |
| 2026-12-05 | Báo cáo lọc theo khoảng ngày + buổi (sáng/chiều/cả hai), xuất Excel (.xlsx) | Chủ dự án |
| 2026-12-05 | Tạo D1/R2 bằng `wrangler login` | Chủ dự án |
| 2026-12-05 | Mã dự thưởng loto theo ngày, xổ 20 mã buổi tối | [ADR 0004](adr/0004-ma-du-thuong-loto.md) |
| 2026-12-07 | Xổ 20 mã dự thưởng (ít hơn thì lấy hết); số giải và mã nào trúng do admin tự gán, không giới hạn | Chủ dự án |
| 2026-12-05 | Hoa hồng đại lý 10% có điều kiện (≥ 20 con, ngưỡng A×100/15), hội xuân 6% | [ADR 0003](adr/0003-hoa-hong.md) |
| 2026-12-05 | Ngưỡng hoa hồng làm tròn lên nghìn; số tiền QR = số đã lưu | Chủ dự án |
| 2026-12-05 | Chi hoa hồng cuối mùa dùng chung cơ chế chi trả (PDF + QR + webhook) | Chủ dự án |
| 2026-12-05 | Khi code: đợt đóng đúng phút kết thúc (13:30 là đã đóng); nhập tiền theo **nghìn đồng**; 36 con là hằng số trong code; tịch lưu dòng dạng JSON (1 câu lệnh, không cần transaction) | Agent, theo SPEC |
| 2026-12-05 | "File PDF" chi trả = trang in, bấm In → "Lưu thành PDF" của trình duyệt | Agent: không thêm thư viện PDF |
| 2026-12-05 | Webhook dạng chung `{ref, direction, amount, content}` + header `x-webhook-secret`, cho tới khi có adapter VietinBank (T22) | Agent |
| 2026-12-05 | Sửa số tiền dòng ghi cược = xoá dòng (huỷ mã loto) rồi ghi lại | Agent: tương đương ADR 0005 |
| 2026-12-05 | HH hội xuân 6% × doanh thu; HH đại lý trả cuối mùa (~10 ngày); công thức lợi nhuận; chi tiết mã loto | [ADR 0005](adr/0005-chot-hoa-hong-loto.md) |
| 2026-12-07 | Admin cố định `admin@gmail.com`; tạo đại lý xong bấm nút sinh username/mật khẩu | Chủ dự án yêu cầu |
| 2026-12-07 | Nhận giao dịch tiền vào/ra qua Pay2S webhook, thay VietinBank | [ADR 0007](adr/0007-pay2s-webhook.md) |
| 2026-12-07 | Ghi cược không ràng buộc khi submit: họ tên/SĐT/con/tiền đều tuỳ chọn, nhập tự do (migration 0003 nới CHECK bet_logs) | Chủ dự án |
| 2026-12-07 | Ghi cược: 1 người chơi nhập tiền nhiều con trên lưới 36 ô, lưu 1 lần → 1 dòng sổ (`lines` JSON, migration 0004); số mã loto = floor(**tổng tiền** lần ghi/100K); xoá dòng = huỷ cả lần ghi + mã | Chủ dự án |
| 2026-12-07 | Ghi cược bắt buộc ít nhất 1 con có tiền > 0 (tổng 0đ không lưu); họ tên/SĐT vẫn tuỳ chọn — thay dòng "không ràng buộc khi submit" | Chủ dự án |
| 2026-12-07 | Admin đóng phiên khẩn cấp (mọi đại lý) + tạm khoá thao tác từng đại lý; chỉ chặn ghi cược/nộp tịch/sửa mã loto, không đổi tiền | Chủ dự án |
| 2026-12-07 | Đang đóng phiên khẩn cấp → đợt đã bắt đầu coi như kết thúc, được công bố kết quả và chi trả thưởng | Chủ dự án |
| 2026-12-07 | Webhook luôn lưu giao dịch bất kể trạng thái phiên/đại lý; GD không khớp lưu lý do (`bank_txns.note`, migration 0005) hiện ở danh sách chưa khớp; mọi GD tiền vào mới ghi log realtime ("Tiền vào"); admin xoá được từng dòng nhật ký realtime | Chủ dự án |
| 2026-12-07 | Admin xem lại mật khẩu đại lý (`users.password_enc`, migration 0006) | [ADR 0008](adr/0008-admin-xem-lai-mat-khau.md) |
| 2026-12-07 | Log hoạt động đại lý lên Firestore + trang Nhật ký realtime; thông báo FCM (nộp tịch → admin, đã chi → đại lý); Firebase lỗi không chặn app | [ADR 0006](adr/0006-firebase-log-va-thong-bao.md) |
| 2026-12-07 | Nội dung CK tịch `CONHON <mã đại lý> <mã GD>`; khớp chỉ theo mã GD 6 số + số tiền | Chủ dự án |
| 2026-12-07 | Hoa hồng đại lý cần ≥ 21 con (≤ 20 con = 0) | [ADR 0009](adr/0009-hoa-hong-21-con.md) |
| 2026-12-07 | Hoá đơn ghi cược hiện "Lượt N" = lần ghi thứ N trong ngày của đại lý (tính cả dòng đã xoá); nút lưu ghi cược đổi tên "Bán" | Chủ dự án |
| 2026-12-07 | Mọi trang có dữ liệu đều xuất Excel (đúng dữ liệu đang hiển thị); chi tiết hoa hồng từng đại lý | Chủ dự án |
| 2026-12-07 | Thêm vai trò Moderator quản lý nhóm đại lý admin giao | [ADR 0010](adr/0010-moderator.md) |
| 2026-12-07 | Danh sách chi trả thưởng luôn hiện mọi đại lý (kể cả không trúng / đã chi); cấm tự ẩn data | Chủ dự án |
| 2026-12-07 | Danh sách tịch theo phiên luôn hiện mọi đại lý, chưa nộp ghi "Chưa nộp tịch"; cấm tự ẩn data | Chủ dự án |
| 2026-12-08 | Đại lý + moderator tự đổi mật khẩu (cập nhật cả `password_enc`) | Chủ dự án |
| 2026-12-08 | Nội dung QR chi trả thưởng: `CN TT <mã đại lý> <transaction id>` | Chủ dự án |
| 2026-12-08 | Nộp tịch bắt buộc tick "Tôi đã kiểm tra và đồng ý" | Chủ dự án |
| 2026-12-08 | Trang Tịch admin/moderator tự refresh, có tịch mới (kể cả chưa xác nhận) → tự tải Excel | Chủ dự án |

## Câu hỏi mở
1. Techcombank: chưa tìm được Open API/webhook công khai. Cần liên hệ bộ phận khách hàng doanh nghiệp của Techcombank để hỏi. Hiện dùng Pay2S (ADR 0007).
