import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["lib/**/*.test.ts", "app/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["lib/**", "app/api/**"],
      // Exclude tests, generated/declarative, and infra that needs a live DB to run.
      exclude: [
        "**/*.test.ts",
        "**/__tests__/**",
        "lib/db/schema.ts",
        "lib/db/migrate.mjs",
        "lib/db/seed.mjs",
        "lib/db/cleanup-e2e.mjs",
        "lib/db/client.ts",
        "lib/auth.ts",
        "lib/auth-client.ts",
        "lib/auth/session.ts",
        "app/api/auth/**",
        "lib/ai/bedrockClient.ts",
      ],
      // Note: the coverage script passes `--coverage.all=false` on the CLI — the
      // v8 provider's uncovered-file scan (all: true) crashes on rolldown parse,
      // and `all` isn't in vitest 4's typed CoverageOptions.
      thresholds: {
        lines: 80,
        functions: 80,
        statements: 80,
        branches: 70,
      },
    },
  },
  resolve: {
    alias: {
      "@": new URL("./", import.meta.url).pathname,
    },
  },
});
