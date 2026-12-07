import { describe, expect, test } from "vitest";
import { isCauThaiVisible, isSessionClosed, openSession, prevSessionKey, tichFileName, vnParts } from "./time";

// Giờ VN → Date (UTC = VN − 7h)
const vn = (date: string, hhmm: string) => new Date(`${date}T${hhmm}:00+07:00`);

describe("khung giờ đợt", () => {
  test("biên đợt sáng mặc định 08:30–13:30", () => {
    expect(openSession(vn("2027-01-01", "08:29"), [])).toBeNull();
    expect(openSession(vn("2027-01-01", "08:30"), [])?.key).toBe("2027-01-01_S");
    expect(openSession(vn("2027-01-01", "13:29"), [])?.key).toBe("2027-01-01_S");
    expect(openSession(vn("2027-01-01", "13:30"), [])).toBeNull();
    expect(openSession(vn("2027-01-01", "14:59"), [])).toBeNull();
    expect(openSession(vn("2027-01-01", "15:00"), [])?.key).toBe("2027-01-01_C");
    expect(openSession(vn("2027-01-01", "20:00"), [])).toBeNull();
  });

  test("admin đổi mốc theo ngày chỉ ảnh hưởng ngày đó", () => {
    const o = [{ date: "2027-01-02", slot: "S" as const, start: "09:00", end: "12:00" }];
    expect(openSession(vn("2027-01-02", "08:45"), o)).toBeNull();
    expect(openSession(vn("2027-01-02", "11:59"), o)?.key).toBe("2027-01-02_S");
    expect(openSession(vn("2027-01-02", "12:00"), o)).toBeNull();
    expect(openSession(vn("2027-01-01", "08:45"), o)?.key).toBe("2027-01-01_S");
  });

  test("ngày VN lệch UTC: 00:30 VN là ngày mới", () => {
    expect(vnParts(vn("2027-01-02", "00:30")).date).toBe("2027-01-02");
  });

  test("admin chỉnh giờ chiều chồng lên giờ sáng: đợt chiều mở", () => {
    const o = [{ date: "2027-01-01", slot: "S" as const, start: "08:00", end: "15:00" }, { date: "2027-01-01", slot: "C" as const, start: "13:00", end: "18:00" }];
    expect(openSession(vn("2027-01-01", "12:00"), o)?.slot).toBe("S");
    expect(openSession(vn("2027-01-01", "13:00"), o)?.slot).toBe("C");
    expect(openSession(vn("2027-01-01", "17:59"), o)?.slot).toBe("C");
  });

  test("đợt đã đóng", () => {
    expect(isSessionClosed("2027-01-01_S", vn("2027-01-01", "13:29"), [])).toBe(false);
    expect(isSessionClosed("2027-01-01_S", vn("2027-01-01", "13:31"), [])).toBe(true);
    expect(isSessionClosed("2027-01-01_C", vn("2027-01-02", "08:00"), [])).toBe(true);
    // admin đóng phiên: đợt đang chạy coi như kết thúc, đợt chưa bắt đầu thì chưa
    expect(isSessionClosed("2027-01-01_S", vn("2027-01-01", "10:00"), [], "2027-01-01_S")).toBe(true);
    expect(isSessionClosed("2027-01-01_C", vn("2027-01-01", "10:00"), [], "2027-01-01_S")).toBe(false);
  });
});

describe("câu thai", () => {
  test("đợt trước của sáng là chiều hôm trước", () => {
    expect(prevSessionKey("2027-01-02_S")).toBe("2027-01-01_C");
    expect(prevSessionKey("2027-01-02_C")).toBe("2027-01-02_S");
    expect(prevSessionKey("2027-03-01_S")).toBe("2027-02-28_C");
  });

  test("câu thai buổi chiều chỉ hiện sau khi sáng đã xổ", () => {
    expect(isCauThaiVisible("2027-01-01_C", new Set())).toBe(false);
    expect(isCauThaiVisible("2027-01-01_C", new Set(["2027-01-01_S"]))).toBe(true);
  });

  test("đợt đầu mùa hiện câu thai ngay, đợt trước mùa thì không", () => {
    expect(isCauThaiVisible("2027-01-01_S", new Set(), "2027-01-01")).toBe(true);
    expect(isCauThaiVisible("2027-01-01_C", new Set(), "2027-01-01")).toBe(false);
    expect(isCauThaiVisible("2026-12-31_C", new Set(), "2027-01-01")).toBe(false);
  });
});

test("tên file Excel tịch mới", () => {
  expect(tichFileName("2026-12-08", "S", "A001", 42)).toBe("08-12-2026 A001 - Sáng - 0042.xlsx");
  expect(tichFileName("2026-12-08", "C", "A001", 12345)).toBe("08-12-2026 A001 - Chiều - 12345.xlsx");
});
