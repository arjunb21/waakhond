// @vitest-environment jsdom
import { Pseudonymizer } from "@waakhond/detector";
import { afterEach, describe, expect, it } from "vitest";
import { ReplyRestorer } from "../src/content/restorer.ts";

const flush = () => new Promise((r) => setTimeout(r, 30));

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

  it("restores placeholders in text that is already on the page", () => {
    document.body.innerHTML = `<p id="x">Dag [PERSOON_1]</p>`;
    const p = new Pseudonymizer();
    p.pseudonymize("Hoi Sanne");
    restorer = new ReplyRestorer(document.body, p);
    restorer.start();
    expect(document.getElementById("x")!.textContent).toBe("Dag Sanne");
  });

  it("restores placeholders in replies that appear later", async () => {
    const { reply } = setup();
    reply.innerHTML = "<p>Beste <strong>[PERSOON_1]</strong>, uw BSN [BSN_1] is bekend.</p>";
    await flush();
    expect(reply.textContent).toBe("Beste Sanne, uw BSN 111222333 is bekend.");
  });

  it("restores text that changes while streaming", async () => {
    const { reply } = setup();
    const node = document.createTextNode("Beste ");
    reply.append(node);
    await flush();
    node.data = "Beste [PERSOON_1], fijn";
    await flush();
    expect(reply.textContent).toBe("Beste Sanne, fijn");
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
