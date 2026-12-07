import { describe, expect, it } from "vitest";
import { sheetName } from "./export-button";

describe("sheetName", () => {
  it("bỏ ký tự cấm, cắt ≤ 31, chống trùng", () => {
    const used = new Set<string>();
    expect(sheetName("Tịch Sáng 01/12/2026", used)).toBe("Tịch Sáng 01-12-2026");
    expect(sheetName("Tịch Sáng 01/12/2026", used)).toBe("Tịch Sáng 01-12-2026 2");
    expect(sheetName("x".repeat(40), used).length).toBeLessThanOrEqual(31);
    expect(sheetName("", used)).toBe("Sheet");
  });
});
