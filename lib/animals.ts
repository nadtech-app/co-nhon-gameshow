// 36 con theo mẫu tịch (docs/con-vat.md). Hằng số trong code thay cho bảng seed vì không bao giờ đổi.
export type Animal = { n: number; name: string; animal: string };

export const ANIMALS: Animal[] = [
  [1, "Chiếm Khôi", "Cá Trắng"],
  [2, "Bản Quế", "Con Ốc"],
  [3, "Vinh Sanh", "Con Ngỗng"],
  [4, "Phùng Xuân", "Con Công"],
  [5, "Chí Cao", "Con Trùn"],
  [6, "Khôn Sơn", "Con Cọp"],
  [7, "Chánh Thuận", "Con Heo"],
  [8, "Nguyệt Bửu", "Con Thỏ"],
  [9, "Hớn Vân", "Con Trâu"],
  [10, "Giang Từ", "Con Rồng Bay"],
  [11, "Phước Tôn", "Con Chó"],
  [12, "Quang Minh", "Con Ngựa"],
  [13, "Hữu Tài", "Con Voi"],
  [14, "Chỉ Đắc", "Con Mèo"],
  [15, "Tất Khắc", "Con Chuột"],
  [16, "Mậu Lâm", "Con Ong"],
  [17, "Trọng Tiên", "Con Hạc"],
  [18, "Thiên Thân", "Kỳ Lân"],
  [19, "Cấn Ngọc", "Con Bướm"],
  [20, "Trân Châu", "Hòn Đá"],
  [21, "Thượng Chiêu", "Con Én"],
  [22, "Song Đồng", "Con Cu"],
  [23, "Tam Hòe", "Con Khỉ"],
  [24, "Hiệp Hải", "Con Ếch"],
  [25, "Cửu Quan", "Con Quạ"],
  [26, "Thái Bình", "Con Rồng Nằm"],
  [27, "Hỏa Diệm", "Con Rùa"],
  [28, "Nhựt Thăng", "Con Gà"],
  [29, "Địa Lương", "Con Lươn"],
  [30, "Tỉnh Lợi", "Cá Đỏ"],
  [31, "Trường Thọ", "Con Tôm"],
  [32, "Vạn Kim", "Con Rắn"],
  [33, "Thanh Tiền", "Con Nhện"],
  [34, "Nguyễn Kiết", "Con Nai"],
  [35, "Nhứt Phẩm", "Con Dê"],
  [36, "An Sỹ", "Con Yêu"],
].map(([n, name, animal]) => ({ n: n as number, name: name as string, animal: animal as string }));

export const animalLabel = (n: number) => {
  const a = ANIMALS[n - 1];
  return a ? `${String(n).padStart(2, "0")} ${a.name} (${a.animal})` : n ? `#${n}` : "Chưa chọn con";
};

export const isAnimal = (n: number) => Number.isInteger(n) && n >= 1 && n <= 36;

/** Các con của 1 lần ghi cược, vd "01 Chiếm Khôi 100K · 02 Bản Quế 10K". */
export const linesLabel = (lines: Record<string, number>) =>
  Object.entries(lines)
    .map(([n, a]) => `${n.padStart(2, "0")} ${ANIMALS[Number(n) - 1]?.name ?? ""} ${(a / 1000).toLocaleString("vi-VN")}K`)
    .join(" · ") || "Chưa chọn con";
