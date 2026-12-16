import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  reporter: "list",
  // Tests measure final positions, so animations are off by default; e2e/animation.spec.ts turns them on.
  use: { baseURL: "http://localhost:3100", trace: "off", reducedMotion: "reduce" },
  webServer: {
    command: "npx next dev -p 3100",
    url: "http://localhost:3100",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
