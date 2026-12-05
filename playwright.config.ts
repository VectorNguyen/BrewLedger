import { defineConfig, devices } from "@playwright/test";

const iphone = { ...devices["iPhone 12"], viewport: { width: 390, height: 844 }, baseURL: "http://127.0.0.1:4173" };

export default defineConfig({
  testDir: "e2e",
  outputDir: "test-results",
  workers: 1,
  // Chromium (fast, screenshots) and WebKit (Safari engine, what the iPhone runs).
  projects: [
    {
      name: "chromium",
      use: {
        ...iphone,
        browserName: "chromium",
        // Fake microphone for the voice screen (spec 8.7)
        permissions: ["microphone"],
        launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] },
      },
    },
    { name: "webkit", use: { ...iphone, browserName: "webkit" } },
  ],
  webServer: { command: "npm run preview -- --host 127.0.0.1 --port 4173", port: 4173, reuseExistingServer: true },
});
