/** Định dạng số nguyên VND, ví dụ 100000 → "100.000đ". */
export const formatVnd = (amount: number) => `${amount.toLocaleString("vi-VN")}đ`;

/** Ô tiền nhập theo nghìn đồng: tối đa 6 chữ số (999.999K) để tránh nhập nhầm. */
export const MAX_K = 999_999;
