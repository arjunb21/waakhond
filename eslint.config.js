import js from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/dist-dev/**",
      "**/node_modules/**",
      "**/node_modules.nosync/**",
      "coverage/**",
      "test-results/**",
      "playwright-report/**",
      "**/e2e/mock/mock-chat.js",
      "**/*.d.ts",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strict,
  ...tseslint.configs.stylistic,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node, chrome: "readonly" },
    },
    rules: {
      "@typescript-eslint/consistent-type-imports": "error",
      "no-console": ["error", { allow: ["warn", "error"] }],
      eqeqeq: ["error", "always"],
      // The extension must never phone home: ban network APIs in source code.
      "no-restricted-globals": [
        "error",
        { name: "fetch", message: "Waakhond must not make network requests." },
        { name: "XMLHttpRequest", message: "Waakhond must not make network requests." },
        { name: "WebSocket", message: "Waakhond must not make network requests." },
        { name: "EventSource", message: "Waakhond must not make network requests." },
      ],
      "no-restricted-properties": [
        "error",
        { object: "navigator", property: "sendBeacon", message: "Waakhond must not make network requests." },
      ],
    },
  },
  {
    // Tests assert on array elements they have just checked exist.
    files: ["**/test/**", "**/*.test.ts"],
    rules: { "@typescript-eslint/no-non-null-assertion": "off" },
  },
  {
    // Node scripts (eval, generator, build) may log to the console.
    files: ["eval/**", "testset/**", "scripts/**", "packages/extension/build.mjs", "packages/extension/e2e/**"],
    rules: { "no-console": "off" },
  },
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
);
