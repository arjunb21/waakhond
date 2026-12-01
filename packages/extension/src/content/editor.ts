/**
 * Reading and writing the chat site's message editor.
 *
 * Both sites use ProseMirror, which keeps its own model of the text: changing
 * the DOM directly would be undone on the next keystroke. So we write the way a
 * user would: select everything and paste. ProseMirror handles paste events
 * natively, which keeps its model, undo history and the site's state in sync.
 */

export type Composer = HTMLElement;

const isTextField = (el: Element): el is HTMLTextAreaElement | HTMLInputElement =>
  el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement;

/** The composer's text, one line per paragraph. */
export function readComposerText(el: Composer): string {
  if (isTextField(el)) return el.value;
  const blocks = el.querySelectorAll("p, div:not(:has(p, div)), li, pre");
  if (blocks.length === 0) return el.textContent ?? "";
  return Array.from(blocks, (b) => (b.querySelector("br.ProseMirror-trailingBreak") && b.textContent === "" ? "" : (b.textContent ?? ""))).join("\n");
}

/**
 * Replace the composer's whole content with `text`.
 * Tries a synthetic paste first (what ProseMirror understands best), then the
 * editing command API, then a plain DOM rewrite as a last resort. The caller
 * must check the result with readComposerText before sending.
 */
export function writeComposerText(el: Composer, text: string): void {
  if (isTextField(el)) {
    // React tracks the value through the prototype setter; use it so the change is seen.
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
    if (setter) setter.call(el, text);
    else el.value = text;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    return;
  }

  el.focus();
  selectAll(el);

  if (typeof DataTransfer === "function" && typeof ClipboardEvent === "function") {
    const data = new DataTransfer();
    data.setData("text/plain", text);
    const paste = new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true });
    el.dispatchEvent(paste);
    if (normalise(readComposerText(el)) === normalise(text)) return;
    selectAll(el);
  }

  const doc = el.ownerDocument;
  if (typeof doc.execCommand === "function" && doc.execCommand("insertText", false, text)) {
    if (normalise(readComposerText(el)) === normalise(text)) return;
  }

  // Last resort: rebuild the paragraphs with text nodes (never innerHTML).
  el.replaceChildren(
    ...text.split("\n").map((line) => {
      const p = doc.createElement("p");
      p.textContent = line;
      return p;
    }),
  );
  el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
}

function selectAll(el: HTMLElement): void {
  const selection = el.ownerDocument.getSelection();
  if (!selection) return;
  const range = el.ownerDocument.createRange();
  range.selectNodeContents(el);
  selection.removeAllRanges();
  selection.addRange(range);
}

/** Compare texts the way an editor may reformat them: ignore trailing space and non-breaking spaces. */
export function normalise(text: string): string {
  return text.replace(/\u00a0/g, " ").replace(/[ \t]+$/gm, "").replace(/\n+$/, "").trim();
}
