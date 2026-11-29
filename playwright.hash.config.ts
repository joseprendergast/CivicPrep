import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "skip-navigation.spec.ts",
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:3002/CivicPrep/",
    channel: "chrome",
    headless: true,
  },
  reporter: "list",
  webServer: {
    command:
      "VITE_BASE_PATH=/CivicPrep/ npm run build && VITE_BASE_PATH=/CivicPrep/ npx vite preview --host 127.0.0.1 --port 3002 --strictPort",
    url: "http://127.0.0.1:3002/CivicPrep/",
    reuseExistingServer: false,
    timeout: 120000,
  },
});
