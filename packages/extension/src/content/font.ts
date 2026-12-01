import fontBytes from "../../static/fonts/hanken-grotesk-latin.woff2";

/** The UI face, so the form's lettering is the same on every OS (Arial on Windows otherwise). */
export const UI_FONT_FAMILY = "Waakhond Grotesk";

let loaded = false;

/**
 * Registers the bundled Hanken Grotesk (SIL OFL 1.1) with the document.
 * The bytes are inside content.js: no request, no web-accessible resource.
 * Shadow roots cannot declare @font-face, so the face is added to document.fonts.
 */
export function loadUiFont(doc: Document): void {
  if (loaded || typeof FontFace !== "function") return;
  loaded = true;
  const face = new FontFace(UI_FONT_FAMILY, fontBytes, { weight: "100 900", style: "normal", display: "swap" });
  doc.fonts.add(face);
  void face.load().catch(() => undefined);
}
