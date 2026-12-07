import { randomInt } from "node:crypto";

export const LOTO_BLOCK = 100_000;
export const LOTO_PICK = 20;

/** Mỗi lần ghi cược tính riêng, phần dư bỏ (ADR 0005). */
export const lotoCount = (amount: number) => Math.floor(amount / LOTO_BLOCK);

/** 5 số khác nhau trong 1–90, tăng dần, ví dụ "1-15-22-46-90". */
export function randomLotoNumbers(): string {
  const s = new Set<number>();
  while (s.size < 5) s.add(randomInt(1, 91));
  return [...s].sort((a, b) => a - b).join("-");
}

/** Chọn ngẫu nhiên n phần tử (Fisher–Yates với random của crypto). */
export function pickRandom<T>(items: T[], n: number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

/** Mã vượt quota (tạo sau cùng) bị huỷ. ids tăng dần theo thời gian tạo. */
export const idsOverQuota = (activeIdsAsc: number[], quota: number) => activeIdsAsc.slice(Math.max(0, quota));

export const lotoQuota = (confirmedTotal: number) => Math.floor(confirmedTotal / LOTO_BLOCK);
