import { PII_TYPES } from "@waakhond/detector";
import type { Pseudonymizer } from "@waakhond/detector";

/** Cheap pre-check before calling restore on a text node. */
const MAYBE_PLACEHOLDER = new RegExp(`(?:${PII_TYPES.join("|")})\\\\?_\\d`);

/** Our own UI is rendered inside an element with this attribute. */
export const UI_HOST_ATTRIBUTE = "data-waakhond-ui";

/**
 * Puts the real values back into what the user sees.
 *
 * It watches the page for new or changed text (the AI's reply streams in) and
 * rewrites text nodes that contain placeholders this tab issued. Only the
 * displayed text changes: the conversation stored by the AI provider keeps the
 * placeholders. Editors are skipped, so what you send is never "restored".
 */
export class ReplyRestorer {
  readonly #root: Node;
  readonly #pseudonymizer: Pseudonymizer;
  #observer: MutationObserver | undefined;
  #scheduled = false;
  #restored = 0;

  constructor(root: Node, pseudonymizer: Pseudonymizer) {
    this.#root = root;
    this.#pseudonymizer = pseudonymizer;
  }

  /** Number of placeholders swapped back so far. */
  get restoredCount(): number {
    return this.#restored;
  }

  start(): void {
    this.restoreNow();
    const view = this.#root.ownerDocument?.defaultView ?? (this.#root as Document).defaultView;
    if (!view) return;
    this.#observer = new view.MutationObserver(() => this.#schedule());
    this.#observer.observe(this.#root, { childList: true, subtree: true, characterData: true });
  }

  stop(): void {
    this.#observer?.disconnect();
    this.#observer = undefined;
  }

  /** Scan the whole root now. */
  restoreNow(): void {
    if (this.#pseudonymizer.size === 0) return;
    const doc = this.#root.ownerDocument ?? (this.#root as Document);
    const walker = doc.createTreeWalker(this.#root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node as Text;
      if (!MAYBE_PLACEHOLDER.test(text.data) || isExcluded(text)) continue;
      const restored = this.#pseudonymizer.restore(text.data);
      if (restored !== text.data) {
        this.#restored += countPlaceholders(text.data) - countPlaceholders(restored);
        text.data = restored;
      }
    }
  }

  #schedule(): void {
    if (this.#scheduled) return;
    this.#scheduled = true;
    queueMicrotask(() => {
      this.#scheduled = false;
      this.restoreNow();
    });
  }
}

function countPlaceholders(text: string): number {
  return text.match(new RegExp(MAYBE_PLACEHOLDER.source, "g"))?.length ?? 0;
}

/** Text inside an editor, a form field or our own UI is left alone. */
function isExcluded(node: Text): boolean {
  const el = node.parentElement;
  if (!el) return true;
  return el.closest(`[contenteditable=""], [contenteditable="true"], textarea, input, [${UI_HOST_ATTRIBUTE}]`) !== null;
}
