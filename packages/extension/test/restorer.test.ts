// @vitest-environment jsdom
import { PLACEHOLDER_LABELS, Pseudonymizer } from "@waakhond/detector";
import { STRINGS } from "../src/shared/i18n.ts";
import { afterEach, describe, expect, it } from "vitest";
import { ReplyRestorer } from "../src/content/restorer.ts";

const flush = () => new Promise((r) => setTimeout(r, 30));

/** Text as the user sees it: the page's text plus what Waakhond renders in its closed shadow roots. */
function visibleText(root: Node): string {
  let out = "";
  for (const node of Array.from(root.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) out += (node as Text).data;
    else if (node instanceof HTMLElement && node.hasAttribute("data-waakhond-value")) out += ReplyRestorer.shownValueOf(node);
    else out += visibleText(node);
  }
  return out;
}

describe("ReplyRestorer", () => {
  let restorer: ReplyRestorer | undefined;
  afterEach(() => restorer?.stop());

  function setup() {
    document.body.innerHTML = `<main><div id="reply"></div><div id="composer" contenteditable="true"></div></main>`;
    const p = new Pseudonymizer();
    p.pseudonymize("Hoi Sanne, BSN 111222333");
    restorer = new ReplyRestorer(document.body, p);
    restorer.start();
    return { p, reply: document.getElementById("reply")!, composer: document.getElementById("composer")! };
  }

  it("shows real values for placeholders that are already on the page", () => {
    document.body.innerHTML = `<p id="x">Dag [PERSOON_1]</p>`;
    const p = new Pseudonymizer();
    p.pseudonymize("Hoi Sanne");
    restorer = new ReplyRestorer(document.body, p);
    restorer.start();
    expect(visibleText(document.getElementById("x")!)).toBe("Dag Sanne");
  });

  it("never writes a real value into the page's own DOM", async () => {
    const { reply } = setup();
    reply.innerHTML = "<p>Beste [PERSOON_1], uw BSN is [BSN_1].</p>";
    await flush();
    expect(visibleText(reply)).toBe("Beste Sanne, uw BSN is 111222333.");
    // What the site's scripts can read: no Sanne, no BSN.
    expect(document.body.innerHTML).not.toContain("Sanne");
    expect(document.body.innerHTML).not.toContain("111222333");
    expect(document.body.textContent).not.toContain("Sanne");
  });

  it("keeps the site's own text node in the document (no React crash on removeChild)", async () => {
    const { reply } = setup();
    const own = document.createTextNode("Dag [PERSOON_1]!");
    reply.append(own);
    await flush();
    expect(own.isConnected).toBe(true);
    expect(() => reply.removeChild(own)).not.toThrow();
    await flush();
    expect(visibleText(reply)).toBe("");
  });

  it("re-renders cleanly when the site rewrites its text node", async () => {
    const { reply } = setup();
    const own = document.createTextNode("Dag [PERSOON_1]");
    reply.append(own);
    await flush();
    own.data = "Dag [PERSOON_1], uw BSN [BSN_1]";
    await flush();
    expect(visibleText(reply)).toBe("Dag Sanne, uw BSN 111222333");
  });

  it("rebuilds cleanly when a placeholder BEFORE a restored one becomes known later", async () => {
    const { p, reply } = setup(); // PERSOON_1 = Sanne
    const own = document.createTextNode("A [PERSOON_2] B [PERSOON_1] C");
    reply.append(own);
    await flush();
    expect(visibleText(reply)).toBe("A [PERSOON_2] B Sanne C");
    p.pseudonymize("Hoi Daan"); // PERSOON_2 = Daan
    reply.append(document.createElement("span")); // any DOM change
    await flush();
    await flush();
    expect(visibleText(reply)).toBe("A Daan B Sanne C");
    restorer!.removeAll();
    expect(own.data).toBe("A [PERSOON_2] B [PERSOON_1] C");
  });

  it("restores a placeholder AFTER a restored one once it becomes known", async () => {
    const { p, reply } = setup();
    reply.append(document.createTextNode("A [PERSOON_1] B [PERSOON_2] C"));
    await flush();
    p.pseudonymize("Hoi Daan");
    reply.append(document.createElement("span"));
    await flush();
    await flush();
    expect(visibleText(reply)).toBe("A Sanne B Daan C");
  });

  it("restores English placeholders and labels the value in English", async () => {
    document.body.innerHTML = `<main><div id="reply"></div></main>`;
    const p = new Pseudonymizer({ labels: PLACEHOLDER_LABELS.en });
    p.pseudonymize("Born on 12-03-1987, geboren op 12-03-1987");
    restorer = new ReplyRestorer(document.body, p, () => STRINGS.en);
    restorer.start();
    const reply = document.getElementById("reply")!;
    reply.textContent = "Your date of birth is [DATE_OF_BIRTH_1].";
    await flush();
    expect(visibleText(reply)).toBe("Your date of birth is 12-03-1987.");
    expect(reply.querySelector("[data-waakhond-value]")?.getAttribute("title")).toBe("Waakhond: the AI saw [DATE_OF_BIRTH_1]");
  });

  it("restores placeholders in replies that appear later", async () => {
    const { reply } = setup();
    reply.innerHTML = "<p>Beste <strong>[PERSOON_1]</strong>, uw BSN [BSN_1] is bekend.</p>";
    await flush();
    expect(visibleText(reply)).toBe("Beste Sanne, uw BSN 111222333 is bekend.");
  });

  it("restores text that changes while streaming", async () => {
    const { reply } = setup();
    const node = document.createTextNode("Beste ");
    reply.append(node);
    await flush();
    node.data = "Beste [PERSOON_1], fijn";
    await flush();
    expect(visibleText(reply)).toBe("Beste Sanne, fijn");
  });

  it("never touches the composer, so the placeholders are what gets sent", async () => {
    const { composer } = setup();
    composer.textContent = "Hoi [PERSOON_1]";
    await flush();
    expect(composer.textContent).toBe("Hoi [PERSOON_1]");
  });

  it("marks restored values so the user can see what was swapped back", async () => {
    const { reply } = setup();
    reply.textContent = "Dag [PERSOON_1]";
    await flush();
    expect(restorer!.restoredCount).toBe(1);
  });
});
