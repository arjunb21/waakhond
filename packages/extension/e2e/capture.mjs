/**
 * Screenshots of the UI for design review and the README (docs/images/).
 *   npm run build:dev && node packages/extension/e2e/capture.mjs [outDir] [en|nl]
 * All data shown is synthetic.
 */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = resolve(process.argv[2] ?? "docs/images");
const lang = process.argv[3] === "nl" ? "nl" : "en";
const { STRINGS } = await import("../src/shared/i18n.ts");
const T = STRINGS[lang];
mkdirSync(out, { recursive: true });
const ext = realpathSync(join(here, "../dist-dev"));
const hex = createHash("sha256").update(ext).digest("hex").slice(0, 32);
const id = [...hex].map((c) => String.fromCharCode(97 + parseInt(c, 16))).join("");

const server = spawn(process.execPath, [join(here, "server.mjs")], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 1500));

const MESSAGE =
  lang === "nl"
    ? "Vat dit intakegesprek samen: mevrouw Sanne de Vries (geboren op 12-03-1987, BSN 111222333) " +
      "woont op de Kerkstraat 12, 1234 AB Gouda. Bereikbaar op 06-12345678 of sanne.devries@example.nl."
    : "Summarise this intake: Mrs Sanne de Vries (born on 12-03-1987, BSN 111222333) " +
      "lives at Kerkstraat 12, 1234 AB Gouda. Reach her on 06-12345678 or sanne.devries@example.nl.";

try {
  for (const scheme of ["light", "dark"]) {
    const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), "wk-cap-")), {
      channel: "chromium",
      headless: true,
      colorScheme: scheme,
      locale: lang === "nl" ? "nl-NL" : "en-GB",
      viewport: { width: 1100, height: 760 },
      deviceScaleFactor: 2,
      args: [`--lang=${lang}`, `--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
    });
    for (const site of ["chatgpt", "claude"]) {
      const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:4173/${site}.html`);
      if (scheme === "dark") await page.evaluate(() => document.body.classList.add("dark"));
      await page.locator(".ProseMirror").click();
      await page.keyboard.type(MESSAGE);
      await page.keyboard.press("Enter");
      const panel = page.locator("[data-waakhond-ui] .panel");
      await panel.waitFor();
      await page.waitForTimeout(300);
      await page.screenshot({ path: join(out, `panel-${site}-${scheme}.png`) });
      await panel.screenshot({ path: join(out, `panel-only-${site}-${scheme}.png`) });
      // A notice: edit the message while the review is open, then confirm.
      if (site === "claude") {
        await page.locator(".ProseMirror").click();
        await page.keyboard.type(" Extra.");
        await panel.getByRole("button", { name: T.replaceAndSend }).click();
        await page.locator("[data-waakhond-ui] .notice").waitFor();
        await page.waitForTimeout(250);
        await page.screenshot({ path: join(out, `notice-${site}-${scheme}.png`) });
        await page.close();
        continue;
      }
      if (site === "chatgpt" && scheme === "light") {
        await panel.getByLabel(T.types.TELEFOON.short, { exact: true }).uncheck();
        await panel.screenshot({ path: join(out, `panel-unticked-${site}-${scheme}.png`) });
        await panel.getByLabel(T.types.TELEFOON.short, { exact: true }).check();
        await panel.getByRole("button", { name: T.replaceAndSend }).focus();
      }
      {
        await page.keyboard.press("Enter");
        await page.waitForSelector(`body[data-reply-done="1"]`);
        await page.waitForTimeout(200);
        await page.screenshot({ path: join(out, `reply-${site}-${scheme}.png`) });
      }
      await page.close();
    }
    const popup = await ctx.newPage();
    await popup.setViewportSize({ width: 340, height: 600 });
    await popup.goto(`chrome-extension://${id}/popup.html`);
    await popup.waitForTimeout(300);
    await popup.screenshot({ path: join(out, `popup-${scheme}.png`), fullPage: true });
    await ctx.close();
  }
  console.log(`Screenshots written to ${out}`);
} finally {
  server.kill();
}
