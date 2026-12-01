import { firstMatch } from "./types.ts";
import type { SiteAdapter } from "./types.ts";

/** claude.ai: a ProseMirror (Tiptap) editor inside the composer fieldset. */
export const claude: SiteAdapter = {
  id: "claude",
  name: "Claude",
  hostnames: ["claude.ai"],
  findComposer: (doc) =>
    firstMatch(doc, [
      'div[contenteditable="true"][data-testid="chat-input"]',
      'fieldset div.ProseMirror[contenteditable="true"]',
      'div.ProseMirror[contenteditable="true"]',
    ]),
  findSendButton: (doc) =>
    firstMatch(doc, [
      'button[data-testid="chat-input-send"]',
      'button[aria-label="Send message"]',
      'button[aria-label="Send Message"]',
      'button[aria-label="Bericht verzenden"]',
      'fieldset button[type="submit"]',
    ]),
};
