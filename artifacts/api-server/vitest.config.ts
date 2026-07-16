import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    setupFiles: ["./src/test/setup.ts"],
    testTimeout: 30_000,
    hookTimeout: 30_000,
    // Run test files serially to avoid DB conflicts between tests
    pool: "forks",
    fileParallelism: false,
  },
});
