# PROGRESS — Nhật ký bàn giao giữa các phiên
> Cuối mỗi phiên thêm 1 mục lên ĐẦU. Phiên mới đọc mục trên cùng để làm tiếp.

## 2026-12-12 (lần 33) — Chuyển sang Cloudflare Workers (OpenNext)
- **Đã làm (nhánh `cloudflare-workers`):** ADR 0011; `wrangler.jsonc` thành cấu hình Worker (main `.open-next/worker.js`, assets, `nodejs_compat`, vars không bí mật, binding D1 giữ cho migrate); `open-next.config.ts`; script `cf:build` / `cf:deploy` / `cf:preview`; `lib/db.ts` chặn fallback SQLite ở production. Code dữ liệu không đổi (D1 REST, R2 S3).
- **Chưa kiểm:** chưa build được trong phiên (môi trường không cài được package). Next 16.5 + `proxy.ts` (Node middleware) với OpenNext cần xác nhận khi build trên Cloudflare.
- **Bước tiếp theo:** tạo Worker từ repo trên Dashboard (build `npm run cf:build`, deploy `npm run cf:deploy`), đặt secret, gắn domain, kiểm Firebase, đổi URL webhook Pay2S + referrer Firebase.

## 2026-12-08 (lần 32) — Tự xuất Excel khi có tịch mới
- **Đã làm:** `/admin/tich` tự refresh 10s khi xem phiên hôm nay; `components/auto-export-tich.tsx` so id tịch lớn nhất với mốc lưu ở localStorage, có tịch mới (kể cả chờ nhận tiền) → tự tải Excel trang (dùng chung `exportTables` tách từ nút Xuất Excel), tên file `08-12-2026 A001 - Sáng - 0042.xlsx` (`tichFileName` trong lib/time.ts, theo tịch mới nhất, id tịch đệm 4 số). Lần đầu mở trên máy chỉ ghi mốc; mốc lưu riêng theo tài khoản (`tich-max-id-<user id>`) để admin và moderator dùng chung máy không lẫn nhau.
- **Chưa kiểm:** chưa mở trình duyệt. Chrome có thể hỏi "Cho phép tải nhiều tệp" lần đầu — phải bấm Cho phép. Lint + build + test qua.

## 2026-12-08 (lần 31) — Tự đổi mật khẩu + tick đồng ý khi nộp tịch
- **Đã làm:** action `changePassword` (app/login/actions.ts) cho đại lý + moderator: kiểm mật khẩu cũ, mới ≥ 6 ký tự, nhập lại khớp; ghi cả `password_hash` và `password_enc` (admin vẫn xem lại đúng). Form `components/password-form.tsx` ở cuối `/dai-ly/ho-so`; moderator có trang `/admin/mat-khau` + mục menu "Đổi mật khẩu" (chỉ moderator thấy). Nộp tịch phải tick "Tôi đã kiểm tra và đồng ý" (form `required` + server kiểm). QR chi trả thưởng (`/admin/chi-tra`, `/admin/in?kind=win`) nội dung `CN TT <mã đại lý> <transaction id>` (`winPayoutContent` trong lib/vietqr.ts); QR hoa hồng giữ chỉ transaction id.
- **Chưa kiểm:** chưa mở trình duyệt. Lint + build + test qua.
- **Bước tiếp theo:** như mục lần 29.

## 2026-12-07 (lần 30) — Xổ loto: 20 mã dự thưởng, giải do admin gán
- **Đã làm:** Xác nhận `drawLoto` chọn 20 mã, ít hơn thì lấy hết (thêm test 7 mã → xổ 7). Sửa câu chữ nút/xác nhận/thông báo: "mã dự thưởng (ít hơn 20 thì lấy tất cả)". Giải vẫn gõ tự do, admin gán bao nhiêu giải cũng được (chủ dự án chốt, cập nhật SPEC).
- **Đang dở:** không.
- **Bước tiếp theo:** như mục lần 29.

## 2026-12-07 (lần 29) — Tịch theo phiên hiện mọi đại lý
- **Đã làm:** `/admin/tich` (danh sách + Excel) mặc định "Tất cả" liệt kê mọi đại lý trong phạm vi: tịch đã nộp như cũ + đại lý chưa nộp (nhãn đỏ "Chưa nộp tịch"). Thêm bộ lọc "Chưa nộp tịch (n)". Tổng đã xác nhận/chờ luôn tính trên toàn phiên.
- **Chưa kiểm:** chưa mở trình duyệt. Lint + build + test qua.

## 2026-12-07 (lần 28) — Chi trả thưởng hiện mọi đại lý
- **Đã làm:** `/admin/chi-tra` (danh sách + Excel) và trang in `/admin/in?kind=win` liệt kê **mọi đại lý trong phạm vi** (moderator chỉ thấy đại lý được giao): trúng chưa chi (có QR), đã chi, rồi đại lý không trúng (dòng mờ "Không trúng"; đợt chưa công bố → "Chưa công bố kết quả"). SPEC thêm quy tắc.
- **Chủ dự án nhấn mạnh:** tuyệt đối cấm tự ý ẩn data.
- **Chưa kiểm:** chưa mở trình duyệt xem trang/PDF. Lint + build + test qua.

## 2026-12-07 (lần 27) — Mua số lớn: popup hoá đơn cuộn được + in, danh sách có phân trang/lọc
- **Đã làm:** popup hoá đơn ở `/dai-ly/ghi-cuoc` (vd 15 triệu → 150 mã) cuộn bên trong khung, nút **In** + **Đóng** luôn thấy ở đáy; mã dự thưởng xếp 2 cột. Bấm In chỉ in hoá đơn (header/menu đại lý và phần trang phía sau ẩn khi in, hoá đơn in đủ không cắt). "Mã loto hôm nay" có ô tìm (mã/tên/số ĐT) + lọc Tất cả/Hợp lệ/Chưa ghi tên/Đã huỷ + phân trang 20 mã; "Các lần đã bán" phân trang 20 dòng. Lưu tên người nhận mã giữ nguyên trang/bộ lọc và cuộn về danh sách mã (thông báo hiện ngay trong khung mã loto). Excel mã loto xuất theo bộ lọc đang chọn.
- **Chưa kiểm:** chưa mở trên điện thoại/máy in thật (popup cuộn, bản in nhiều trang). Lint + build + test qua.

## 2026-12-07 (lần 26) — Câu chữ app đại lý dễ hiểu
- **Đã làm:** viết lại chữ trong app đại lý cho người không rành công nghệ: bỏ "Mã GD/Mã CK/STK/SĐT/R2", câu ngắn, có hướng dẫn việc cần làm (quét QR, gọi admin…). Lỗi hiện ra (nhập tiền, hồ sơ, đăng nhập, ảnh, ngoài giờ/tạm khoá/đóng phiên) đổi thành câu thân thiện. Nhãn "Chờ duyệt" → "Chờ nhận tiền" (cả bộ lọc admin). Ô SĐT bật bàn phím số.
- **Chưa kiểm:** chưa mở trên điện thoại xem chữ dài có bị tràn không. Lint + build + test qua.

## 2026-12-07 (lần 25) — Trang chi trả trúng thưởng
- **Đã làm (commit `6d83888`, đã push):** `/admin/chi-tra` bỏ khối "Tịch trong đợt" + Excel tịch (tịch xem ở `/admin/tich`), chỉ còn danh sách cần chi. Khoản chưa chi hiện QR VietQR (STK đại lý, đúng số tiền, ND = mã CK); đã chi chỉ ẩn QR, **không ẩn dòng**. Trang tự refresh 10s khi còn khoản chưa chi để thấy webhook tiền ra xác nhận "đã chi" (logic khớp mã + số tiền đã có sẵn trong `processBankTxn`). Trang in `/admin/in` (PDF, dùng chung cho hoa hồng) trước chỉ lấy khoản `pending` → nay hiện đủ mọi khoản + cột Trạng thái, QR chỉ cho khoản chưa chi, dòng tổng có đã chi / còn phải chi. Excel vốn đã đủ mọi khoản.
- **Chủ dự án nhấn mạnh:** Excel/PDF/danh sách chi phải hiện toàn bộ khoản, không tự ẩn; đã chi thì chỉ ẩn QR.
- **Chưa kiểm:** chưa mở trình duyệt xem trang/PDF; chưa có giao dịch tiền ra thật qua Pay2S (giả định `transferType` = `"OUT"`, khác thì bị bỏ qua + log cảnh báo) — nên chuyển thử 1 khoản nhỏ. Lint + build + test qua.

## 2026-12-07 (lần 24) — Bật Pay2S + đổi tài khoản nhận tiền
- **Đã làm:** `PAY2S_WEBHOOK_TOKEN` đặt trên Vercel production + `.env.local`, đã redeploy. Thử `POST /api/webhooks/pay2s`: không/sai token → 401, đúng token + danh sách rỗng → 200 `{"success":true}`. Tài khoản nhận tiền admin (bảng `settings` trên D1) đổi sang ACB (bin 970416) · 6348247 · NGUYEN THI THANH TUYEN.
- **Chưa kiểm:** chưa có giao dịch thật đi qua webhook (khớp mã GD + số tiền); cần chuyển thử 1 khoản nhỏ. Hook trên Pay2S phải trỏ `https://co-nhon-gameshow.vercel.app/api/webhooks/pay2s`.

## 2026-12-07 (lần 23) — Nội dung chuyển khoản tịch
- **Đã làm:** QR + dòng "Nội dung" ở trang tịch đổi thành `CONHON <mã đại lý> <mã GD>`. Webhook giữ nguyên: lấy mọi dãy 6 số trong nội dung, khớp mã GD + số tiền, nên đại lý gõ tay sai phần chữ vẫn xác nhận được. Thêm test. SPEC sửa theo (chủ dự án yêu cầu).
- **Lưu ý:** mã đại lý không nên là đúng 6 chữ số (sẽ bị thử như một mã GD; chỉ khớp nhầm khi trùng mã tịch chờ khác *và* trùng số tiền).

## 2026-12-07 (lần 22) — Màn Mua của đại lý
- **Đã làm:** khung Bán không còn sticky, nằm cuối form. Chặn lưu khi tổng 0đ: nút Bán mờ (disabled) + server action báo "Chưa nhập tiền con nào". SPEC đã sửa theo (chủ dự án đồng ý).
- **Chưa kiểm:** chưa thử trên điện thoại thật; lint + build + test qua.

## 2026-12-07 (lần 21) — Moderator
- **Đã làm:** [ADR 0010](adr/0010-moderator.md). Role `mod` + cột `users.moderator_id` (migration `0007_moderator.sql` dựng lại bảng users, đã thử trên DB có dữ liệu: giữ id, không lỗi khoá ngoại). `agentScope(u)` + `agentsById(u)` trong `lib/data.ts` lọc theo đại lý được giao; `requireUser(STAFF)` cho trang/action dùng chung. Trang `/admin/moderator`: tạo, sinh mật khẩu, khoá, tick giao đại lý. Moderator vào `/admin/tich`; menu ẩn mục chỉ admin. Nhật ký SSE lọc theo đại lý; ảnh `/api/files` cho moderator xem ảnh đại lý của mình; FCM nộp tịch gửi cả moderator. Test phạm vi trong `lib/data.test.ts`.
- **Bước tiếp:** chạy `npm run db:migrate` (0007) trên D1 **trước** khi deploy.
- **Chưa kiểm:** chưa mở trình duyệt đăng nhập bằng moderator; lint + build + test qua.
- **Bỏ qua:** moderator không xem Tổng quan/Kết quả/Loto (con trúng vẫn thấy ở Chi trả); trang chi tiết đại lý chưa hiện tên moderator.
 — Tăng tốc trang admin
- **Nguyên nhân chậm:** function Vercel chạy ở iad1 (Mỹ) trong khi D1 ở APAC; mỗi câu SQL là 1 HTTP request tới D1 REST API (~0.3–0.6s); các trang chờ query lần lượt (tổng quan 5 lượt).
- **Đã làm:** `vercel.json` `regions: ["sin1"]`; `getUser` bọc React `cache()` (layout + trang dùng chung 1 query); mọi trang admin gộp `requireUser` + query vào `Promise.all` (tổng quan 5→2 lượt, chi trả/loto/kết quả/tịch/in còn 1 lượt).
- **Bước tiếp theo:** deploy rồi đo lại (header `x-vercel-id` phải có `sin1`). Còn chậm hoặc gặp lỗi 429 (REST API giới hạn ~1200 req/5 phút) → cân nhắc Worker có binding D1 làm proxy, cần ADR thay ADR 0001.

## 2026-12-07 (lần 19) — Xuất Excel mọi trang
- **Đã làm:** nút "Xuất Excel" chung ở layout admin (đầu trang) và đại lý (header), chỉ hiện khi trang có `table[data-sheet]`. `components/export-table.tsx` = bảng ẩn (ô số là số thật). Đã thêm cho: admin tổng quan, tịch, chi trả, kết quả, loto, hoa hồng (+ chi tiết), báo cáo, nhật ký, đại lý (+ chi tiết, không xuất mật khẩu), câu thai; đại lý trang chủ, Mua, nộp tịch, lịch sử, chi tiết tịch. Bỏ qua: đăng nhập, hồ sơ, cài đặt, trang in.
- **Chưa kiểm:** chưa mở trình duyệt bấm xuất từng trang; lint + build + test qua.

## 2026-12-07 (lần 18) — Excel chi tiết hoa hồng từng đại lý
- **Đã làm:** `/admin/hoa-hong` bấm tên đại lý → `/admin/hoa-hong/[id]`: bảng theo Ngày → phiên Sáng/Chiều → từng con (tiền mua, % HH 10%/0%, tiền HH), dòng tổng phiên, tổng ngày, tổng cả mùa; nút "Xuất Excel" (1 file/đại lý, ô tiền là số). Hàm mới `seasonCommissionDetail` trong `lib/data.ts`, `seasonCommissions` dùng lại nó.
- **Chưa kiểm:** chưa mở trình duyệt / mở file Excel thật; lint + build + test qua.

## 2026-12-07 (lần 17) — Chi trả hiện tịch chưa xác nhận
- **Đã làm:** `/admin/chi-tra` hiện mọi tịch của đợt (đại lý, mã GD, tiền, trạng thái, nút Xác nhận tay cho tịch chờ, link sang `/admin/tich`), lọc Tất cả / Đang chờ / Đã xác nhận (`?status=`), hiện cả khi đợt chưa công bố kết quả. Xác nhận sau khi đã công bố thì vẫn phải bấm "Tính lại" để cập nhật chi trả.
- **Chưa kiểm:** chưa mở trình duyệt; lint + build + test qua.

## 2026-12-07 (lần 16) — Nộp tịch hiện 36 con, bỏ chữ "cược"
- **Đã làm:** trang nộp tịch báo "Đã nộp N tịch trong đợt" + tổng từng con đủ 36 con (con không có = 0đ); chi tiết tịch cũng liệt kê đủ 36 con. Chữ hiển thị "ghi cược"/"cược" đổi thành "Mua"/"bán" (menu, tiêu đề, thông báo, nhật ký). Route `/dai-ly/ghi-cuoc` và tên bảng/biến giữ nguyên.
- **Chưa kiểm:** chưa mở trình duyệt; lint + build + test qua.

## 2026-12-07 (lần 15) — Banner Tết
- **Đã làm:** `TetBanner` trong `components/ui.tsx` ("Cổ Nhơn Bồng Sơn · Tết Đinh Mùi", nền đỏ chữ vàng), hiện đầu trang chủ đại lý (`/dai-ly`) và admin (`/admin`).
- **Chưa kiểm:** chưa mở trình duyệt; lint + build + test qua.

## 2026-12-07 (lần 14) — Lượt mua trên hoá đơn, nút Bán, hoa hồng ≥ 21 con
- **Đã làm:** hoá đơn ghi cược hiện badge "Lượt N" (lần ghi thứ N trong ngày của đại lý, tính cả dòng đã xoá); nút "Lưu" ghi cược đổi thành "Bán". [ADR 0009](adr/0009-hoa-hong-21-con.md): hoa hồng cần ≥ 21 con (`MIN_ANIMALS_FOR_COMMISSION`), form nộp tịch hiện cảnh báo vàng khi ≤ 20 con; test cập nhật theo ngưỡng mới.
- **Lưu ý:** báo cáo/hoa hồng của đợt cũ tính lại theo ngưỡng mới (đợt đúng 20 con giờ = 0).
- **Chưa kiểm:** chưa mở trình duyệt; lint + build + test qua.

## 2026-12-07 (lần 13) — Nộp tịch điền sẵn + sửa chọn ảnh trên mobile
- **Đã làm:** `/dai-ly/nop-tich` điền sẵn grid = sổ ghi cược của đợt − tịch đã nộp đợt đó (`unpaidLines` trong `lib/settlement.ts`, có test); đại lý vẫn sửa/thêm được.
- **Sửa ảnh phải chọn 2 lần (`components/image-input.tsx`):** (1) nén ảnh bằng `<img>` thay `createImageBitmap` (Safari iOS cũ lỗi → ảnh không hiện preview); lỗi nén thì dùng ảnh gốc; (2) huỷ hộp chọn ảnh lần 2 không còn xoá ảnh đã chọn; (3) nộp tịch lỗi → React reset form làm mất file nhưng preview vẫn hiện, bấm nộp lại bị chặn im lặng → giờ gắn lại file sau reset.
- **Chưa kiểm:** chưa thử trên điện thoại thật; lint + build + test qua.

## 2026-12-07 (lần 12) — Gán câu thai cho đợt sắp tới ở Tổng quan
- **Đã làm:** thẻ đợt "Chưa diễn ra" ở `/admin` vẫn khoá/blur, nhưng ô chọn câu thai nằm ngoài lớp khoá → hết phiên/đóng phiên là gán ngay câu thai cho đợt sau được.
- **Chưa kiểm:** chưa mở trình duyệt; lint + build + test qua.

## 2026-12-07 (lần 11) — Admin xem lại mật khẩu đại lý
- **Đã làm:** [ADR 0008](adr/0008-admin-xem-lai-mat-khau.md): cột `users.password_enc` (migration 0006), mật khẩu đại lý mã hoá AES-256-GCM (khoá từ `SESSION_SECRET`); trang chi tiết đại lý hiện username + mật khẩu. Đại lý cũ hiện "chưa lưu" → bấm Tạo lại mật khẩu. Kèm: danh sách tịch ở chi tiết đại lý hiện các con.
- **Bước tiếp:** chạy `npm run db:migrate` (0006) trên D1 **trước** khi deploy.
- **Chưa kiểm:** chưa mở trình duyệt; lint + build + test qua.

## 2026-12-07 (lần 10) — Nhật ký realtime có nộp tịch
- **Đã làm:** `submitTich` trước đây không ghi log Firestore → thêm event `tich` (mã GD, các con, tổng), trang Nhật ký hiện nhãn "Nộp tịch". SPEC mục Nhật ký thêm "nộp tịch".
- **FCM:** kiểm tra bằng script: 2 token admin hợp lệ, gửi thử thành công 2/2. Lưu ý: token gắn theo thiết bị — đăng nhập đại lý trên cùng trình duyệt với admin sẽ chuyển token đó sang đại lý, admin không còn nhận thông báo trên máy đó.
- **Chưa kiểm:** chưa nộp tịch thật trên production để xem log/thông báo.

## 2026-12-07 (lần 9) — Ghi cược nhiều con 1 lần
- **Đã làm:** form ghi cược đổi từ "chọn 1 con + 1 ô tiền" sang lưới 36 con có ô tiền từng con (tách `components/animal-amount-grid.tsx`, dùng chung với nộp tịch), thanh tổng dính đáy, bấm Lưu 1 lần. 1 lần ghi = 1 dòng `bet_logs` với cột mới `lines` (JSON {con: tiền}), `amount` = tổng, mã loto = floor(tổng/100K). Migration `0004_bet_log_lines.sql` chép con/tiền dòng cũ vào `lines`. Sổ ghi cược, chi tiết đại lý, nhật ký realtime hiện danh sách con. Event Firestore `bet`/`delete_bet` đổi `animal` → `lines` (live-log vẫn đọc được event cũ).
- Ô tiền (ghi cược + nộp tịch) tối đa 6 chữ số nghìn đồng (`MAX_K` trong `lib/money.ts`, chặn cả client và server). Ghi cược có badge 10K/20K/50K/100K: chạm ô con rồi chạm badge để điền.
- Lưu ghi cược xong → redirect `?bill={id}` → popup hoá đơn (con + tiền, tổng, người chơi, giờ, đại lý, danh sách mã dự thưởng) để chụp màn hình; "Đóng" quay về trang. Mở lại được bằng `?bill=` (chỉ dòng của chính đại lý).
- Đã migrate 0004 trên D1 (2026-12-07).
- **Bước tiếp:** chạy `npm run db:migrate` trên D1 **trước** khi deploy.
- **Chưa kiểm:** chưa mở trình duyệt (cần tài khoản đại lý); lint + build + test qua.

## 2026-12-07 (lần 8) — Sửa lỗi đại lý không đăng nhập được
- **Nguyên nhân:** form sửa đại lý có ô "Đặt lại mật khẩu" (type=password); trình duyệt tự điền/gợi ý mật khẩu vào đó, admin bấm "Lưu" → ghi đè mật khẩu vừa sinh. Đã bỏ ô này + nhánh đổi mật khẩu trong `updateAgent`; đặt lại mật khẩu chỉ qua nút "Tạo lại mật khẩu" (đúng SPEC).
- **Kiểm:** Playwright trên SQLite tạm: tạo đại lý 6 số → sinh tài khoản → bấm Lưu form → đăng nhập đại lý vào `/dai-ly`. lint + build + test qua.
- **Lưu ý:** đại lý `TEST01` trên production: mật khẩu hiện tại là lần "Tạo lại" gần nhất; tạo lại thêm 1 lần sau khi deploy rồi đăng nhập thử.

## 2026-12-07 (lần 7) — Tổng quan admin hiện cả mùa
- **Đã làm:** `/admin` liệt kê mọi ngày từ `season_start` → `season_end` (thêm hôm nay nếu ngoài mùa; chưa cấu hình mùa thì chỉ hôm nay; tối đa 62 ngày), mỗi ngày 1 hàng: thẻ sáng – thẻ chiều. Hôm nay viền xanh + nhãn "Hôm nay" + link "Tới hôm nay". Đợt chưa diễn ra phủ blur + `inert` (không bấm được, kể cả gán câu thai — gán trước vẫn làm ở `/admin/cau-thai`). Đợt cũ giữ nguyên để xem/sửa lịch sử. Truy vấn theo khoảng `BETWEEN` (không vướng giới hạn tham số D1).
- **Chưa kiểm:** chưa mở trình duyệt xem thật (cần mật khẩu admin); lint + build + test qua.

## 2026-12-07 (lần 6) — Nút công bố/xổ luôn hiện
- **Đã làm:** `/admin/ket-qua`: lưới chọn con + nút "Công bố con trúng" luôn hiện, bị khoá (fieldset disabled) khi đợt chưa đóng hoặc đã công bố. `/admin/loto`: nút "Xổ" luôn hiện, khoá khi đợt chiều chưa đóng / chưa có mã / đã xổ; thẻ "Mã trúng · gán giải" luôn hiện. Server action vẫn tự kiểm tra như cũ.
- Trang tổng quan `/admin` làm được hết, không cần vào trang con: thẻ mỗi đợt có ô chọn câu thai + lưới chọn con + nút "Công bố con trúng", vẫn giữ link Xem tịch/Công bố/Loto/Chi trả để xem lịch sử; thẻ đợt chiều có nút xổ loto + danh sách mã trúng gán giải tại chỗ. Form dùng chung ở `components/draw-forms.tsx` (cả trang Kết quả/Loto dùng lại); `drawLotoAction` nhận `back`.

## 2026-12-07 (lần 5) — Sửa responsive + thanh loading
- **Đã làm:** Hết tràn ngang mobile (nguyên nhân: nội dung CK dài không khoảng trắng ở "Giao dịch chưa khớp" làm cả trang rộng 736px): `body { overflow-wrap: break-word }` + `min-w-0`/`shrink-0` ở các hàng flex có tiền/badge; `main` admin bỏ `w-full` (tràn ngang desktop 768–1264px do cộng `md:ml-60`); Badge không xuống dòng; nút "Nộp tịch & lấy mã QR" trước bị chữ trắng trên nền trắng; form lọc Báo cáo/Đổi giờ 3 cột tới `xl`. `components/nav-progress.tsx` (gắn ở root layout): thanh loading trên cùng khi bấm link nội bộ/submit form, khoá nút form đang gửi; form `useActionState` gắn `data-no-progress` (tự hiện spinner).
- **Kiểm tra:** Playwright quét mọi trang admin + đại lý ở 400/768/1024/1440px với dữ liệu dài: scrollWidth = viewport; thanh loading bật/tắt đúng với link, server action (kể cả redirect về cùng URL), form GET, nút back.

## 2026-12-07 (lần 5) — Đóng phiên khẩn cấp + tạm khoá đại lý
- **Đã làm:** T25. `agentSession(u)` trong `lib/data.ts` gom 3 lý do chặn (tạm khoá / admin đóng phiên / ngoài giờ), dùng ở mọi action + trang đại lý. Nút "Đóng phiên/Mở lại phiên" ở `/admin`; ô "Tạm khoá thao tác" ở chi tiết đại lý, badge "Tạm khoá" ở danh sách. lint + build + 32 test qua.
- **Đã migrate:** `0002_pause.sql` đã chạy lên D1 production (2026-12-07) trước khi push.

## 2026-12-07 (lần 4) — Webhook Pay2S
- **Đã làm:** ADR 0007 (Pay2S thay VietinBank). `POST /api/webhooks/pay2s` (`lib/pay2s.ts` + test): Bearer token `PAY2S_WEBHOOK_TOKEN`, IN → tịch, OUT → chi trả, dùng lại `processBankTxn` (chống trùng + khớp mã/số tiền). Git author repo = `nadtech-app` (Vercel chặn commit của tác giả khác).
- **Đang dở:** chủ dự án tạo Hook trên Pay2S + thêm `PAY2S_WEBHOOK_TOKEN` vào Vercel; thử giao dịch thật vào/ra.
- **Lưu ý:** docs Pay2S không ghi giá trị `transferType` tiền ra — đang giả định "OUT"; giá trị khác bị bỏ qua (log `console.warn` trên Vercel).

## 2026-12-07 (lần 3) — Sidebar admin + GitHub
- **Đã làm:** Menu admin thành sidebar bên trái (`components/admin-sidebar.tsx`), mobile dùng hamburger mở drawer. `git init`, repo private `nadtech-app/co-nhon-gameshow`, Vercel project đã link GitHub → push `main` là tự deploy production.
- **Bước tiếp theo:** như mục dưới (xác nhận thông báo đại lý, xoá dữ liệu thử `TEST01`).

## 2026-12-07 (lần 2) — Firestore log + FCM + deploy
- **Đã làm:** ADR 0006. Firebase project `co-nhon-gameshow` (Firestore asia-southeast1, FCM, service account key trong `.env.local` + Vercel env). Log bán cược/xoá cược/sửa mã → `agent_logs` (`lib/firestore.ts`), trang `/admin/nhat-ky` (SSE + onSnapshot). FCM: `lib/push.ts`, `components/push-register.tsx` (xin quyền lúc bấm Đăng nhập, vào app tự lưu token vào Firestore, đăng xuất xoá token; nút chuông ở header), `public/firebase-messaging-sw.js`; nộp tịch → admin, đã chi → đại lý. API key chỉ cho `conhon-gameshow.vercel.app` + localhost. Deploy production, alias `conhon-gameshow.vercel.app` (`conhon.vercel.app` đã bị người khác dùng).
- **Kết quả:** lint + build + 27 test qua; thử thật: ghi Firestore → onSnapshot nhận; server gọi FCM thành công (token giả bị từ chối đúng mã lỗi).
- **Cập nhật:** đã có `CLOUDFLARE_API_TOKEN` (Vercel + `.env.local` → **chạy local giờ ghi thẳng D1 production**). Admin đã tạo trên D1. Production `conhon-gameshow.vercel.app` công khai (tên miền production không bị Deployment Protection). Đã test thật trên production: đăng nhập, tạo đại lý `TEST01` + sinh tài khoản, ghi cược/sửa mã/xoá cược → Nhật ký realtime; token FCM admin tự lưu khi đăng nhập; gửi FCM tới admin thành công. `npm run push-test`: liệt kê token + bắn thông báo thử.
- **Đang dở:** xác nhận thông báo hiện trên máy đại lý; xoá đại lý thử `TEST01` + dữ liệu thử sau khi test xong.
- **Bước tiếp theo:** có token → thêm env → `vercel deploy --prod` → `npm run create-admin -- admin@gmail.com <mk>` → tắt Deployment Protection (Settings → Deployment Protection) → bấm chuông bật thông báo ở cả admin và đại lý → nộp tịch / đánh dấu đã chi để kiểm 2 chiều.

## 2026-12-07 — Tài khoản admin + sinh tài khoản đại lý
- **Đã làm:** Tạo admin `admin@gmail.com` trên SQLite local (`npm run create-admin`, mật khẩu do chủ dự án cung cấp). Form tạo đại lý bỏ username/password; trang chi tiết đại lý có nút "Tạo tài khoản đăng nhập" (username = mã đại lý viết thường, mật khẩu 8 ký tự ngẫu nhiên, hiện 1 lần; bấm lại = đặt lại). Đại lý chưa có tài khoản lưu username tạm `_…` + hash rỗng. SPEC đã cập nhật.
- **Bước tiếp theo:** khi có token D1 (T23) chạy lại `npm run create-admin -- admin@gmail.com <mật khẩu>` để tạo admin trên D1. Nên đổi sang mật khẩu mạnh trước khi chạy thật.

## 2026-12-05 (lần 7) — T02–T21
- **Đã làm:** Toàn bộ app: đăng nhập + proxy, đại lý (ghi cược + mã loto, nộp tịch + QR VietQR, lịch sử, hồ sơ), admin (tổng quan, tịch + xác nhận tay, kết quả + câu thai, chi trả + trang in PDF, hoa hồng cuối mùa, loto, báo cáo + Excel, đại lý, câu thai, cài đặt), webhook ngân hàng chung, route ảnh có kiểm quyền. DB: SQL thuần, `lib/db.ts` tự chọn D1 REST (có token) hoặc SQLite local; migration `migrations/0001_init.sql` đã apply lên D1 thật. R2 dùng key của nad-company-1 (đã thử ghi/đọc bucket mới).
- **Kết quả:** lint + build + 25 test qua. Chạy thử local qua form thật: đăng nhập, nộp tịch → webhook xác nhận (sai tiền/trùng bị bỏ qua) → công bố con 1 → chi 280.000đ → webhook tiền ra → "đã chi"; ghi cược 250K → 2 mã loto.
- **Đang dở:** T23 deploy — chờ `CLOUDFLARE_API_TOKEN`.
- **Bước tiếp theo:** có token → `vercel env add CLOUDFLARE_API_TOKEN` (production) + thêm vào `.env.local` → `vercel deploy --prod` → `npm run create-admin -- <user> <pass>` (ghi lên D1 vì `.env.local` có token). Sau đó T22 (VietinBank).
- **Lưu ý:** Local dev: `npm run dev` dùng SQLite `.data/dev.sqlite` khi `.env.local` chưa có token; có token thì dev ghi thẳng lên D1 production — cẩn thận. Tạo admin: `npm run create-admin -- <user> <pass>`. Migrate D1: `npm run db:migrate`.

## 2026-12-05 (lần 6) — T01
- **Đã làm:** T01. Khởi tạo Next.js 16.5 (App Router, TS, Tailwind 4, ESLint), font Be Vietnam Pro, Font Awesome 6 từ CDN, `suppressHydrationWarning` trên html/body, vitest + test mẫu (`lib/money.test.ts`). `CLAUDE.md` nạp `@AGENTS.md` (luật Next.js 16, đọc docs trong `node_modules/next/dist/docs/`). `.gitignore` cho phép commit `.env.example`.
- **Kết quả:** `npm run lint && npm run build && npm test` qua.
- **Đang dở:** —
- **Bước tiếp theo:** `/feature` → T02 (token D1 cho Vercel + key R2 + `.env.local`/`.env.example`).
- **Lưu ý:** Repo chưa `git init`. Khi thêm import alias `@/` vào code có test thì cần `vitest.config.ts` để resolve alias.

## 2026-12-05 (lần 5)
- **Đã làm:** Chốt chi tiết hoa hồng, lợi nhuận, mùa gameshow, mã loto (ADR 0005); thêm T21a (chi hoa hồng cuối mùa); cập nhật T08, T11b, T17b, T20b, T21.
- **Bước tiếp theo:** `/feature` → T01.
- **Lưu ý:** Mã loto vượt quota được cắt ngay trước khi xổ, không cắt sau mỗi lần xác nhận tịch (lý do ghi trong ADR 0005).
- **Chốt thêm:** ngưỡng hoa hồng làm tròn lên nghìn; số tiền QR/PDF/webhook = số đã lưu; chi HH cuối mùa dùng chung cơ chế chi trả. Không còn câu hỏi chặn task (trừ T22 chờ VietinBank).

## 2026-12-05 (lần 4)
- **Đã làm:** Thêm tính năng mã dự thưởng loto (ADR 0004), task T11b + T20b.
- **Bước tiếp theo:** chủ dự án trả lời Câu hỏi mở 2–11; `/feature` → T01 làm được ngay.

## 2026-12-05 (lần 3)
- **Đã làm:** Thêm quy tắc hoa hồng (ADR 0003), task T17b, cập nhật T21.
- **Bước tiếp theo:** chủ dự án trả lời Câu hỏi mở 2–5 (hoa hồng) trong SPEC; `/feature` → T01 làm được ngay.

## 2026-12-05 (lần 2)
- **Đã làm:** Cập nhật SPEC theo câu trả lời của chủ dự án; thêm ADR 0001 (Vercel + D1 + R2), ADR 0002 (mô hình tịch); khảo sát ngân hàng vào `docs/ngan-hang.md`; thêm yêu cầu báo cáo doanh thu/lợi nhuận; viết lại TASKS (T01–T23).
- **Đang dở:** —
- **Bước tiếp theo:** `/feature` → T01, rồi phần còn lại của T02 (token + env).
- **Hạ tầng đã tạo:** wrangler đã đăng nhập; D1 `co-nhon-gameshow` (id `d4aef257-fa34-4537-9f04-fabe898bac96`, APAC); R2 bucket `co-nhon-gameshow` (APAC). Chốt: VietinBank (tạm), báo cáo lọc khoảng ngày + buổi, xuất Excel.
- **Lưu ý:** env nad-company-1 chỉ có key S3 của R2 (`R2_*`), không có Cloudflare API token. Vercel gọi D1 phải qua REST API, nên cần token có quyền D1.

## 2026-12-05
- **Đã làm:** Khởi tạo quy trình từ prompt gốc (repo trống). Lưu ảnh mẫu tịch vào `docs/assets/mau-tich.jpg`.
