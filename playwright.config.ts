import "dotenv/config";
import { defineConfig } from "@playwright/test";

const host = process.env.HOST || "127.0.0.1";
const port = process.env.PORT || "3000";
const baseURL = process.env.UI_BASE_URL || process.env.BASE_URL || "http://" + host + ":" + port;
const jsonOutput = process.env.PLAYWRIGHT_JSON_OUTPUT_FILE || "playwright-report.json";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  retries: 0,
  reporter: [["list"], ["json", { outputFile: jsonOutput }]],
  use: {
    baseURL,
    browserName: "chromium",
    trace: "retain-on-failure",
  },
  expect: {
    timeout: 8000,
  },
  timeout: 30000,
});

