import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: { exclude: ["e2e/**", "node_modules/**"], env: { SQLITE_FILE: ":memory:", SESSION_SECRET: "test-secret-test-secret-test-secret!" } },
});
