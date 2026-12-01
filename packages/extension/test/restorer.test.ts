// @vitest-environment jsdom
import { Pseudonymizer } from "@waakhond/detector";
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
