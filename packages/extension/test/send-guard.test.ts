// @vitest-environment jsdom
import { Pseudonymizer } from "@waakhond/detector";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SiteAdapter } from "../src/adapters/types.ts";
import { readComposerText } from "../src/content/editor.ts";
import { SendGuard } from "../src/content/send-guard.ts";
import type { ReviewDecision, ReviewRequest, ReviewUi } from "../src/content/send-guard.ts";
import { DEFAULT_SETTINGS } from "../src/shared/settings.ts";
import type { Settings } from "../src/shared/settings.ts";

/** A page with a textarea composer and a send button that records what was "sent". */
function setup(decision: ReviewDecision | ((r: ReviewRequest) => ReviewDecision), settings: Settings = DEFAULT_SETTINGS) {
  document.body.innerHTML = `<form><textarea id="c"></textarea><button id="send" type="button">send</button></form>`;
  const composer = document.getElementById("c") as HTMLTextAreaElement;
  const button = document.getElementById("send") as HTMLButtonElement;
  const sent: string[] = [];
  button.addEventListener("click", () => sent.push(composer.value));
  composer.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) sent.push(composer.value);
  });

  const adapter: SiteAdapter = {
    id: "chatgpt",
    name: "Test",
    hostnames: [],
    findComposer: () => composer,
    findSendButton: () => button,
  };
  const reviews: ReviewRequest[] = [];
  const notices: string[] = [];
  const ui: ReviewUi = {
    review: (r) => {
      reviews.push(r);
      return Promise.resolve(typeof decision === "function" ? decision(r) : decision);
    },
    notify: (msg) => notices.push(msg),
  };
  const pseudonymizer = new Pseudonymizer();
  const guard = new SendGuard({ doc: document, win: window, adapter, pseudonymizer, ui, getSettings: () => settings });
  guard.attach();
  return { composer, button, sent, reviews, notices, guard, pseudonymizer };
}

/** Long enough for the guard to wait two (emulated) animation frames. */
const flush = () => new Promise((r) => setTimeout(r, 120));

const enter = (el: HTMLElement) =>
  el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));

describe("SendGuard", () => {
  let ctx: ReturnType<typeof setup>;
  afterEach(() => ctx.guard.detach());

  describe("when the user confirms the replacement", () => {
    beforeEach(() => {
      ctx = setup((r) => ({ action: "replace", detections: r.detections }));
    });

    it("sends the pseudonymised text instead of the original (send button)", async () => {
      ctx.composer.value = "Hoi Sanne, mijn BSN is 111222333.";
      ctx.button.click();
      await flush();
      expect(ctx.sent).toEqual(["Hoi [PERSOON_1], mijn BSN is [BSN_1]."]);
      expect(ctx.reviews).toHaveLength(1);
    });

    it("sends the pseudonymised text instead of the original (Enter key)", async () => {
      ctx.composer.value = "Bel me op 0612345678";
      enter(ctx.composer);
      await flush();
      expect(ctx.sent).toEqual(["Bel me op [TELEFOON_1]"]);
    });

    it("replaces numbers that were pasted with no-break spaces", async () => {
      ctx.composer.value = "Mijn BSN is 111\u00a0222\u00a0333, bel 06\u00a012345678";
      ctx.button.click();
      await flush();
      expect(ctx.sent).toEqual(["Mijn BSN is [BSN_1], bel [TELEFOON_1]"]);
    });

    it("lets messages without personal data through untouched and without review", async () => {
      ctx.composer.value = "Wat is de hoofdstad van Frankrijk?";
      ctx.button.click();
      await flush();
      expect(ctx.sent).toEqual(["Wat is de hoofdstad van Frankrijk?"]);
      expect(ctx.reviews).toHaveLength(0);
    });

    it("does not intercept Shift+Enter (a new line)", async () => {
      ctx.composer.value = "Hoi Sanne";
      ctx.composer.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", shiftKey: true, bubbles: true }));
      await flush();
      expect(ctx.reviews).toHaveLength(0);
    });

    it("counts replacements", async () => {
      ctx.composer.value = "Hoi Sanne en Daan";
      ctx.button.click();
      await flush();
      expect(ctx.guard.replacedCount).toBe(2);
    });
  });

  it("sends the original when the user chooses to undo the replacement for this message", async () => {
    ctx = setup({ action: "original" });
    ctx.composer.value = "Hoi Sanne";
    ctx.button.click();
    await flush();
    expect(ctx.sent).toEqual(["Hoi Sanne"]);
    expect(ctx.pseudonymizer.size).toBe(0);
  });

  it("sends nothing when the user cancels", async () => {
    ctx = setup({ action: "cancel" });
    ctx.composer.value = "Hoi Sanne";
    ctx.button.click();
    await flush();
    expect(ctx.sent).toEqual([]);
    expect(ctx.composer.value).toBe("Hoi Sanne");
  });

  it("replaces only the items the user kept ticked", async () => {
    ctx = setup((r) => ({ action: "replace", detections: r.detections.filter((d) => d.type === "BSN") }));
    ctx.composer.value = "Hoi Sanne, BSN 111222333";
    ctx.button.click();
    await flush();
    expect(ctx.sent).toEqual(["Hoi Sanne, BSN [BSN_1]"]);
  });

  it("skips the review panel when preview is switched off", async () => {
    ctx = setup({ action: "cancel" }, { ...DEFAULT_SETTINGS, preview: false });
    ctx.composer.value = "Hoi Sanne";
    ctx.button.click();
    await flush();
    expect(ctx.reviews).toHaveLength(0);
    expect(ctx.sent).toEqual(["Hoi [PERSOON_1]"]);
  });

  it("does nothing when Waakhond is switched off", async () => {
    ctx = setup({ action: "cancel" }, { ...DEFAULT_SETTINGS, enabled: false });
    ctx.composer.value = "Hoi Sanne";
    ctx.button.click();
    await flush();
    expect(ctx.sent).toEqual(["Hoi Sanne"]);
  });

  it("respects per-type switches", async () => {
    ctx = setup((r) => ({ action: "replace", detections: r.detections }), {
      ...DEFAULT_SETTINGS,
      types: { ...DEFAULT_SETTINGS.types, PERSOON: false },
    });
    ctx.composer.value = "Hoi Sanne, BSN 111222333";
    ctx.button.click();
    await flush();
    expect(ctx.sent).toEqual(["Hoi Sanne, BSN [BSN_1]"]);
  });

  it("never sends when the editor did not accept the replacement", async () => {
    ctx = setup((r) => ({ action: "replace", detections: r.detections }));
    ctx.composer.value = "Hoi Sanne";
    // Simulate an editor that ignores programmatic edits.
    Object.defineProperty(ctx.composer, "value", { get: () => "Hoi Sanne", set: () => undefined, configurable: true });
    ctx.button.click();
    await flush();
    expect(readComposerText(ctx.composer)).toBe("Hoi Sanne");
    expect(ctx.sent).toEqual([]);
    expect(ctx.notices.length).toBeGreaterThan(0);
  });

  it("blocks the send when the message cannot be read completely (fail closed)", async () => {
    ctx = setup({ action: "replace", detections: [] });
    const div = document.createElement("div");
    div.contentEditable = "true";
    div.append("Hoi Sanne");
    // An editor whose DOM text and readable text disagree.
    Object.defineProperty(div, "textContent", { get: () => "Hoi Sanne en nog iets verborgens" });
    const guard = new SendGuard({
      doc: document,
      win: window,
      adapter: { id: "chatgpt", name: "t", hostnames: [], findComposer: () => div, findSendButton: () => ctx.button },
      pseudonymizer: new Pseudonymizer(),
      ui: { review: () => Promise.resolve({ action: "cancel" }), notify: (m) => ctx.notices.push(m) },
      getSettings: () => DEFAULT_SETTINGS,
    });
    ctx.guard.detach();
    guard.attach();
    ctx.button.click();
    await flush();
    expect(ctx.sent).toEqual([]);
    expect(ctx.notices.length).toBe(1);
    guard.detach();
  });

  it("offers the review a preview of the exact placeholders", async () => {
    let previewText = "";
    ctx = setup((r) => {
      previewText = r.preview(r.detections).text;
      return { action: "cancel" };
    });
    ctx.composer.value = "Hoi Sanne";
    ctx.button.click();
    await flush();
    expect(previewText).toBe("Hoi [PERSOON_1]");
    expect(ctx.pseudonymizer.size).toBe(0);
  });

  describe("other editors on the page (e.g. editing an earlier message)", () => {
    function addEditBox() {
      const form = document.createElement("form");
      const edit = document.createElement("textarea");
      const save = document.createElement("button");
      save.type = "button";
      save.textContent = "Verzenden";
      form.append(edit, save);
      document.body.append(form);
      return { edit, save };
    }

    it("checks Enter in a second editor and sends the redacted text from that editor", async () => {
      ctx = setup((r) => ({ action: "replace", detections: r.detections }));
      const { edit } = addEditBox();
      const sentFromEdit: string[] = [];
      edit.addEventListener("keydown", (e) => {
        if (e.key === "Enter") sentFromEdit.push(edit.value);
      });
      edit.value = "Bel Sanne op 0612345678";
      enter(edit);
      await flush();
      expect(ctx.reviews).toHaveLength(1);
      expect(sentFromEdit).toEqual(["Bel [PERSOON_1] op [TELEFOON_1]"]);
    });

    it("checks a click on a submit-like button next to a second editor, and clicks that same button", async () => {
      ctx = setup((r) => ({ action: "replace", detections: r.detections }));
      const { edit, save } = addEditBox();
      const saved: string[] = [];
      save.addEventListener("click", () => saved.push(edit.value));
      edit.value = "Mijn BSN is 111222333";
      save.click();
      await flush();
      expect(saved).toEqual(["Mijn BSN is [BSN_1]"]);
      expect(ctx.sent).toEqual([]); // the main composer was not touched
    });

    it("checks the editor next to the clicked button, even when the adapter's send selector matched it", async () => {
      ctx = setup((r) => ({ action: "replace", detections: r.detections }));
      const { edit, save } = addEditBox();
      // Make the edit form's button look exactly like the adapter's send button.
      const adapterButton = save;
      const guard = new SendGuard({
        doc: document,
        win: window,
        adapter: { id: "chatgpt", name: "t", hostnames: [], findComposer: () => ctx.composer, findSendButton: () => adapterButton },
        pseudonymizer: new Pseudonymizer(),
        ui: { review: (r) => Promise.resolve({ action: "replace", detections: r.detections }), notify: () => undefined },
        getSettings: () => DEFAULT_SETTINGS,
      });
      ctx.guard.detach();
      guard.attach();
      try {
        const saved: string[] = [];
        save.addEventListener("click", () => saved.push(edit.value));
        ctx.composer.value = ""; // the main composer is empty
        edit.value = "Mijn BSN is 111222333";
        save.click();
        await flush();
        expect(saved).toEqual(["Mijn BSN is [BSN_1]"]);
      } finally {
        guard.detach();
      }
    });

    it("still checks the main composer when the send button's form holds a different, empty editor", async () => {
      document.body.innerHTML = `<div id="main" contenteditable="true"></div><form><textarea hidden></textarea><button type="button" aria-label="Send message">send</button></form>`;
      const main = document.getElementById("main") as HTMLElement;
      const button = document.querySelector("button") as HTMLButtonElement;
      main.append("Mijn BSN is 111222333");
      const reviews: ReviewRequest[] = [];
      const guard = new SendGuard({
        doc: document,
        win: window,
        adapter: { id: "chatgpt", name: "t", hostnames: [], findComposer: () => main, findSendButton: () => button },
        pseudonymizer: new Pseudonymizer(),
        ui: { review: (r) => (reviews.push(r), Promise.resolve({ action: "cancel" })), notify: () => undefined },
        getSettings: () => DEFAULT_SETTINGS,
      });
      ctx = setup({ action: "cancel" });
      ctx.guard.detach();
      document.body.prepend(main, button.closest("form") as HTMLElement);
      guard.attach();
      try {
        const clicked = new MouseEvent("click", { bubbles: true, cancelable: true });
        button.dispatchEvent(clicked);
        await flush();
        expect(reviews).toHaveLength(1);
        expect(clicked.defaultPrevented).toBe(true);
      } finally {
        guard.detach();
      }
    });

    it("blocks the send when the clicked button could send two editors that both hold personal data", async () => {
      ctx = setup({ action: "replace", detections: [] });
      const { edit, save } = addEditBox();
      const notices: string[] = [];
      const reviews: ReviewRequest[] = [];
      const guard = new SendGuard({
        doc: document,
        win: window,
        adapter: { id: "chatgpt", name: "t", hostnames: [], findComposer: () => ctx.composer, findSendButton: () => save },
        pseudonymizer: new Pseudonymizer(),
        ui: { review: (r) => (reviews.push(r), Promise.resolve({ action: "replace", detections: r.detections })), notify: (m) => notices.push(m) },
        getSettings: () => DEFAULT_SETTINGS,
      });
      ctx.guard.detach();
      guard.attach();
      try {
        const saved: string[] = [];
        save.addEventListener("click", () => saved.push(edit.value));
        ctx.composer.value = "Hoi Sanne";
        edit.value = "Mijn BSN is 111222333";
        save.click();
        await flush();
        expect(saved).toEqual([]);
        expect(reviews).toHaveLength(0);
        expect(notices).toHaveLength(1);
      } finally {
        guard.detach();
      }
    });

    it("leaves unrelated buttons alone", async () => {
      ctx = setup((r) => ({ action: "replace", detections: r.detections }));
      const { edit, save } = addEditBox();
      save.textContent = "Annuleren";
      const clicks: string[] = [];
      save.addEventListener("click", () => clicks.push(edit.value));
      edit.value = "Mijn BSN is 111222333";
      save.click();
      await flush();
      expect(clicks).toEqual(["Mijn BSN is 111222333"]);
      expect(ctx.reviews).toHaveLength(0);
    });
  });

  it("ignores a second send attempt while the review is open", async () => {
    let resolve: (d: ReviewDecision) => void = () => undefined;
    const ui: ReviewUi = { review: () => new Promise((r) => (resolve = r)), notify: vi.fn() };
    ctx = setup({ action: "cancel" });
    ctx.guard.detach();
    const guard = new SendGuard({
      doc: document,
      win: window,
      adapter: { id: "chatgpt", name: "t", hostnames: [], findComposer: () => ctx.composer, findSendButton: () => ctx.button },
      pseudonymizer: new Pseudonymizer(),
      ui,
      getSettings: () => DEFAULT_SETTINGS,
    });
    guard.attach();
    ctx.composer.value = "Hoi Sanne";
    ctx.button.click();
    ctx.button.click();
    resolve({ action: "cancel" });
    await flush();
    expect(ctx.sent).toEqual([]);
    guard.detach();
  });
});
