import type { Detection, Pseudonymizer, PseudonymizeResult } from "@waakhond/detector";
import type { SiteAdapter } from "../adapters/types.ts";
import type { Settings } from "../shared/settings.ts";
import { normalise, readComposerText, writeComposerText } from "./editor.ts";

export interface ReviewRequest {
  text: string;
  detections: Detection[];
  /** The message as it would be sent with only `selected` replaced. Remembers nothing. */
  preview(selected: Detection[]): PseudonymizeResult;
}

export type ReviewDecision =
  | { action: "replace"; detections: Detection[] }
  | { action: "original" }
  | { action: "cancel" };

/** The on-page UI: the review panel and short notices. */
export interface ReviewUi {
  review(request: ReviewRequest): Promise<ReviewDecision>;
  notify(message: string): void;
}

export interface SendGuardDeps {
  doc: Document;
  win: Window;
  adapter: SiteAdapter;
  pseudonymizer: Pseudonymizer;
  ui: ReviewUi;
  getSettings(): Settings;
}

/**
 * Stands between the user and the send action.
 *
 * It listens in the capture phase on the window, so it runs before the site's
 * own handlers. When the message contains personal data it stops the send,
 * asks the user (or not, if preview is off), rewrites the editor content and
 * then triggers the send itself. If the rewrite cannot be verified, it never
 * sends: better a blocked message than a leaked one.
 */
export class SendGuard {
  readonly #deps: SendGuardDeps;
  #bypass = false;
  #busy = false;
  #replaced = 0;

  constructor(deps: SendGuardDeps) {
    this.#deps = deps;
  }

  /** Replacements made since the page loaded. */
  get replacedCount(): number {
    return this.#replaced;
  }

  attach(): void {
    this.#deps.win.addEventListener("keydown", this.#onKeydown, true);
    this.#deps.win.addEventListener("click", this.#onClick, true);
    this.#deps.win.addEventListener("submit", this.#onSubmit, true);
  }

  detach(): void {
    this.#deps.win.removeEventListener("keydown", this.#onKeydown, true);
    this.#deps.win.removeEventListener("click", this.#onClick, true);
    this.#deps.win.removeEventListener("submit", this.#onSubmit, true);
  }

  /**
   * Enter in the main composer, or in any other editor on the site (for example
   * the box for editing an earlier message): every place you can send from is checked.
   */
  readonly #onKeydown = (event: KeyboardEvent): void => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing || event.altKey) return;
    if (!(event.target instanceof Node)) return;
    const composer = this.#deps.adapter.findComposer(this.#deps.doc);
    if (composer?.contains(event.target)) {
      this.#intercept(event, [composer]);
      return;
    }
    const editor = editorAround(event.target);
    if (editor) this.#intercept(event, [editor], editor);
  };

  readonly #onClick = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) return;
    const button = this.#deps.adapter.findSendButton(this.#deps.doc);
    if (button?.contains(event.target)) {
      // Check every editor this button could send: the main composer AND the editor
      // next to the button (a look-alike "Send message" may belong to the box for
      // editing an earlier message). The decision covers all of them at once, and
      // the re-send uses the very button the user clicked.
      const composer = this.#deps.adapter.findComposer(this.#deps.doc);
      const near = editorNear(button);
      const candidates = [composer, near].filter((e, i, all): e is HTMLElement => !!e && all.indexOf(e) === i);
      this.#intercept(event, candidates, button);
      return;
    }
    // Any other submit-like button that belongs to an editor ("Verzenden", "Opslaan", type=submit).
    const other = event.target.closest<HTMLElement>("button, [role='button'], input[type='submit']");
    if (!other || !isSubmitLike(other)) return;
    const editor = editorNear(other);
    if (editor) this.#intercept(event, [editor], other);
  };

  readonly #onSubmit = (event: SubmitEvent): void => {
    const composer = this.#deps.adapter.findComposer(this.#deps.doc);
    if (!composer || !(event.target instanceof Node) || !event.target.contains(composer)) return;
    this.#intercept(event, [composer]);
  };

  /**
   * Decide for one send attempt. `candidates` are all editors this action could
   * send; `trigger` is the control to use again for sending (default: the
   * composer's own send button, or Enter in the composer).
   *  - nothing personal in any candidate: let the site send
   *  - personal data in exactly one: stop, review that one, re-send with `trigger`
   *  - personal data in more than one, or an editor that cannot be read: stop and say so
   */
  #intercept(event: Event, candidates: HTMLElement[], trigger?: HTMLElement): void {
    if (this.#bypass) return; // our own re-send
    const stop = () => {
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    if (this.#busy) {
      stop(); // a review is already open: swallow repeated clicks and Enters
      return;
    }
    const settings = this.#deps.getSettings();
    if (!settings.enabled) return;

    const dirty: { editor: HTMLElement; text: string; detections: Detection[] }[] = [];
    for (const editor of candidates) {
      let text: string;
      try {
        text = readComposerText(editor);
      } catch {
        // We could not account for every character in an editor: never send blind.
        stop();
        this.#deps.ui.notify("Waakhond kon je bericht niet volledig lezen en heeft het niet verstuurd.");
        return;
      }
      if (text.trim() === "") continue;
      const detections = this.#deps.pseudonymizer.findAll(text, { enabled: settings.types });
      if (detections.length > 0) dirty.push({ editor, text, detections });
    }
    if (dirty.length === 0) return;

    stop();
    if (dirty.length > 1) {
      this.#deps.ui.notify(
        "Waakhond ziet persoonsgegevens in meer dan één invoerveld en heeft niets verstuurd. Verstuur ze één voor één.",
      );
      return;
    }
    const [{ editor, text, detections }] = dirty as [(typeof dirty)[number]];
    this.#busy = true;
    void this.#handle(editor, text, detections, settings, trigger).finally(() => {
      this.#busy = false;
    });
  }

  async #handle(
    composer: HTMLElement,
    text: string,
    detections: Detection[],
    settings: Settings,
    trigger: HTMLElement | undefined,
  ): Promise<void> {
    const decision: ReviewDecision = settings.preview
      ? await this.#deps.ui.review({
          text,
          detections,
          preview: (selected) => this.#deps.pseudonymizer.preview(text, { detections: selected }),
        })
      : { action: "replace", detections };

    if (decision.action === "cancel") {
      composer.focus();
      return;
    }
    if (decision.action === "original" || decision.detections.length === 0) {
      this.#send(composer, trigger);
      return;
    }

    // The user may have edited the message while the panel was open.
    if (safeRead(composer) !== text) {
      this.#deps.ui.notify("Je bericht is gewijzigd tijdens de controle. Druk opnieuw op verzenden.");
      return;
    }

    const result = this.#deps.pseudonymizer.pseudonymize(text, { detections: decision.detections });
    writeComposerText(composer, result.text);
    await settle(this.#deps.win);

    const written = safeRead(composer);
    if (written === undefined || normalise(written) !== normalise(result.text)) {
      // Leave the user's text alone: any new send attempt is checked again from scratch.
      this.#deps.ui.notify(
        "Waakhond kon je bericht niet veilig aanpassen en heeft het niet verstuurd. Controleer je bericht en probeer het opnieuw.",
      );
      return;
    }
    this.#replaced += result.replacements.length;
    this.#send(composer, trigger);
  }

  /** Trigger the site's own send, letting our listeners step aside once. */
  #send(composer: HTMLElement, trigger?: HTMLElement): void {
    this.#bypass = true;
    try {
      if (trigger && trigger !== composer) {
        trigger.click();
        return;
      }
      const candidate = trigger === composer ? null : this.#deps.adapter.findSendButton(this.#deps.doc);
      // Only use the site's send button if it belongs to this composer's form;
      // a look-alike elsewhere could send a different editor.
      const scope = candidate?.closest("form, fieldset");
      const button = candidate && (!scope || scope.contains(composer)) ? candidate : null;
      if (button && !(button as HTMLButtonElement).disabled) {
        button.click();
      } else {
        composer.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true, cancelable: true }));
      }
    } finally {
      this.#bypass = false;
    }
  }
}

const EDITOR = 'textarea, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]';
const SUBMIT_WORDS = /\b(send|submit|save|verzend|verzenden|versturen|verstuur|opslaan|bewaar|bijwerken|update)\b/i;

/** The editor (textarea or contenteditable root) that contains `node`, outside Waakhond's own UI. */
function editorAround(node: Node): HTMLElement | null {
  const el = node instanceof Element ? node : node.parentElement;
  let editor = el?.closest<HTMLElement>(EDITOR) ?? null;
  // For nested contenteditable, use the outermost root.
  while (editor?.parentElement?.closest(EDITOR)) editor = editor.parentElement.closest<HTMLElement>(EDITOR);
  if (!editor || editor.closest("[data-waakhond-ui]")) return null;
  return editor;
}

function isSubmitLike(button: HTMLElement): boolean {
  if (button.getAttribute("type") === "submit") return true;
  const label = `${button.getAttribute("aria-label") ?? ""} ${button.textContent ?? ""} ${button.dataset.testid ?? ""}`;
  return SUBMIT_WORDS.test(label);
}

/** The single editor in the button's form, or in the closest ancestor (up to 5 levels) that holds one. */
function editorNear(button: HTMLElement): HTMLElement | null {
  let scope: HTMLElement | null = button.closest("form") ?? button.parentElement;
  for (let level = 0; scope && level < 5; level++, scope = scope.parentElement) {
    const editors = [...scope.querySelectorAll<HTMLElement>(EDITOR)].filter((e) => !e.parentElement?.closest(EDITOR));
    if (editors.length === 1) return editorAround(editors[0] as HTMLElement);
    if (editors.length > 1) return null;
  }
  return null;
}

function safeRead(composer: HTMLElement): string | undefined {
  try {
    return readComposerText(composer);
  } catch {
    return undefined;
  }
}

/** Give the site's editor two frames to process the paste and re-enable its send button. */
function settle(win: Window): Promise<void> {
  return new Promise((resolve) => {
    const raf = win.requestAnimationFrame?.bind(win) ?? ((cb: () => void) => win.setTimeout(cb, 16));
    raf(() => raf(() => resolve()));
  });
}
