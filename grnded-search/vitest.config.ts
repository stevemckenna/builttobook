import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      { test: { name: "domain", root: "packages/domain", include: ["src/**/*.test.ts"] } },
      { test: { name: "providers", root: "packages/providers", include: ["src/**/*.test.ts"] } },
      {
        test: {
          name: "db",
          root: "packages/db",
          include: ["src/**/*.test.ts"],
          // DB tests share one database; run files serially.
          fileParallelism: false,
          globalSetup: ["./src/test-global-setup.ts"],
        },
      },
      {
        test: {
          name: "web",
          root: "apps/web",
          alias: { "@/": fileURLToPath(new URL("./apps/web/", import.meta.url)) },
          include: ["lib/**/*.test.ts"],
          fileParallelism: false,
          globalSetup: ["../../packages/db/src/test-global-setup.ts"],
        },
      },
    ],
  },
});
