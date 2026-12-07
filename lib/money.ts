/** Định dạng số nguyên VND, ví dụ 100000 → "100.000đ". */
export const formatVnd = (amount: number) => `${amount.toLocaleString("vi-VN")}đ`;
