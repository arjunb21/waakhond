import { defineConfig } from "@playwright/test";

/**
 * End-to-end tests: the real extension (dev build) in real Chromium, against
 * local mock pages of chatgpt.com and claude.ai built on ProseMirror.
 */
export default defineConfig({
  testDir: "packages/extension/e2e",
  timeout: 30_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  webServer: {
    command: "node packages/extension/e2e/server.mjs",
    url: "http://127.0.0.1:4173/chatgpt.html",
    reuseExistingServer: !process.env.CI,
  },
});
