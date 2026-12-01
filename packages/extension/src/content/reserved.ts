/**
 * Is this placeholder already visible in the page (outside editors)?
 *
 * After a reload or "Vergeet alles", the conversation can still show
 * placeholders from an earlier session whose values are gone. New placeholders
 * must not reuse those numbers: the old reply would then show the wrong
 * person's data, and the AI would see one label for two people.
 * Placeholders that this session restored are not in the page's text (they are
 * drawn in closed shadow roots), so only foreign ones are found here.
 */
export function placeholderOnPage(doc: Document, placeholder: string): boolean {
  const m = /^\[?([A-Z][A-Z_]*)_(\d+)\]?$/.exec(placeholder);
  if (!m) return false;
  const [, label = "", n = ""] = m;
  // Labels may contain underscores (DATE_OF_BIRTH); markdown may escape each one.
  const pattern = new RegExp(String.raw`\b${label.replace(/_/g, String.raw`\\?_`)}\\?_${n}\b`);
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node as Text;
    if (!pattern.test(text.data)) continue;
    const el = text.parentElement;
    if (el?.closest('[contenteditable=""], [contenteditable="true"], textarea, input')) continue;
    return true;
  }
  return false;
}
