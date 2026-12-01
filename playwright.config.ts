import { defineConfig } from "@playwright/test";

const PORT = 3200;

/**
 * Smoke tests against the production build (`pnpm build` first).
 * Runs on the locally installed Chrome (`channel: "chrome"`), so no browser download is needed.
 */
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "chrome",
    headless: true,
  },
  webServer: {
    command: `pnpm start --port ${PORT}`,
    url: `http://localhost:${PORT}/en`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
