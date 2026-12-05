import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: ["mobile-start.spec.ts", "location-first.spec.ts"],
  workers: 1,
  use: { ...devices["iPhone 13"], baseURL: "http://127.0.0.1:3002/CivicPrep/" },
  projects: [{ name: "iphone-webkit", use: { browserName: "webkit" } }],
  reporter: "list",
  webServer: {
    command:
      "VITE_BASE_PATH=/CivicPrep/ npm run build && VITE_BASE_PATH=/CivicPrep/ npx vite preview --host 127.0.0.1 --port 3002 --strictPort",
    url: "http://127.0.0.1:3002/CivicPrep/",
    reuseExistingServer: false,
    timeout: 120000,
  },
});
