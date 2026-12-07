import { describe, expect, test } from "vitest";
import { buildReport } from "./report";
import { commissionLines, commissionThreshold, linesTotal, unpaidLines, winAmount, type Lines } from "./settlement";

/** n con đầu, mỗi con `amount`, ghi đè thêm `extra`. */
const lines = (n: number, amount: number, extra: Lines = {}): Lines => {
  const l: Lines = {};
  for (let i = 1; i <= n; i++) l[i] = amount;
  return { ...l, ...extra };
};

describe("trả thưởng", () => {
  test("kịch bản A001: 10.000đ con 1 trúng → 280.000đ", () => {
    expect(winAmount({ 1: 10_000, 2: 90_000 }, 1)).toBe(280_000);
  });
  test("con 5 Chí Cao ×68, con trật = 0", () => {
    expect(winAmount({ 5: 10_000 }, 5)).toBe(680_000);
    expect(winAmount({ 5: 10_000 }, 6)).toBe(0);
  });
});

describe("hoa hồng đại lý", () => {
  test("ngưỡng làm tròn lên nghìn: A = 10K → 67K", () => {
    expect(commissionThreshold(10_000)).toBe(67_000);
    expect(commissionThreshold(15_000)).toBe(100_000);
  });

  test("20 con → không có hoa hồng", () => {
    expect(commissionLines(lines(20, 10_000))).toEqual({});
  });

  test("21 con → 10% cho con ≤ ngưỡng, con vượt = 0", () => {
    const c = commissionLines(lines(21, 10_000, { 2: 67_000, 3: 67_001, 4: 100_000 }));
    expect(c[1]).toBe(1_000);
    expect(c[2]).toBe(6_700);
    expect(c[3]).toBeUndefined();
    expect(c[4]).toBeUndefined();
    expect(linesTotal(c)).toBe(18 * 1_000 + 6_700);
  });

  test("con tiền 0 không tính là con có cược", () => {
    expect(commissionLines(lines(20, 10_000, { 21: 0 }))).toEqual({});
  });
});

describe("báo cáo", () => {
  const t = (agent: number, session: string, l: Lines) => ({ agent_id: agent, session_key: session, lines: JSON.stringify(l) });

  test("tịch nộp bù cộng dồn trước khi xét điều kiện 21 con", () => {
    const tiches = [t(1, "2027-01-01_S", lines(10, 10_000)), t(1, "2027-01-01_S", { ...lines(20, 0), ...Object.fromEntries(Array.from({ length: 11 }, (_, i) => [i + 11, 10_000])) })];
    const r = buildReport(tiches, new Map(), null);
    expect(r.total.revenue).toBe(210_000);
    expect(r.total.commission).toBe(21_000);
  });

  test("lợi nhuận = doanh thu − (trả thưởng + HH đại lý + HH hội xuân)", () => {
    const r = buildReport([t(1, "2027-01-01_S", lines(21, 10_000))], new Map([["2027-01-01_S", 1]]), null);
    expect(r.total.revenue).toBe(210_000);
    expect(r.total.winnings).toBe(280_000);
    expect(r.total.commission).toBe(21_000);
    expect(r.total.hoiXuan).toBe(12_600);
    expect(r.total.profit).toBe(210_000 - (280_000 + 21_000 + 12_600));
  });

  test("lọc theo con và theo đại lý", () => {
    const r = buildReport([t(1, "2027-01-01_S", { 1: 10_000, 2: 5_000 }), t(2, "2027-01-01_S", { 1: 3_000 })], new Map(), 1);
    expect(r.total.revenue).toBe(13_000);
    expect(r.byAgent.get(1)?.revenue).toBe(10_000);
    expect(r.byAnimal.get(2)).toBeUndefined();
  });
});

test("điền sẵn tịch = bán − đã nộp", () => {
  expect(unpaidLines([{ 1: 10000, 2: 20000 }, { 1: 5000 }], [{ 1: 15000, 2: 5000 }, { 3: 1000 }])).toEqual({ 2: 15000 });
});
