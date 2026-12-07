// Sinh checklist-kiem-thu.html; in PDF bằng Chrome headless (xem lệnh ở cuối file).
import { writeFileSync } from "node:fs";

const parts = [
  {
    title: "PHẦN 1 — ADMIN",
    who: "Đăng nhập bằng tài khoản admin@gmail.com. Admin dùng được mọi lúc, không bị giới hạn giờ.",
    groups: [
      ["Đăng nhập", [
        ["Đăng nhập bằng admin@gmail.com và mật khẩu đúng", "Vào được trang Tổng quan"],
        ["Thử nhập sai mật khẩu", "Báo lỗi, không vào được"],
        ["Bấm Đăng xuất", "Quay về trang đăng nhập"],
      ]],
      ["Cài đặt", [
        ["Nhập ngày bắt đầu và ngày kết thúc mùa gameshow", "Lưu được, mở lại vẫn đúng ngày"],
        ["Sửa giờ mở bán của 1 ngày (mặc định Sáng 08:30–13:30, Chiều 15:00–20:00)", "Ngày đó đổi giờ, các ngày khác giữ giờ mặc định"],
        ["Nhập tài khoản ngân hàng nhận tiền của admin", "Mã QR của đại lý chuyển tiền đúng vào tài khoản này"],
      ]],
      ["Đại lý", [
        ["Tạo đại lý mới (mã đại lý, thông tin)", "Đại lý hiện trong danh sách"],
        ["Bấm nút tạo tên đăng nhập + mật khẩu", "Hiện tên đăng nhập và mật khẩu, xem lại được ở trang chi tiết"],
        ["Bấm tạo lại mật khẩu", "Mật khẩu cũ hết dùng được, mật khẩu mới đăng nhập được"],
        ["Bấm Tạm khoá thao tác 1 đại lý", "Đại lý đó vẫn đăng nhập xem được nhưng không Mua, không nộp tịch được"],
        ["Mở khoá lại", "Đại lý thao tác bình thường (trong giờ bán)"],
      ]],
      ["Moderator", [
        ["Tạo moderator (tên, tên đăng nhập) và bấm tạo mật khẩu", "Moderator đăng nhập được"],
        ["Tick giao một vài đại lý cho moderator", "Mỗi đại lý chỉ thuộc 1 moderator"],
      ]],
      ["Tổng quan", [
        ["Xem số liệu của ngày / đợt", "Hiện đúng số tiền tịch, số đại lý"],
        ["Bấm Đóng phiên (khẩn cấp)", "Mọi đại lý không Mua, không nộp tịch, không sửa mã loto được"],
        ["Bấm Mở lại phiên", "Đại lý thao tác lại được nếu đang trong giờ bán"],
      ]],
      ["Tịch", [
        ["Chọn ngày + đợt, xem danh sách tịch", "Hiện đủ mọi đại lý; ai chưa nộp ghi chữ đỏ \"Chưa nộp tịch\""],
        ["Bấm xem ảnh tờ tịch giấy", "Mở được ảnh đại lý chụp"],
        ["Tịch chuyển tiền đúng số tiền + đúng mã", "Tự đổi sang \"Đã xác nhận\", không cần bấm"],
        ["Tịch tiền về trễ / thiếu / dư: bấm \"Xác nhận tịch\" bằng tay", "Đổi sang \"Đã xác nhận\", ghi lại ai duyệt, lúc nào"],
      ]],
      ["Kết quả", [
        ["Sau khi đợt đóng, chọn con trúng trên bảng 36 con", "Lưu được 1 kết quả cho đợt"],
        ["Thử công bố khi đợt chưa hết giờ", "Không cho công bố (trừ khi đang Đóng phiên khẩn cấp)"],
      ]],
      ["Chi trả thưởng", [
        ["Mở danh sách chi trả của đợt đã công bố", "Hiện mọi đại lý: trúng chưa chi, đã chi, không trúng — không ẩn ai"],
        ["Kiểm tra số tiền thưởng", "Tiền đặt con trúng × 28; con 5 (Chí Cao) × 68"],
        ["Quét QR của 1 khoản chưa chi", "Đúng tài khoản đại lý, đúng số tiền"],
        ["Chuyển tiền xong chờ vài giây", "Tự đổi sang \"Đã chi\", QR biến mất, dòng vẫn còn"],
        ["Bấm đánh dấu \"Đã chi\" bằng tay", "Đổi sang \"Đã chi\""],
        ["Bấm In → Lưu thành PDF", "Có tên, mã đại lý, con đặt, tiền đặt, tiền trúng, tổng, QR"],
      ]],
      ["Loto", [
        ["Khoảng 20h–21h bấm xổ loto", "Chọn ra 20 mã dự thưởng (ít hơn 20 thì lấy hết)"],
        ["Gán giải cho mã trúng", "Lưu được; số giải tuỳ admin"],
        ["Sau khi xổ, thử sửa tên trên mã", "Không sửa được nữa"],
      ]],
      ["Câu thai", [
        ["Sửa nội dung câu thai (1–50)", "Lưu được"],
        ["Gán câu thai cho từng đợt (có thể gán trước)", "Đại lý chỉ thấy khi đợt trước đã công bố kết quả"],
      ]],
      ["Báo cáo & Hoa hồng", [
        ["Lọc báo cáo theo ngày, buổi, đại lý, con", "Hiện doanh thu, trả thưởng, hoa hồng 10%, hội xuân 6%, lợi nhuận"],
        ["Mở Hoa hồng, bấm tên 1 đại lý", "Xem chi tiết theo ngày → buổi → từng con"],
        ["Hết mùa: in danh sách chi hoa hồng", "Có QR, chuyển xong tự đổi \"Đã chi\""],
      ]],
      ["Nhật ký & Thông báo", [
        ["Mở Nhật ký khi đại lý đang bán / nộp tịch", "Dòng mới tự hiện, không cần tải lại trang"],
        ["Đại lý nộp tịch", "Admin nhận được thông báo trên điện thoại / máy tính"],
      ]],
      ["Xuất Excel", [
        ["Bấm \"Xuất Excel\" ở các trang có bảng", "Tải về file đúng dữ liệu đang xem, không có mật khẩu"],
      ]],
    ],
  },
  {
    title: "PHẦN 2 — MODERATOR",
    who: "Đăng nhập bằng tài khoản moderator do admin tạo. Moderator chỉ quản lý các đại lý được admin giao.",
    groups: [
      ["Đăng nhập", [
        ["Đăng nhập bằng tên + mật khẩu admin đưa", "Vào được trang quản lý"],
        ["Xem menu bên trái", "Không có các mục chỉ admin làm: Tổng quan, Kết quả, Loto, Moderator, Câu thai, Cài đặt"],
      ]],
      ["Chỉ thấy đại lý của mình", [
        ["Mở danh sách Đại lý", "Chỉ hiện đại lý được giao"],
        ["Mở Tịch, Chi trả, Báo cáo, Hoa hồng, Nhật ký", "Chỉ có số liệu của đại lý được giao"],
        ["Thử mở trang của đại lý không được giao (dán đường link)", "Không xem được"],
      ]],
      ["Việc được làm", [
        ["Xác nhận tịch bằng tay cho đại lý của mình", "Đổi sang \"Đã xác nhận\", ghi lại người duyệt"],
        ["Đánh dấu \"Đã chi\" cho khoản thưởng", "Đổi sang \"Đã chi\""],
        ["Sửa thông tin đại lý của mình", "Lưu được"],
        ["Tạo lại mật khẩu đại lý của mình", "Đại lý đăng nhập được bằng mật khẩu mới"],
        ["Tạm khoá / mở khoá đại lý của mình", "Đại lý bị chặn / được thao tác lại"],
        ["Đại lý của mình nộp tịch", "Moderator nhận được thông báo"],
      ]],
      ["Việc KHÔNG được làm", [
        ["Tìm cách công bố kết quả, xổ loto, đóng phiên, tạo đại lý, sửa cài đặt", "Không có nút / không làm được"],
      ]],
      ["Xuất Excel", [
        ["Bấm \"Xuất Excel\"", "File chỉ có dữ liệu đại lý của mình"],
      ]],
    ],
  },
  {
    title: "PHẦN 3 — ĐẠI LÝ",
    who: "Nên kiểm tra trên điện thoại. Giờ bán: Sáng 08:30–13:30, Chiều 15:00–20:00 (nếu admin không đổi).",
    groups: [
      ["Đăng nhập & Hồ sơ", [
        ["Đăng nhập bằng tên + mật khẩu admin đưa", "Vào Trang chủ, thấy dòng báo đang mở bán hay chưa"],
        ["Vào Hồ sơ, nhập số Zalo, số điện thoại, email", "Lưu được"],
        ["Chọn ngân hàng trong danh sách, nhập số tài khoản", "Lưu được (không phải gõ tên ngân hàng)"],
        ["Thêm địa chỉ, ảnh CCCD (không bắt buộc)", "Bỏ trống vẫn lưu được"],
      ]],
      ["Mua (ghi lại vé bán cho khách)", [
        ["Nhập tên, số điện thoại khách, tiền từng con trên bảng 36 con, bấm Bán", "Hiện hoá đơn có \"Lượt N\""],
        ["Không nhập tiền con nào", "Nút Bán mờ, không bán được"],
        ["Bán tổng từ 100.000đ trở lên", "Có mã loto: cứ 100.000đ được 1 mã (5 số)"],
        ["Bán tổng dưới 100.000đ", "Không có mã loto"],
        ["Bấm In trên hoá đơn", "Chỉ in hoá đơn, đủ hết các mã"],
        ["Xoá 1 lần bán", "Lần bán và mã loto của lần đó bị huỷ"],
        ["Sửa tên / số điện thoại trên mã loto", "Sửa được cả ngày, kể cả ngoài giờ bán (trước khi xổ)"],
      ]],
      ["Nộp tịch", [
        ["Mở Nộp tịch", "Bảng 36 con đã điền sẵn tiền đã bán trong đợt"],
        ["Sửa / thêm tiền, chụp ảnh tờ tịch giấy", "Hiện tổng tiền phải nộp"],
        ["Thử nộp mà không có ảnh", "Không cho nộp"],
        ["Có dưới 21 con có tiền", "Màn hình báo trước: không được hoa hồng"],
        ["Bấm nộp → quét QR chuyển tiền", "QR đúng số tiền; nội dung CONHON + mã đại lý + mã 6 số"],
        ["Chuyển tiền xong chờ vài giây", "Tịch tự đổi từ \"Chờ nhận tiền\" sang \"Đã xác nhận\""],
        ["Thử sửa tịch đã nộp", "Không sửa được, chỉ nộp thêm tịch mới để bù"],
        ["Nộp tịch lần 2 trong cùng đợt", "Nộp được"],
      ]],
      ["Ngoài giờ bán", [
        ["Mở app ngoài giờ bán", "Không Mua, không nộp tịch được; báo rõ lý do"],
        ["Xem Lịch sử, kết quả, tiền được nhận", "Vẫn xem được"],
        ["Khi admin Đóng phiên hoặc tạm khoá mình", "Bị chặn như ngoài giờ, vẫn xem được"],
      ]],
      ["Lịch sử, kết quả, câu thai", [
        ["Mở Lịch sử", "Thấy các lần bán, các tịch đã nộp và trạng thái"],
        ["Xem con trúng và tiền thưởng của mình", "Đúng tiền đặt × 28 (con 5 × 68)"],
        ["Xem câu thai", "Chỉ hiện khi đợt trước đã có kết quả (đợt đầu mùa hiện ngay)"],
        ["Xem kết quả xổ loto", "Thấy mã dự thưởng và giải"],
        ["Admin chuyển tiền thưởng xong", "Đại lý nhận thông báo \"Đã chi\""],
      ]],
      ["Xuất Excel", [
        ["Bấm \"Xuất Excel\" ở đầu trang", "Tải về file đúng dữ liệu đang xem, chỉ của mình"],
      ]],
    ],
  },
];

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const box = '<span class="box"></span>';

const body = parts.map((p) => {
  let n = 0;
  const rows = p.groups.map(([g, items]) =>
    `<tr class="grp"><td colspan="6">${esc(g)}</td></tr>` +
    items.map(([todo, expect]) =>
      `<tr><td class="c">${++n}</td><td>${esc(todo)}</td><td>${esc(expect)}</td><td class="c">${box}</td><td class="c">${box}</td><td></td></tr>`
    ).join("")
  ).join("");
  return `<section><h2>${p.title}</h2><p class="who">${esc(p.who)}</p>
<table><colgroup><col style="width:5%"><col style="width:36%"><col style="width:33%"><col style="width:6%"><col style="width:6%"><col style="width:14%"></colgroup>
<thead><tr><th>STT</th><th>Việc cần làm thử</th><th>Kết quả đúng là</th><th>Đạt</th><th>Lỗi</th><th>Ghi chú</th></tr></thead>
<tbody>${rows}</tbody></table>
<p class="sign">Người kiểm tra: ............................................ &nbsp; Ngày: ....../....../2026 &nbsp; Ký tên: ....................</p></section>`;
}).join("");

writeFileSync(new URL("checklist-kiem-thu.html", import.meta.url), `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>Checklist kiểm tra — Cổ Nhơn Gameshow</title>
<style>
@page{size:A4;margin:14mm 12mm}
body{font-family:-apple-system,"Helvetica Neue",Arial,sans-serif;font-size:10.5pt;color:#1e293b;margin:0}
h1{font-size:18pt;margin:0 0 4px}
.intro{margin:0 0 6px;color:#475569}
.guide{border:1px solid #cbd5e1;border-radius:6px;padding:8px 12px;margin:10px 0 0;background:#f8fafc}
.guide li{margin:2px 0}
section+section{break-before:page}section{margin-top:14px}
h2{font-size:14pt;margin:0 0 4px;color:#b91c1c}
.who{margin:0 0 8px;color:#475569}
table{width:100%;border-collapse:collapse}
th,td{border:1px solid #94a3b8;padding:5px 6px;vertical-align:top}
th{background:#1e293b;color:#fff;font-weight:600;text-align:left}
thead{display:table-header-group}
tr{break-inside:avoid}
.grp td{background:#e2e8f0;font-weight:700}
.c{text-align:center}
.box{display:inline-block;width:13px;height:13px;border:1.5px solid #334155;border-radius:2px}
.sign{margin-top:14px}
</style></head><body>
<h1>Checklist kiểm tra app Cổ Nhơn Gameshow</h1>
<p class="intro">Dùng để thử lại từng chức năng trước khi chạy thật. Chia 3 phần: Admin, Moderator, Đại lý.</p>
<div class="guide"><b>Cách dùng:</b><ul>
<li>Làm theo cột <b>"Việc cần làm thử"</b>, rồi so với cột <b>"Kết quả đúng là"</b>.</li>
<li>Giống như mô tả → đánh dấu ô <b>Đạt</b>. Khác → đánh dấu ô <b>Lỗi</b> và ghi ngắn lại chuyện gì xảy ra ở cột <b>Ghi chú</b> (chụp màn hình gửi kèm càng tốt).</li>
<li>Các bước chuyển tiền nên thử với số tiền nhỏ.</li>
</ul></div>
${body}
</body></html>`);
// In PDF: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --no-pdf-header-footer --print-to-pdf=docs/checklist/checklist-kiem-thu.pdf docs/checklist/checklist-kiem-thu.html
