// @vitest-environment jsdom
import { PLACEHOLDER_LABELS, Pseudonymizer } from "@waakhond/detector";
import { STRINGS } from "../src/shared/i18n.ts";
import { afterEach, describe, expect, it } from "vitest";
import { ReviewPanel } from "../src/content/review-panel.ts";
import type { ReviewDecision } from "../src/content/send-guard.ts";

function open(text: string) {
  const p = new Pseudonymizer();
  const detections = p.findAll(text);
  const panel = new ReviewPanel(document);
  const decision: Promise<ReviewDecision> = panel.review({ text, detections, preview: (d) => p.preview(text, { detections: d }) });
  const root = document.querySelector("[data-waakhond-ui]")?.shadowRoot;
  if (!root) throw new Error("panel not mounted");
  return { panel, decision, root, detections };
}

const press = (root: ShadowRoot, key: string) =>
  (root.querySelector(".panel") as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

describe("ReviewPanel", () => {
  afterEach(() => document.body.replaceChildren());

  it("lists every field with its type, original value and placeholder", () => {
    const { root } = open("Hoi Sanne, mijn BSN is 111222333.");
    const rows = [...root.querySelectorAll("tbody tr")].map((tr) => tr.textContent?.replace(/\s+/g, " ").trim());
    expect(rows).toEqual([expect.stringContaining("Sanne"), expect.stringContaining("111222333")]);
    expect(root.textContent).toContain("PERSOON_1");
    expect(root.textContent).toContain("BSN_1");
  });

  it("shows the message as it will be sent", () => {
    const { root } = open("Hoi Sanne");
    expect(root.querySelector(".message")?.textContent).toBe("Hoi PERSOON_1");
  });

  it("updates the preview and the count when a field is unticked", () => {
    const { root } = open("Hoi Sanne, BSN 111222333");
    const box = root.querySelector<HTMLInputElement>('tbody input[type="checkbox"]')!;
    box.click();
    expect(root.querySelector(".message")?.textContent).toBe("Hoi Sanne, BSN BSN_1");
    expect(root.querySelector(".count")?.textContent).toContain("1 van 2");
  });

  it("returns the ticked fields when the user confirms", async () => {
    const { root, decision } = open("Hoi Sanne, BSN 111222333");
    root.querySelector<HTMLInputElement>('tbody input[type="checkbox"]')!.click();
    root.querySelector<HTMLButtonElement>('[data-action="replace"]')!.click();
    const d = await decision;
    expect(d.action).toBe("replace");
    expect(d.action === "replace" && d.detections.map((x) => x.type)).toEqual(["BSN"]);
  });

  it("confirms with Enter and goes back with Escape", async () => {
    const a = open("Hoi Sanne");
    press(a.root, "Enter");
    expect((await a.decision).action).toBe("replace");

    const b = open("Hoi Sanne");
    press(b.root, "Escape");
    expect((await b.decision).action).toBe("cancel");
  });

  it("sends the original for this message only", async () => {
    const { root, decision } = open("Hoi Sanne");
    root.querySelector<HTMLButtonElement>('[data-action="original"]')!.click();
    expect((await decision).action).toBe("original");
  });

  it("removes itself after a decision", async () => {
    const { root, decision } = open("Hoi Sanne");
    root.querySelector<HTMLButtonElement>('[data-action="cancel"]')!.click();
    await decision;
    expect(document.querySelector("[data-waakhond-ui]")).toBeNull();
  });

  it("renders values as text, never as HTML", () => {
    const { root } = open("Hoi Sanne <img src=x onerror=alert(1)>");
    expect(root.querySelector("img")).toBeNull();
    expect(root.querySelector(".message")?.textContent).toContain("<img src=x onerror=alert(1)>");
  });

  it("puts focus on the primary action so Enter works straight away", () => {
    const { root } = open("Hoi Sanne");
    expect(root.activeElement?.getAttribute("data-action")).toBe("replace");
  });

  describe("placement next to the composer (seen live: ChatGPT's logged-out composer sits mid-screen)", () => {
    function openNear(rect: { top: number; bottom: number }) {
      const composer = document.createElement("div");
      document.body.append(composer);
      composer.getBoundingClientRect = () => ({ top: rect.top, bottom: rect.bottom, left: 100, right: 700, width: 600, height: rect.bottom - rect.top, x: 100, y: rect.top, toJSON: () => ({}) });
      Object.defineProperty(window, "innerHeight", { value: 750, configurable: true });
      Object.defineProperty(window, "innerWidth", { value: 1400, configurable: true });
      const p = new Pseudonymizer();
      const text = "Hoi Sanne";
      void new ReviewPanel(document, () => composer).review({ text, detections: p.findAll(text), preview: (d) => p.preview(text, { detections: d }) });
      return document.querySelector("[data-waakhond-ui]")!.shadowRoot!.querySelector<HTMLElement>(".panel")!;
    }

    it("goes below the composer, never off-screen, when there is more room below", () => {
      const panel = openNear({ top: 300, bottom: 380 });
      expect(panel.style.top).toBe("392px");
      expect(panel.style.maxHeight).toBe("346px");
    });

    it("goes above the composer with a height that fits the space above", () => {
      const panel = openNear({ top: 600, bottom: 680 });
      expect(panel.style.bottom).toBe("162px");
      expect(panel.style.maxHeight).toBe("560px");
    });
  });

  it("speaks English when asked", async () => {
    const p = new Pseudonymizer({ labels: PLACEHOLDER_LABELS.en });
    const text = "Hi Sanne, my BSN is 111222333";
    const panel = new ReviewPanel(document, () => null, () => STRINGS.en);
    const decision = panel.review({ text, detections: p.findAll(text), preview: (d) => p.preview(text, { detections: d }) });
    const root = document.querySelector("[data-waakhond-ui]")!.shadowRoot!;
    expect(root.querySelector("h2")?.textContent).toBe("Waakhond is checking your message");
    expect(root.querySelector(".message")?.textContent).toBe("Hi PERSON_1, my BSN is BSN_1");
    expect(root.textContent).toContain("Name");
    expect(root.querySelector('[data-action="original"]')?.textContent).toBe("Send original");
    root.querySelector<HTMLButtonElement>('[data-action="cancel"]')!.click();
    await decision;
  });

  it("follows the host page's theme", () => {
    document.body.style.backgroundColor = "rgb(33, 33, 33)";
    const { root } = open("Hoi Sanne");
    expect(root.querySelector(".panel")?.getAttribute("data-theme")).toBe("dark");
    document.body.style.backgroundColor = "";
  });
});
