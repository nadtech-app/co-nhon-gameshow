import { beforeAll, expect, test } from "vitest";
import { decryptSecret, encryptSecret } from "./password";

beforeAll(() => {
  process.env.SESSION_SECRET ??= "x".repeat(32);
});

test("mã hoá rồi giải mã ra đúng mật khẩu; dữ liệu sai → null", () => {
  const enc = encryptSecret("abc23xyz");
  expect(enc).not.toContain("abc23xyz");
  expect(decryptSecret(enc)).toBe("abc23xyz");
  expect(decryptSecret(enc.slice(0, -4) + "AAAA")).toBeNull();
});
