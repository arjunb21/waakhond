/**
 * Zips the production build for the Chrome Web Store:
 * manifest.json at the root of the ZIP, no source maps, no OS junk files.
 *   npm run package   ->  release/waakhond-<version>.zip
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const dist = join(root, "packages/extension/dist");
const { version } = JSON.parse(readFileSync(join(dist, "manifest.json"), "utf8"));
const outDir = join(root, "release");
const out = join(outDir, `waakhond-${version}.zip`);

if (!existsSync(join(dist, "manifest.json"))) throw new Error("Run npm run build first");
mkdirSync(outDir, { recursive: true });
rmSync(out, { force: true });
execFileSync("zip", ["-r", "-X", out, ".", "-x", "*.DS_Store", "-x", "*.map"], { cwd: dist, stdio: "ignore" });
console.log(`Packaged ${out}`);
