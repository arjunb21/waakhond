import type { Pseudonymizer } from "@waakhond/detector";
import { STRINGS } from "../shared/i18n.ts";
import type { Strings } from "../shared/i18n.ts";
import { hostTheme } from "./theme.ts";

/** Our own UI is rendered inside an element with this attribute. */
export const UI_HOST_ATTRIBUTE = "data-waakhond-ui";
/** Marks the inline elements that show a restored value. */
export const VALUE_HOST_ATTRIBUTE = "data-waakhond-value";


/** Values shown in closed shadow roots. Lives in the extension's isolated world only. */
const shownValues = new WeakMap<Element, string>();

/** Dotted underline marks a value shown by Waakhond: dark ochre on light pages (>= 3:1), signal yellow on dark. */
const valueStyle = (theme: "light" | "dark") => `
  :host { all: initial; display: inline; font: inherit; color: inherit; }
  span {
    font: inherit; color: inherit;
    text-decoration: underline dotted ${theme === "dark" ? "#ffd21f" : "#8a6a00"};
    text-decoration-thickness: 2px;
    text-decoration-skip-ink: none;
    text-underline-offset: 3px;
  }
`;

/** One site-owned text node we split, and the nodes we added after it. */
interface Group {
  anchor: Text;
  /** What we left in the anchor; if the site changes it, we rebuild. */
  expected: string;
  /** The site's original text, put back when Waakhond is switched off. */
  original: string;
  /** How many placeholders of `original` were known when we split it. */
  known: number;
  added: Node[];
}

/**
 * Shows the real values again in what the user sees, without handing them to the site.
 *
 * The chat site's own scripts (and any session-replay analytics they run) can
 * read the page's DOM, so real values never go into it. Instead:
 *  - the site's text node keeps only the text before the first placeholder;
 *  - after it we insert our own nodes: plain text pieces, and for each
 *    placeholder an empty <span data-waakhond-value> whose CLOSED shadow root
 *    renders the real value. Page scripts see an empty span.
 *  - we never remove a node the site owns (React would crash on removeChild).
 *    When the site rewrites or removes its node, we remove only our own nodes
 *    and build again.
 * Editors are skipped, so what you send is never "restored".
 */
export class ReplyRestorer {
  readonly #root: Node;
  readonly #pseudonymizer: Pseudonymizer;
  readonly #strings: () => Strings;
  readonly #groups = new Set<Group>();
  readonly #anchors = new WeakSet<Text>();
  readonly #ours = new WeakSet<Node>();
  #observer: MutationObserver | undefined;
  #scheduled = false;
  #restored = 0;

  constructor(root: Node, pseudonymizer: Pseudonymizer, strings: () => Strings = () => STRINGS.nl) {
    this.#root = root;
    this.#pseudonymizer = pseudonymizer;
    this.#strings = strings;
  }

  /** Placeholders in any label this tab may have used (Dutch, English, ...). */
  #pattern(): RegExp {
    return this.#pseudonymizer.placeholderPattern();
  }

  /** For tests: the value a value-host shows inside its closed shadow root. */
  static shownValueOf(host: Element): string {
    return shownValues.get(host) ?? "";
  }

  /** Number of placeholders shown as real values so far. */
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

  /** Remove everything we added and put the site's text back exactly as it was. */
  removeAll(): void {
    for (const group of this.#groups) this.#undo(group, true);
  }

  /** Scan the whole root now. */
  restoreNow(): void {
    // 1. Groups whose site node was removed or rewritten: drop our nodes.
    //    Groups whose original text now holds more known placeholders (one became
    //    known after we split): put the original back and split it again, whole.
    //    A live anchor is never split a second time.
    const rebuild: Text[] = [];
    for (const group of this.#groups) {
      if (!group.anchor.isConnected) this.#undo(group, false);
      else if (group.anchor.data !== group.expected) {
        this.#undo(group, false);
        rebuild.push(group.anchor);
      } else if (this.#knownIn(group.original) !== group.known) {
        this.#undo(group, true);
        rebuild.push(group.anchor);
      }
    }
    if (this.#pseudonymizer.size === 0) return;

    // 2. Split every text node that holds a known placeholder.
    const doc = this.#root.ownerDocument ?? (this.#root as Document);
    const walker = doc.createTreeWalker(this.#root, NodeFilter.SHOW_TEXT);
    const todo: Text[] = [...rebuild];
    // Without the g flag, for a stateless presence check (a global regex's test() moves lastIndex).
    const hasPlaceholder = new RegExp(this.#pattern().source);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node as Text;
      if (this.#ours.has(text) || this.#anchors.has(text) || rebuild.includes(text)) continue;
      if (hasPlaceholder.test(text.data) && !isExcluded(text)) todo.push(text);
    }
    for (const text of todo) this.#split(text);
  }

  #split(anchor: Text): void {
    const data = anchor.data;
    const doc = anchor.ownerDocument;
    const pieces: Node[] = [];
    let cursor = 0;
    let first = -1;
    for (const m of data.matchAll(this.#pattern())) {
      const value = this.#pseudonymizer.restore(m[0]);
      if (value === m[0]) continue; // not one of ours
      if (first < 0) first = m.index;
      else pieces.push(this.#text(doc, data.slice(cursor, m.index)));
      pieces.push(this.#valueHost(doc, value, m[0]));
      cursor = m.index + m[0].length;
    }
    if (first < 0) return;
    pieces.push(this.#text(doc, data.slice(cursor)));

    const parent = anchor.parentNode;
    if (!parent) return;
    const expected = data.slice(0, first);
    anchor.data = expected;
    parent.insertBefore(fragmentOf(doc, pieces), anchor.nextSibling);
    this.#groups.add({ anchor, expected, original: data, known: this.#knownIn(data), added: pieces });
    this.#anchors.add(anchor);
    this.#restored += pieces.filter((p) => p instanceof Element).length;
  }

  /** Number of placeholders in `text` that this tab can restore. */
  #knownIn(text: string): number {
    let n = 0;
    for (const m of text.matchAll(this.#pattern())) if (this.#pseudonymizer.restore(m[0]) !== m[0]) n++;
    return n;
  }

  #text(doc: Document, data: string): Text {
    const t = doc.createTextNode(data);
    this.#ours.add(t);
    return t;
  }

  #valueHost(doc: Document, value: string, placeholder: string): HTMLElement {
    const host = doc.createElement("span");
    host.setAttribute(VALUE_HOST_ATTRIBUTE, "");
    host.title = this.#strings().restoredTitle(placeholder.replace(/\\/g, ""));
    const shadow = host.attachShadow({ mode: "closed" });
    const style = doc.createElement("style");
    style.textContent = valueStyle(hostTheme(doc));
    const span = doc.createElement("span");
    span.textContent = value;
    shadow.append(style, span);
    shownValues.set(host, value);
    this.#ours.add(host);
    return host;
  }

  /** Remove our nodes; optionally put the site's original text (with placeholders) back. */
  #undo(group: Group, putBack: boolean): void {
    for (const node of group.added) node.parentNode?.removeChild(node);
    if (putBack && group.anchor.isConnected && group.anchor.data === group.expected) group.anchor.data = group.original;
    this.#groups.delete(group);
    this.#anchors.delete(group.anchor);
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

function fragmentOf(doc: Document, nodes: Node[]): DocumentFragment {
  const fragment = doc.createDocumentFragment();
  fragment.append(...nodes);
  return fragment;
}

/** Text inside an editor, a form field or our own UI is left alone. */
function isExcluded(node: Text): boolean {
  const el = node.parentElement;
  if (!el) return true;
  return el.closest(`[contenteditable=""], [contenteditable="true"], textarea, input, [${UI_HOST_ATTRIBUTE}]`) !== null;
}
