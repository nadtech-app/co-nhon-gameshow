import { expect, test } from "vitest";
import { formatVnd } from "./money";

test("formatVnd dùng dấu chấm ngăn nghìn", () => {
  expect(formatVnd(100000)).toBe("100.000đ");
  expect(formatVnd(0)).toBe("0đ");
});
