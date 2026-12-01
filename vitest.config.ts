import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/*/test/**/*.test.ts", "eval/**/*.test.ts", "testset/**/*.test.ts"],
    environment: "node",
  },
});
