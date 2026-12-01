/**
 * A site adapter holds everything that is specific to one chat website.
 * ChatGPT and Claude change their HTML often, so this is deliberately tiny:
 * which hostnames, and how to find the message editor and the send button.
 * Each lookup tries a list of selectors, newest first, so one renamed
 * attribute does not break the extension.
 */
export interface SiteAdapter {
  readonly id: "chatgpt" | "claude";
  readonly name: string;
  readonly hostnames: readonly string[];
  findComposer(doc: Document): HTMLElement | null;
  findSendButton(doc: Document): HTMLElement | null;
}

/** The first element that matches any selector, in order. */
export function firstMatch(doc: Document, selectors: readonly string[]): HTMLElement | null {
  for (const selector of selectors) {
    const el = doc.querySelector<HTMLElement>(selector);
    if (el) return el;
  }
  return null;
}
