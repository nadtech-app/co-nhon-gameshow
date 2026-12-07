import { describe, expect, it, vi } from "vitest";
import { getFirestoreDb, logAgentEvent } from "./firestore";

// Firestore chỉ là log phụ: thiếu cấu hình / key hỏng không được ném lỗi ra chức năng chính.
describe("firestore log không chặn app", () => {
  const ev = { type: "edit_code", code_id: 1, numbers: "01 02 03 04 05", player_name: "A", player_phone: "0900000000" } as const;

  it("thiếu env → null, ghi log là no-op", async () => {
    vi.stubEnv("FIREBASE_PROJECT_ID", "");
    expect(await getFirestoreDb()).toBeNull();
    expect(() => logAgentEvent({ id: 1, agent_code: "A1", name: "A" }, "2099-01-01", ev)).not.toThrow();
    vi.unstubAllEnvs();
  });

  it("key hỏng → null, không ném lỗi", async () => {
    vi.stubEnv("FIREBASE_PROJECT_ID", "x");
    vi.stubEnv("FIREBASE_CLIENT_EMAIL", "x@x");
    vi.stubEnv("FIREBASE_PRIVATE_KEY", "khong-phai-key");
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await getFirestoreDb()).toBeNull();
    expect(() => logAgentEvent({ id: 1, agent_code: "A1", name: "A" }, "2099-01-01", ev)).not.toThrow();
    vi.unstubAllEnvs();
  });
});
