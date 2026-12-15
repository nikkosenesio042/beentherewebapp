import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";

// Runs tests/integration against a real Supabase project. Reads .env.local; tests skip themselves when keys are absent.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
    globals: true,
    include: ["tests/integration/**/*.test.ts"],
    env: loadEnv("", process.cwd(), ""),
    testTimeout: 30000,
  },
});
