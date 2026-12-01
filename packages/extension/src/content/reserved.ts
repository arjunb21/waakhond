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
  const bare = placeholder.replace(/^\[|\]$/g, "");
  const [type, n] = bare.split("_");
  if (!type || !n) return false;
  const pattern = new RegExp(String.raw`\b${type}\\?_${n}\b`);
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
