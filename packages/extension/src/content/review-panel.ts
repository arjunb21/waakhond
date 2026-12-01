import type { Detection } from "@waakhond/detector";
import { TYPE_LABELS } from "../shared/labels.ts";
import { PANEL_CSS } from "./panel-styles.ts";
import { UI_HOST_ATTRIBUTE } from "./restorer.ts";
import type { ReviewDecision, ReviewRequest, ReviewUi } from "./send-guard.ts";

const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * The in-page review: shows which fields will be replaced, lets the user untick
 * single fields, and answers with one decision. Everything is built with DOM
 * methods and textContent (never innerHTML), inside a shadow root.
 */
export class ReviewPanel implements ReviewUi {
  readonly #doc: Document;
  readonly #anchor: () => HTMLElement | null;

  /** `anchor` returns the composer, so the panel can sit right above it. */
  constructor(doc: Document, anchor: () => HTMLElement | null = () => null) {
    this.#doc = doc;
    this.#anchor = anchor;
  }

  review(request: ReviewRequest): Promise<ReviewDecision> {
    return new Promise((resolve) => {
      const doc = this.#doc;
      const { host, root } = mountHost(doc);
      const theme = hostTheme(doc);
      const selected = request.detections.map(() => true);

      const panel = el(doc, "div", { class: "panel", role: "dialog", "aria-labelledby": "wh-title", "aria-describedby": "wh-count", "data-theme": theme });

      // Band
      const band = el(doc, "header", { class: "band" });
      const title = el(doc, "h2", { id: "wh-title" }, "Waakhond controleert je bericht");
      const count = el(doc, "span", { class: "count", id: "wh-count", "aria-live": "polite" });
      band.append(title, count);

      // Fields
      const body = el(doc, "div", { class: "body" });
      const table = el(doc, "table");
      table.append(el(doc, "caption", {}, "Gevonden persoonsgegevens en hun vervanging"));
      const tbody = el(doc, "tbody");
      const tags: HTMLElement[] = [];
      const rows: HTMLElement[] = [];
      request.detections.forEach((d, i) => {
        const row = el(doc, "tr");
        const id = `wh-f${i}`;
        const box = el(doc, "input", { type: "checkbox", id }) as HTMLInputElement;
        box.checked = true;
        box.addEventListener("change", () => {
          selected[i] = box.checked;
          row.classList.toggle("off", !box.checked);
          update();
        });
        const pick = el(doc, "td", { class: "pick" });
        pick.append(box);
        const kind = el(doc, "th", { class: "kind", scope: "row" });
        kind.append(el(doc, "label", { for: id }, TYPE_LABELS[d.type].short));
        const original = el(doc, "td", { class: "original" }, d.text);
        const arrow = el(doc, "td", { class: "arrow", "aria-hidden": "true" });
        arrow.append(arrowIcon(doc));
        const target = el(doc, "td", { class: "target" });
        const tag = el(doc, "span", { class: "tag" });
        target.append(tag);
        tags.push(tag);
        rows.push(row);
        row.append(pick, kind, original, arrow, target);
        tbody.append(row);
      });
      table.append(tbody);

      // Preview
      const preview = el(doc, "section", { class: "preview", "aria-labelledby": "wh-preview" });
      const message = el(doc, "p", { class: "message" });
      preview.append(el(doc, "h3", { id: "wh-preview" }, "Zo gaat je bericht weg"), message);
      body.append(table, preview);

      // Actions
      const actions = el(doc, "footer", { class: "actions" });
      const back = el(doc, "button", { type: "button", "data-action": "cancel" }, "Terug");
      const original = el(doc, "button", { type: "button", class: "secondary", "data-action": "original" }, "Origineel versturen");
      original.title = "Verstuur dit ene bericht zonder vervanging";
      const primary = el(doc, "button", { type: "button", class: "primary", "data-action": "replace", "aria-keyshortcuts": "Enter" });
      const primaryLabel = el(doc, "span", {}, "Vervangen en versturen");
      primary.append(primaryLabel);
      back.setAttribute("aria-keyshortcuts", "Escape");
      actions.append(back, original, primary);

      panel.append(band, body, actions);
      root.append(panel);

      function chosen(): Detection[] {
        return request.detections.filter((_, i) => selected[i]);
      }

      function update(): void {
        const result = request.preview(chosen());
        const byStart = new Map(result.replacements.map((r) => [r.start, r.placeholder]));
        request.detections.forEach((d, i) => {
          const tag = tags[i];
          if (tag) tag.textContent = stripBrackets(byStart.get(d.start) ?? request.preview([d]).replacements[0]?.placeholder ?? "");
        });
        renderMessage(doc, message, result.text);
        const n = chosen().length;
        const total = request.detections.length;
        count.textContent =
          n === total ? `${total} ${total === 1 ? "veld" : "velden"} vervangen` : `${n} van ${total} velden vervangen`;
        primaryLabel.textContent = n === 0 ? "Versturen zonder vervanging" : "Vervangen en versturen";
      }

      const finish = (decision: ReviewDecision) => {
        doc.removeEventListener("keydown", onDocKey, true);
        host.remove();
        resolve(decision);
      };

      back.addEventListener("click", () => finish({ action: "cancel" }));
      original.addEventListener("click", () => finish({ action: "original" }));
      primary.addEventListener("click", () => finish({ action: "replace", detections: chosen() }));

      panel.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          finish({ action: "cancel" });
        } else if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) {
          e.preventDefault();
          finish({ action: "replace", detections: chosen() });
        } else if (e.key === "Tab") {
          trapFocus(e, panel);
        }
        // Keep the site's own shortcuts from reacting to keys typed in the panel.
        e.stopPropagation();
      });

      // Escape also works while focus is still in the page (e.g. after a mouse click elsewhere).
      const onDocKey = (e: KeyboardEvent) => {
        if (e.key === "Escape" && !host.contains(e.target as Node)) finish({ action: "cancel" });
      };
      doc.addEventListener("keydown", onDocKey, true);

      update();
      place(panel, this.#anchor());
      primary.focus();
    });
  }

  notify(message: string): void {
    const doc = this.#doc;
    const { host, root } = mountHost(doc);
    const notice = el(doc, "div", { class: "notice", role: "alert", "data-theme": hostTheme(doc) });
    const close = el(doc, "button", { type: "button", "aria-label": "Melding sluiten" });
    close.append(closeIcon(doc));
    close.addEventListener("click", () => host.remove());
    notice.append(el(doc, "p", {}, message), close);
    root.append(notice);
    place(notice, this.#anchor());
    doc.defaultView?.setTimeout(() => host.remove(), 9000);
  }
}

// ---------- helpers ----------

function mountHost(doc: Document): { host: HTMLElement; root: ShadowRoot } {
  const host = doc.createElement("div");
  host.setAttribute(UI_HOST_ATTRIBUTE, "");
  const root = host.attachShadow({ mode: "open" });
  const style = doc.createElement("style");
  style.textContent = PANEL_CSS;
  root.append(style);
  doc.body.append(host);
  return { host, root };
}

function el(doc: Document, tag: string, attrs: Record<string, string> = {}, text?: string): HTMLElement {
  const node = doc.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
}

const stripBrackets = (p: string) => p.replace(/^\[|\]$/g, "");

/** The message as it will be sent, with every placeholder set as a form field. */
function renderMessage(doc: Document, target: HTMLElement, text: string): void {
  const parts: Node[] = [];
  let cursor = 0;
  for (const m of text.matchAll(/\[([A-Z]+_\d+)\]/g)) {
    parts.push(doc.createTextNode(text.slice(cursor, m.index)));
    parts.push(el(doc, "span", { class: "field" }, m[1] ?? ""));
    cursor = m.index + m[0].length;
  }
  parts.push(doc.createTextNode(text.slice(cursor)));
  target.replaceChildren(...parts);
}

/** Light or dark, from the chat site's actual background (not the OS setting). */
function hostTheme(doc: Document): "light" | "dark" {
  const view = doc.defaultView;
  for (const node of [doc.body, doc.documentElement]) {
    if (!node || !view) continue;
    const rgb = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(view.getComputedStyle(node).backgroundColor);
    if (!rgb || rgb[4] === "0") continue;
    const [r, g, b] = [rgb[1], rgb[2], rgb[3]].map(Number) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128 ? "dark" : "light";
  }
  return view?.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** Sit just above the composer, centred on it; fall back to the bottom centre. */
function place(panel: HTMLElement, anchor: HTMLElement | null): void {
  const view = panel.ownerDocument.defaultView;
  const vw = view?.innerWidth ?? 1024;
  const vh = view?.innerHeight ?? 768;
  const width = Math.min(440, vw - 24);
  const rect = anchor?.getBoundingClientRect();
  if (rect && rect.width > 0 && rect.top > 200) {
    panel.style.left = `${Math.max(12, Math.min(vw - width - 12, rect.left + rect.width / 2 - width / 2))}px`;
    panel.style.bottom = `${Math.max(12, vh - rect.top + 12)}px`;
  } else {
    panel.style.left = `${Math.max(12, vw / 2 - width / 2)}px`;
    panel.style.bottom = "24px";
  }
}

function trapFocus(e: KeyboardEvent, container: HTMLElement): void {
  const focusable = [...container.querySelectorAll<HTMLElement>("input, button")];
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = (container.getRootNode() as ShadowRoot).activeElement;
  if (!first || !last) return;
  if (e.shiftKey && active === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && active === last) {
    e.preventDefault();
    first.focus();
  }
}

function svg(doc: Document, paths: string[], size = 16): SVGSVGElement {
  const s = doc.createElementNS(SVG_NS, "svg");
  s.setAttribute("width", String(size));
  s.setAttribute("height", String(size));
  s.setAttribute("viewBox", "0 0 16 16");
  s.setAttribute("fill", "none");
  s.setAttribute("stroke", "currentColor");
  s.setAttribute("stroke-width", "1.5");
  s.setAttribute("stroke-linecap", "round");
  s.setAttribute("stroke-linejoin", "round");
  for (const d of paths) {
    const p = doc.createElementNS(SVG_NS, "path");
    p.setAttribute("d", d);
    s.append(p);
  }
  return s;
}

const arrowIcon = (doc: Document) => svg(doc, ["M3 8h9", "M9 5l3 3-3 3"]);
const closeIcon = (doc: Document) => svg(doc, ["M4 4l8 8", "M12 4l-8 8"], 14);
