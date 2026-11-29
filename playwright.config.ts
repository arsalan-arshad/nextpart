import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.E2E_PORT ?? 3100);
const baseURL = `http://localhost:${port}`;

/**
 * Needs a migrated Postgres in DATABASE_URL (e2e creates and removes its own rows).
 * Locally without a Playwright-managed browser, use system Chrome: PW_CHANNEL=chrome.
 */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: { baseURL, ...devices["Desktop Chrome"], channel: process.env.PW_CHANNEL || undefined },
  webServer: {
    command: `pnpm build && pnpm start -p ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
    env: {
      // Dummy values satisfy production env validation; e2e never sends mail.
      NODE_ENV: "production",
      AUTH_SECRET: "e2e-secret-e2e-secret-e2e-secret-1234",
      AUTH_URL: baseURL,
      RESEND_API_KEY: "e2e-not-real",
      EMAIL_FROM: "e2e@example.invalid",
      NEXT_PUBLIC_APP_URL: baseURL,
      NEXT_PUBLIC_SHORT_URL: baseURL,
      DATABASE_URL: process.env.DATABASE_URL ?? "",
    },
  },
});
