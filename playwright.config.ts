import { defineConfig } from "@playwright/test";

// Server test riêng: NODE_ENV=test → Next KHÔNG đọc .env.local (D1/R2/Firebase production), dùng SQLite tạm.
const PORT = 3100;
export default defineConfig({
  testDir: "e2e",
  timeout: 30 * 60_000,
  expect: { timeout: 10_000 },
  workers: 1,
  outputDir: "e2e-report/artifacts",
  reporter: [["list"], ["html", { outputFolder: "e2e-report/html", open: "never" }], ["./e2e/checklist-reporter.ts"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    headless: !process.env.HEADED,
    launchOptions: { slowMo: process.env.HEADED ? 300 : 0 },
    actionTimeout: 10_000,
    navigationTimeout: 60_000,
  },
  webServer: {
    command: `npx next dev -p ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    timeout: 180_000,
    reuseExistingServer: false,
    env: {
      NODE_ENV: "test",
      SQLITE_FILE: ".data/e2e.sqlite",
      SESSION_SECRET: "e2e-secret-e2e-secret-e2e-secret-123",
      WEBHOOK_SECRET: "e2e-webhook",
    },
  },
});
