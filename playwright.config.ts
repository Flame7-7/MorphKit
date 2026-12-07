import { defineConfig } from "@playwright/test";

const port = Number(process.env.MORPHKIT_TEST_PORT ?? 7312);
const baseURL = "http://127.0.0.1:" + port;

export default defineConfig({
  testDir: "./tests/browser",
  globalSetup: "./tests/browser/setup.ts",
  timeout: 40_000,
  workers: 1,
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.MORPHKIT_BROWSER_PATH || undefined },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
});
