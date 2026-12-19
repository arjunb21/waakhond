import { createHash } from "node:crypto";
import { mkdtempSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, expect, test } from "@playwright/test";
import type { BrowserContext, Page } from "@playwright/test";

/** Synthetic test data only. */
const MESSAGE = "Hoi Sanne, mijn BSN is 111222333 en mijn IBAN NL91 ABNA 0417 1643 00.";
const SECRETS = ["Sanne", "111222333", "NL91 ABNA 0417 1643 00"];
const MOCK = "http://127.0.0.1:4173";

const extensionPath = realpathSync(fileURLToPath(new URL("../dist-dev", import.meta.url)));

/** Chrome derives an unpacked extension's id from its absolute path. */
function extensionId(path: string): string {
  const hex = createHash("sha256").update(path).digest("hex").slice(0, 32);
  return [...hex].map((c) => String.fromCharCode("a".charCodeAt(0) + parseInt(c, 16))).join("");
}

let context: BrowserContext;
const requests: string[] = [];
const consoleErrors: string[] = [];

test.beforeAll(async () => {
  context = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), "waakhond-e2e-")), {
    channel: "chromium",
    headless: true,
    // These tests read the Dutch interface; the English one switches language itself.
    locale: "nl-NL",
    args: [`--lang=nl`, `--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
  });
  context.on("request", (r) => requests.push(r.url()));
  context.on("page", (p) => {
    p.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
    p.on("pageerror", (e) => consoleErrors.push(String(e)));
  });
});

test.afterAll(async () => {
  await context.close();
});

async function openMock(site: "chatgpt" | "claude"): Promise<Page> {
  const page = await context.newPage();
  await page.goto(`${MOCK}/${site}.html`);
  await page.locator(".ProseMirror").click();
  return page;
}

const sent = (page: Page) => page.evaluate(() => window.__sent);

/** All text in Chrome's accessibility tree for the page, as a screen reader would get it. */
async function accessibleText(page: Page): Promise<string> {
  const cdp = await context.newCDPSession(page);
  const { nodes } = (await cdp.send("Accessibility.getFullAXTree")) as { nodes: { name?: { value?: string } }[] };
  await cdp.detach();
  return nodes.map((n) => n.name?.value ?? "").join(" ");
}
const panel = (page: Page) => page.locator("[data-waakhond-ui] .panel");

test("ChatGPT: Enter opens the review, Enter again sends placeholders only", async () => {
  const page = await openMock("chatgpt");
  await page.keyboard.type(MESSAGE);
  await page.keyboard.press("Enter");

  await expect(panel(page)).toBeVisible();
  await expect(panel(page).locator("tbody tr")).toHaveCount(3);
  await expect(panel(page).locator(".message")).toHaveText(
    "Hoi PERSOON_1, mijn BSN is BSN_1 en mijn IBAN IBAN_1.",
  );
  await page.keyboard.press("Enter");

  await expect.poll(() => sent(page)).toEqual(["Hoi [PERSOON_1], mijn BSN is [BSN_1] en mijn IBAN [IBAN_1]."]);
  await expect(page.locator("body")).toHaveAttribute("data-reply-done", "1");

  // The user (and a screen reader) sees the real values again in the reply. Chrome's own
  // accessibility tree includes closed shadow roots; page scripts cannot reach them.
  await expect.poll(() => accessibleText(page)).toContain("111222333");
  const shown = await accessibleText(page);
  expect(shown).toContain("Sanne");
  expect(shown).toContain("NL91 ABNA 0417 1643 00");
  // ...but they are not in the page's DOM, where the site's own scripts could read them.
  const dom = await page.evaluate(() => document.documentElement.outerHTML);
  for (const secret of SECRETS) expect(dom).not.toContain(secret);
  await page.close();
});

test("Claude: the send button opens the review; 'Origineel versturen' sends this message unchanged", async () => {
  const page = await openMock("claude");
  await page.keyboard.type("Beste Daan, bel me op 06-12345678");
  await page.getByRole("button", { name: "Send message" }).click();

  await expect(panel(page)).toBeVisible();
  await panel(page).getByRole("button", { name: "Origineel versturen" }).click();
  await expect.poll(() => sent(page)).toEqual(["Beste Daan, bel me op 06-12345678"]);
  await page.close();
});

test("Claude: unticking a field keeps it, the rest is replaced", async () => {
  const page = await openMock("claude");
  await page.keyboard.type("Beste Daan, bel me op 06-12345678");
  await page.getByRole("button", { name: "Send message" }).click();
  await panel(page).getByLabel("Naam", { exact: true }).uncheck();
  await panel(page).getByRole("button", { name: /Vervangen en versturen/ }).click();
  await expect.poll(() => sent(page)).toEqual(["Beste Daan, bel me op [TELEFOON_1]"]);
  await page.close();
});

test("Escape goes back to the editor and sends nothing", async () => {
  const page = await openMock("chatgpt");
  await page.keyboard.type("Hoi Sanne");
  await page.keyboard.press("Enter");
  await expect(panel(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  expect(await sent(page)).toEqual([]);
  await expect(page.locator(".ProseMirror")).toHaveText("Hoi Sanne");
  await page.close();
});

test("multi-line messages keep their lines after the rewrite", async () => {
  const page = await openMock("chatgpt");
  await page.keyboard.type("Beste Sanne,");
  await page.keyboard.press("Shift+Enter");
  await page.keyboard.type("Mijn postcode is 1234 AB.");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect.poll(() => sent(page)).toEqual(["Beste [PERSOON_1],\nMijn postcode is [POSTCODE_1]."]);
  await page.close();
});

test("numbers pasted from Word, with its no-break spaces and dashes, are replaced and restored", async () => {
  const page = await openMock("claude");
  await page.locator(".ProseMirror").evaluate((editor) => {
    const data = new DataTransfer();
    data.setData("text/html", "<p>Mijn BSN is 111&nbsp;222&nbsp;333, IBAN NL91&nbsp;ABNA&nbsp;0417&nbsp;1643&nbsp;00, bel 06\u201312345678.</p>");
    data.setData("text/plain", "Mijn BSN is 111\u00a0222\u00a0333, IBAN NL91\u00a0ABNA\u00a00417\u00a01643\u00a000, bel 06\u201312345678.");
    editor.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  });
  // The editor really holds the special characters, so this test checks what it says.
  expect(await page.locator(".ProseMirror").evaluate((editor) => editor.textContent)).toContain("111\u00a0222\u00a0333");
  await page.getByRole("button", { name: "Send message" }).click();

  await expect(panel(page).locator("tbody tr")).toHaveCount(3);
  await panel(page).getByRole("button", { name: /Vervangen en versturen/ }).click();
  await expect.poll(() => sent(page)).toEqual(["Mijn BSN is [BSN_1], IBAN [IBAN_1], bel [TELEFOON_1]."]);
  await expect.poll(async () => (await accessibleText(page)).replaceAll("\u00a0", " ")).toContain("111 222 333");
  await page.close();
});

test("messages without personal data are sent straight away", async () => {
  const page = await openMock("chatgpt");
  await page.keyboard.type("Wat is de hoofdstad van Frankrijk?");
  await page.keyboard.press("Enter");
  await expect.poll(() => sent(page)).toEqual(["Wat is de hoofdstad van Frankrijk?"]);
  await expect(panel(page)).toHaveCount(0);
  await page.close();
});

test("the popup switches a type off, and the page follows", async () => {
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId(extensionPath)}/popup.html`);
  await expect(popup.getByRole("heading", { name: "Waakhond" })).toBeVisible();
  await expect(popup.locator("#types li")).toHaveCount(8);
  await popup.getByRole("switch", { name: "Namen vervangen" }).uncheck();

  const page = await openMock("chatgpt");
  await page.keyboard.type("Hoi Sanne, BSN 111222333");
  await page.keyboard.press("Enter");
  await expect(panel(page).locator("tbody tr")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect.poll(() => sent(page)).toEqual(["Hoi Sanne, BSN [BSN_1]"]);

  await popup.getByRole("switch", { name: "Namen vervangen" }).check();
  await popup.close();
  await page.close();
});

test("in English: the panel speaks English and the AI receives English placeholders", async () => {
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId(extensionPath)}/popup.html`);
  await popup.getByRole("radio", { name: "EN" }).check();
  await expect(popup.getByText("Types of data")).toBeVisible();
  await expect(popup.getByRole("switch", { name: "Replace names" })).toBeVisible();

  const page = await openMock("claude");
  await page.keyboard.type("Hi Sanne, call me on 06-12345678");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(panel(page).locator("h2")).toHaveText("Waakhond is checking your message");
  await expect(panel(page).locator(".message")).toHaveText("Hi PERSON_1, call me on PHONE_1");
  await panel(page).getByRole("button", { name: "Replace and send" }).click();
  await expect.poll(() => sent(page)).toEqual(["Hi [PERSON_1], call me on [PHONE_1]"]);
  await expect.poll(() => accessibleText(page)).toContain("06-12345678");

  // Back to Dutch for the remaining tests.
  await popup.getByRole("radio", { name: "NL" }).check();
  await expect(popup.getByText("Soorten gegevens")).toBeVisible();
  await popup.close();
  await page.close();
});

test("zero network requests leave the machine, and no console errors", async () => {
  const outside = requests.filter((url) => !url.startsWith(MOCK) && !url.startsWith("chrome-extension://"));
  expect(outside).toEqual([]);
  // The extension itself only ever loads its own packaged files.
  const fromExtension = requests.filter((url) => url.startsWith("chrome-extension://"));
  for (const url of fromExtension) expect(url).toMatch(/\/(popup\.(html|js|css)|icons\/icon-\d+\.png|fonts\/hanken-grotesk-latin\.woff2)$/);
  expect(consoleErrors).toEqual([]);
});
