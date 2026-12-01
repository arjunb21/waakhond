/**
 * Builds the extension into dist/ (production) or dist-dev/ (--dev, for local
 * end-to-end tests: also runs on http://localhost so mock pages can be used).
 *
 *   node build.mjs          # production build -> dist/
 *   node build.mjs --dev    # test build       -> dist-dev/
 */
import { build } from "esbuild";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const dev = process.argv.includes("--dev");
const out = join(here, dev ? "dist-dev" : "dist");

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "icons"), { recursive: true });

await build({
  entryPoints: {
    content: join(here, "src/content/main.ts"),
    popup: join(here, "src/popup/popup.ts"),
  },
  outdir: out,
  bundle: true,
  format: "iife",
  target: "chrome120",
  conditions: ["source"],
  loader: { ".woff2": "binary" },
  define: { __DEV__: String(dev) },
  minify: !dev,
  sourcemap: dev ? "inline" : false,
  legalComments: "none",
  logLevel: "warning",
});

const manifest = JSON.parse(readFileSync(join(here, "static/manifest.json"), "utf8"));
if (dev) {
  manifest.name = "Waakhond (dev)";
  manifest.content_scripts[0].matches.push("http://localhost/*", "http://127.0.0.1/*");
}
writeFileSync(join(out, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
cpSync(join(here, "src/popup/popup.html"), join(out, "popup.html"));
cpSync(join(here, "static/_locales"), join(out, "_locales"), { recursive: true });
cpSync(join(here, "src/popup/popup.css"), join(out, "popup.css"));
mkdirSync(join(out, "fonts"), { recursive: true });
cpSync(join(here, "static/fonts/hanken-grotesk-latin.woff2"), join(out, "fonts/hanken-grotesk-latin.woff2"));
cpSync(join(here, "static/fonts/OFL-hanken-grotesk.txt"), join(out, "fonts/OFL-hanken-grotesk.txt"));
for (const size of [16, 32, 48, 128]) cpSync(join(here, `static/icons/icon-${size}.png`), join(out, `icons/icon-${size}.png`));

console.log(`Built ${dev ? "development" : "production"} extension in ${out}`);
