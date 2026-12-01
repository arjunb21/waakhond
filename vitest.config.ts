import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Workspace packages expose their TypeScript sources under the "source" condition,
    // so tests run against src/ without a build step.
    conditions: ["source"],
  },
  ssr: {
    resolve: { conditions: ["source"], externalConditions: ["source"] },
  },
  test: {
    include: ["packages/*/test/**/*.test.ts", "eval/**/*.test.ts", "testset/**/*.test.ts"],
    environment: "node",
  },
});
