import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  outputDir: "test-results",
  workers: 1,
  use: {
    ...devices["iPhone 12"],
    browserName: "chromium",
    viewport: { width: 390, height: 844 },
    baseURL: "http://127.0.0.1:4173",
  },
  webServer: { command: "npm run preview -- --host 127.0.0.1 --port 4173", port: 4173, reuseExistingServer: true },
});
