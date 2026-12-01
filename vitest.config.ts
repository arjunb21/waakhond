import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    {
      // The extension bundles its font as bytes (esbuild "binary" loader); tests only need a stand-in.
      name: "woff2-as-bytes",
      load: (id) => (id.endsWith(".woff2") ? "export default new Uint8Array(0);" : undefined),
    },
  ],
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
