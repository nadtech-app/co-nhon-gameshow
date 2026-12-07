# Prompt gốc

- Ngày: 2026-12-05
- Ảnh mẫu tịch kèm theo: [assets/mau-tich.jpg](assets/mau-tich.jpg)

---

Đây là dự án quản lý gameshow Cổ Nhơn
Chạy trên website, nextjs, tailwindcss, chủ yếu người dùng sử dụng trên mobile nên phải làm mobile UI UX cho thuận tiện dễ sử dụng 
hình screenshot là 1 mẫu "tịch" của đại lý dùng để nộp, trong đó có 36 con vật
Mô tả: đây là 1 gameshow tương tự như xổ số, mỗi người chơi có thể mua số tiền X cho N con vật trong 36 con theo hình screenshot
mỗi ngày có 2 khung thời gian để người chơi bid đó là từ Sáng 8:30 - 13:30, Chiều 15:00 - 20:00 (admin có quyền thay đổi mốc thời gian ngày theo từng ngày, nếu không thay đổi thì giữ cố định mốc này), trong thời gian người chơi sẽ được bid các con vật thông qua đại lý, website này chỉ dành cho admin và đại lý, khi người chơi đến đại lý đặt bid thì đại lý ghi nhận  người chơi họ tên - số đt - con vật đặt bid - số tiền bid tương ứng, đại lý chỉ có thể nhận cược của người chơi trong mốc thời gian quy định tương ứng thôi hiểu chưa ? Sau thời gian này thì khoá app không cho sử dụng
Đại lý muốn được ghi nhận đặt cược thì phải nộp tịch lên cho Admin trong thời gian quy định theo đợt, miễn trong khung thời gian quy định thì có thể nộp tịch nhiều lần
Tịch là gì ? Là danh sách người chơi - con vật bid - số tiền bid theo mẫu screenshot, kèm hình ảnh chụp của tịch để đối chiếu, và số tiền tổng theo cột, tổng theo toàn bộ tịch.
Khi nộp tịch lên admin thì tịch đó đang trong trạng thái chờ duyệt, chỉ khi nào admin ghi nhận số tiền tương ứng với mẫu tịch đó thì mới được xem như đã hợp lệ 
Mỗi đại lý sẽ có 1 mã đại lý riêng, 1 số tài khoản tương ứng, mỗi lần nhấn nút nộp tịch kèm số tiền nộp tịch thì app sẽ tạo 1 mã QR chuyển tiền theo thông tin của đại lý, sau đó đại lý quét chuyển đúng số tiền đó, bên admin sẽ kết nối với openapi của ngân hàng để nhận thông báo nếu có giao dịch tiền vào tương ứng với lần nộp tịch của đại lý sẽ chấp nhận tịch đó, chuyển thành trạng thái đã xác nhận tịch
Ví dụ: đại lý A trong khung giờ buổi sáng lúc 10h00 nộp tịch lần 1, tổng số tiền trong tịch là 100k, mã đại lý là A001, ngân hàng TCB, stk 123456 nhấn nút nộp tịch thì hệ thống sẽ tạo mã QR sử dụng VietQR api để tạo mã chuyển tiền với nôi jdung chuyển tiền là transaction id unique 6 số tương ứng, ở phía Admin khi nhận được tịch vừa tạo + với nottification từ ngân hàng xác nhận có 1 giao dịch đúng số tiền + nội dung chuyển tiền theo transaction id thì nó tự động xác nhận tịch vừa nộp là hợp lẹ (phần này cực kì quan trọng thì nó sẽ liên quan đến quy trình kết toán doanh thu hiểu chưa).

Sau khung giờ quy định thì khoá app không cho đại lý sử dụng, còn Admin sẽ được sử dụng, Admin sau mỗi khung giờ sẽ lên hệ thống để công bố con vật /số bid trúng thưởng của đợt đó, ví dụ ngày hôm nay lúc 13:31 admin lên hệ thống công bố con vật trúng là con số 1  Chiếm Khôi (Cá Trắng), tất cả con vật hiện ra theo dạng grid để admin click cho dễ, sau đó admin sẽ chọn Câu Thai cho ngày hôm sau (Câu Thai là 1 bài thơ lục bát ghi gợi ý cho lần xổ kết quả sau, ngân hàng Câu Thai sẽ có 50 câu mày tạo sẵn 50 câu 1-50 với nội dung trống đi sau này Admin sẽ update danh sách 50 câu sau)

Quy trình kết toán doanh thu: mội đại lý nộp tịch đã ghi con vật - số tiền ở lần trước rồi chỉ tính những tịch đã xác nhận chuyển tiền, rồi đem so sánh với con vật vừa công bố có khớp không ? 
tất cả con vật trúng thưởng sẽ x28 lần giá trị, riêng con vật số 5 Chí Cao (Con Trùn) là x68 lần giá trị, những con vật không khớp là x0 không trúng thưởng, sau đó quy ra số tiền phải trả cho từng đại lý.
Để hỗ trợ cho admin chuyển tiền nhanh không bị nhầm lẫn thì hãy tạo ra file pdf chuyển tiền để admin in ra giấy danh sách gồm 
Tên đại lý - mã đại lý - con vật đặt bid - số tiền bid - số tiền trúng thưởng (x28) - tổng tiền - mã QR chuyển tiền (nội dung chứa transaction id)
Lúc này hệ thống cũng ghi nhận notification của bank openapi số tiền chuyển đi (check theo số tiền - transaction id) nếu khớp với đại lý nào thì ghi nhận là đã chuyển tiền để admin tiết kiệm công sức phải click xác nhận từng đại lý hiểu chưa ? 
Tìm kiếm và gợi ý cho tao những ngân hàng nào hỗ trợ thông báo giao dịch ?
Admin có quyền tạo đại lý - username - password và thông tin đại lí
Đại lý thì có quyền cập nhật sđt liên kết zalo, số điện thoại, email, tên ngân hàng (sử dụng dropdown cho đại lý select không cho họ tự nhập tay), số tài khoản nhận tiền, địa chỉ đại lý (để liên hệ sau optional) - hình cccd (optional)

---

## Trả lời câu hỏi mở (2026-12-05)

1. Tiền nộp tịch chuyển vào tài khoản admin, còn giao dịch giữa đại lý - người mua là việc của họ không can thiệp, tiền chuyển đi từ admin cho đại lý là tiền chi trả cho người chơi trúng thưởng
2. con số 25 vẫn giữ, dấu gạch là do lỗi in ấn
3. Mày hiểu sai ý rồi, nó tương tự như số xố, người chơi mua con số X giá 1 đồng thì nếu trúng thưởng phải trả cho họ x28 hoặc x68 lần
4. tìm xem có ngân hàng nào cung cấp openapi hay webhook để tao nhận thông báo không ? càng ít lệ thuộc bên thứ 3 như sepay hay casso càng tốt
5. trường hợp này đại lý tự gọi điện cho admin để cập nhật bằng tay, bấm nút xác nhận tịch
6. cho xem lịch sử va kết quả
7. câu thai chọn mới mỗi đợt tuỳ theo admin muốn, mỗi ngày cho admin chọn câu thai theo ngày - đợt sáng - đợt chiều, admin có thể chọn sẵn cho cả sáng chiều nhưng ẩn đi chỉ đến đợt mới hiện lên cho đại lý xem, ví dụ câu thai của buổi chiều thì chỉ sau khi xổ xong buổi sáng mới hiện cho đại lý
8. đại lý ghi cược cho người chơi chỉ lưu lại xem như là log để sau này truy lại thôi không tính vào tịch, mỗi khi nộp tịch thì đại lý phải nhập lại, hiện grid 36 con cho đại lí chọn từng con - nhập số tiền cược tổng theo con đó - rồi hiện tổng tiền mà đại lý phải nộp về cho admin - kèm mã QR giao dịch - ảnh chụp tờ giấy ghi tịch. Tịch nộp rồi không được sửa chỉ được nộp bù
9. App sau khi hoàn tất thì deploy lên Vercel sẽ có https, nextjs, database thì sử dụng D1 của cloudflare, mày tự tạo project rồi liên kết với app mà deploy, nếu cần login thì tạo url login cho tao là đc, lưu ảnh thì sử dụng cloudflare R2 thông tin api key của cloudflare sử dụng env của nad-company-1 (lấy cloudflare api key rồi tự tạo R2 mới)
10. đã có giấy phép tổ chức tao upload sau, đây là app nội bộ

## Yêu cầu bổ sung (2026-12-05)

tính năng xuất báo cáo doanh thu / lợi nhuận  xuất các dạng báo cáo sau đây (1 page nhưng có các select để chọn, có thể chọn từng đại lý hoặc chọn tất, chọn từng con hoặc chọn tất cả)
Tổng tiền của từng đại lý 
Tổng tiền của toàn bộ đại lý
Tổng tiền theo từng con tính theo  theo toàn bộ hoặc từng đại lý

## Yêu cầu bổ sung — hoa hồng (2026-12-05)

Trong báo cáo doanh thu phải có thêm cột hoa hồng cho đại lý (10%), hoa hồng của hội xuân (6%)
Trong mỗi phiên nộp tịch thì đại lý đều được tính hoa hồng với điều kiện bắt buộc phải số >= 20 / 36 con vật được cược, giả sử đại lý A đợt sáng ngày 1/1/2027 họ nộp tổng cộng chỉ có 19/36 con vật thì coi như đợt đó họ không được tính hoa hồng.
Điều kiện những con được tính hoa hồng 10%: trong các con nộp tịch lấy con có số tiền nhỏ nhất, ví dụ con 1 tổng tiền cược là 10K, thì chỉ tính 10% hoa hồng cho những con có số tiền cược <= (A * 100)/15. Ví dụ con nhỏ nhất là 10K thì những con có số cược <= 67K mới được tính hoa hồng, còn lại thì hoa hồng = 0

## Yêu cầu bổ sung — mã dự thưởng loto (2026-12-05)

Yêu cầu thêm: mỗi khi đại lý tạo cược cho user (lúc này chỉ ghi nhận log chứ chưa nộp tịch), thì mỗi 100K tiền cược sẽ tạo cho đại lí 1 mã dự thưởng loto unique, gồm 5 bộ số từ 1-90 (ví dụ 1- 22-15-46-90), mỗi bộ số sẽ tương ứng với 1 họ tên + sđt người mua để sau này họ nhận thưởng đúng người, 1 người có thể sở hữu nhiều bộ số, đại lí có thể cập nhật thông tin này bất kì lúc nào miễn trong ngày không phụ thuộc thời gian theo từng đợt, qua ngày hôm sau thì bộ số này sẽ bị out of date, không còn giá trị dự thưởng
Phía admin sẽ có nút chọn bộ số loto, khi bấm sẽ random pick 20 bộ số của ngày hôm đó. Admin được cập nhật thông tin bộ số nào trúng thưởng, ví dụ bộ số 1 giải nhất, bộ số 2 giải 5....
Thời gian xổ số là buổi tối khoảng 20h 21h

## Trả lời câu hỏi mở — loto & hoa hồng (2026-12-05)

1. cách tính theo block 100K, dư thì bỏ không dồn
2. 5 số trong 1 mã không trùng nhau vì chơi loto mà, thứ tự tăng dần
3. chống khai khống bằng cách nếu số tiền nộp tịch thấp hơn bộ số đã tạo thì huỷ các bộ số cuối cho khớp, ví dụ tịch nộp 2,5 triệu = 25 bộ mà đại lí tạo 30 bộ số thì sau khi xác nhận tịch hệ thống xoá 5 tịch cuối
4.huỷ
5. khoảng 10 giải / 20 bộ số, chỉ cần lưu lại bộ số trúng thuognwr của đại lí nào, người chơi họ tên, sđt, giải trúng là gì thôi còn chuyện liên hệ thì offline
6. có 
hội xuân tính 6% trên tổng tiền thu về (tổng tiền mà đại lí nộp tịch cho admin)
hoa hồng chỉ trả sau khi kết thúc gamesshow (gameshow mở trong sau 10 ngày)
công thức tính lợi nhuận cho Admin là tổng doanh thu trừ  ( tổng tiền trả thưởng + tổng hoa hồng đại lí + tổng hoa hồng hội xuân )

## Trả lời câu hỏi mở — làm tròn & chi hoa hồng (2026-12-05)

1. làm tròn đi, nhưng mã QR sinh ra cũng phải khớp con số làm tròn đó để webhook có thể xác nhận 
2.được
