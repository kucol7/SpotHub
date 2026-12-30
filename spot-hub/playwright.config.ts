import { defineConfig } from "@playwright/test";

const remote = process.env.PLAYWRIGHT_BASE_URL;
const baseURL = remote || "http://127.0.0.1:3000";
const mobile = { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true };

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "*.spec.ts",
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: !!process.env.CI,
  timeout: 30000,
  expect: { timeout: 10000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    serviceWorkers: "block",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
  },
  webServer: remote ? undefined : {
    command: "npm run start",
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120000,
  },
  projects: [
    { name: "desktop-chromium", use: { browserName: "chromium", viewport: { width: 1440, height: 900 } } },
    { name: "mobile-chromium", use: { browserName: "chromium", ...mobile } },
    ...(process.env.PLAYWRIGHT_WEBKIT === "1" ? [
      { name: "mobile-webkit", grep: /@rwd/, use: { browserName: "webkit" as const, ...mobile } },
    ] : []),
  ],
});