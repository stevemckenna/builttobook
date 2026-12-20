import { defineConfig } from "vitest/config";

// Paid, opt-in vendor spikes. Never part of `pnpm test` or CI.
export default defineConfig({
  test: { root: "packages/providers", include: ["spike/**/*.spike.ts"], testTimeout: 180_000, fileParallelism: false },
});
