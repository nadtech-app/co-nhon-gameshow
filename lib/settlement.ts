// Hàm thuần cho tiền: trả thưởng, hoa hồng (ADR 0003 + 0005). Tiền là số nguyên VND.
export type Lines = Record<number, number>; // con → tiền

export const MIN_ANIMALS_FOR_COMMISSION = 21; // ADR 0009: ≤ 20 con không có hoa hồng
export const multiplier = (animal: number) => (animal === 5 ? 68 : 28);

export function parseLines(json: string): Lines {
  const out: Lines = {};
  for (const [k, v] of Object.entries(JSON.parse(json) as Record<string, number>)) out[Number(k)] = v;
  return out;
}

/** Tiền đã bán trong đợt còn chưa nộp tịch: bán − đã nộp, theo từng con (bỏ con ≤ 0). Dùng điền sẵn form nộp tịch. */
export function unpaidLines(sold: Lines[], paid: Lines[]): Lines {
  const out = sumLines(sold);
  for (const [k, v] of Object.entries(sumLines(paid))) out[Number(k)] = (out[Number(k)] ?? 0) - v;
  for (const k of Object.keys(out)) if (out[Number(k)] <= 0) delete out[Number(k)];
  return out;
}

export const linesTotal = (lines: Lines) => Object.values(lines).reduce((a, b) => a + b, 0);

export function sumLines(list: Lines[]): Lines {
  const out: Lines = {};
  for (const lines of list) for (const [k, v] of Object.entries(lines)) out[Number(k)] = (out[Number(k)] ?? 0) + v;
  return out;
}

export const winAmount = (lines: Lines, winning: number) => (lines[winning] ?? 0) * multiplier(winning);

/** Ngưỡng con được hoa hồng: A × 100 / 15 làm tròn lên nghìn (số nguyên, không float). */
export const commissionThreshold = (minAmount: number) => Math.floor((minAmount * 100 + 14999) / 15000) * 1000;

/**
 * Hoa hồng đại lý 10% theo từng con, trên tổng tịch đã xác nhận của 1 đại lý trong 1 đợt.
 * Từ 20 con có cược trở xuống → không con nào được hoa hồng.
 */
export function commissionLines(lines: Lines): Lines {
  const bet = Object.entries(lines).filter(([, a]) => a > 0);
  if (bet.length < MIN_ANIMALS_FOR_COMMISSION) return {};
  const threshold = commissionThreshold(Math.min(...bet.map(([, a]) => a)));
  const out: Lines = {};
  for (const [k, a] of bet) if (a <= threshold) out[Number(k)] = Math.floor(a / 10);
  return out;
}

export const hoiXuanFee = (amount: number) => Math.floor((amount * 6) / 100);
