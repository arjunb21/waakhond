// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { adapterFor, chatgpt, claude } from "../src/adapters/index.ts";

function page(html: string): Document {
  const doc = document.implementation.createHTMLDocument("t");
  doc.body.innerHTML = html;
  return doc;
}

describe("adapterFor", () => {
  it("picks the adapter by hostname", () => {
    expect(adapterFor("chatgpt.com")?.id).toBe("chatgpt");
    expect(adapterFor("chat.openai.com")?.id).toBe("chatgpt");
    expect(adapterFor("claude.ai")?.id).toBe("claude");
  });

  it("returns nothing for other sites, including look-alike hostnames", () => {
    expect(adapterFor("example.com")).toBeUndefined();
    expect(adapterFor("chatgpt.com.evil.example")).toBeUndefined();
    expect(adapterFor("notclaude.ai")).toBeUndefined();
  });
});

describe("chatgpt adapter", () => {
  const doc = page(`
    <form><div id="prompt-textarea" contenteditable="true" class="ProseMirror"><p>hoi</p></div>
    <button data-testid="send-button">send</button></form>`);

  it("finds the composer and the send button", () => {
    expect(chatgpt.findComposer(doc)?.id).toBe("prompt-textarea");
    expect(chatgpt.findSendButton(doc)?.dataset.testid).toBe("send-button");
  });
});

describe("claude adapter", () => {
  const doc = page(`
    <fieldset><div contenteditable="true" class="ProseMirror"><p>hoi</p></div>
    <button aria-label="Send message">send</button></fieldset>`);

  it("finds the composer and the send button", () => {
    expect(claude.findComposer(doc)?.className).toBe("ProseMirror");
    expect(claude.findSendButton(doc)?.getAttribute("aria-label")).toBe("Send message");
  });

  it("returns null when the page has no composer yet", () => {
    expect(claude.findComposer(page("<main></main>"))).toBeNull();
  });
});
