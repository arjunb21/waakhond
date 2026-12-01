import { firstMatch } from "./types.ts";
import type { SiteAdapter } from "./types.ts";

/** chatgpt.com: a ProseMirror editor with id "prompt-textarea". */
export const chatgpt: SiteAdapter = {
  id: "chatgpt",
  name: "ChatGPT",
  hostnames: ["chatgpt.com", "chat.openai.com"],
  findComposer: (doc) =>
    firstMatch(doc, [
      '#prompt-textarea[contenteditable="true"]',
      "#prompt-textarea",
      'form div.ProseMirror[contenteditable="true"]',
      'textarea[name="prompt-textarea"]',
      "textarea#mobile-composer-prompt",
      'textarea[aria-label="Chat with ChatGPT"]',
      "form textarea",
    ]),
  findSendButton: (doc) =>
    firstMatch(doc, [
      'button[data-testid="send-button"]',
      "button#composer-submit-button",
      'button[aria-label="Send prompt"]',
      'button[aria-label="Prompt verzenden"]',
      'button[aria-label="Send message"]',
      'button[aria-label="Bericht verzenden"]',
      'form button[type="submit"]',
    ]),
};
