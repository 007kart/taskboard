import { defineConfig, devices } from "@playwright/test";

const isCI = !!process.env.CI;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: "http://localhost:4173/taskboard/",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chrome",
      // Locally use the installed Chrome; CI installs Playwright's Chromium.
      use: isCI
        ? { ...devices["Desktop Chrome"] }
        : { ...devices["Desktop Chrome"], channel: "chrome" },
    },
  ],
  webServer: {
    command: "npm run build && npm run preview",
    url: "http://localhost:4173/taskboard/",
    reuseExistingServer: !isCI,
    timeout: 120_000,
  },
});
