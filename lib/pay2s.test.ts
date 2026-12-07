import { expect, test } from "vitest";
import { parsePay2s, pay2sAuthorized } from "./pay2s";

test("xác thực Bearer token", () => {
  expect(pay2sAuthorized("Bearer abc", "abc")).toBe(true);
  expect(pay2sAuthorized("Bearer abd", "abc")).toBe(false);
  expect(pay2sAuthorized("abc", "abc")).toBe(false);
  expect(pay2sAuthorized(null, "abc")).toBe(false);
  expect(pay2sAuthorized("Bearer ", "")).toBe(false); // chưa cấu hình token → luôn từ chối
});

test("parse payload Pay2S", () => {
  const txns = parsePay2s({
    transactions: [
      { id: 10001, gateway: "ACB", transferType: "IN", transferAmount: 100000, content: "NOP TICH 123456" },
      { id: "x2", transferType: "OUT", transferAmount: "280000", content: "CHI 654321" },
      { id: 3, transferType: "???", transferAmount: 1, content: "" },
    ],
  });
  expect(txns?.map((t) => [t.provider, t.ref, t.direction, t.amount])).toEqual([
    ["pay2s", "10001", "in", 100000],
    ["pay2s", "x2", "out", 280000],
  ]);
  expect(parsePay2s({})).toBeNull();
  expect(parsePay2s({ transactions: [{ id: 1, transferType: "IN", transferAmount: 1.5 }] })).toBeNull();
  expect(parsePay2s({ transactions: [{ transferType: "IN", transferAmount: 1 }] })).toBeNull();
});
