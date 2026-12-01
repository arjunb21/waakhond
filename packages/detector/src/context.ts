import type { Detection, PiiType } from "./types.ts";

/**
 * Words that say "the number after me is a business reference, not personal data".
 * Used to suppress BSN and phone matches such as "Ordernummer 111222333".
 */
const REFERENCE_WORDS =
  /(order|bestel|factuur|klant|artikel|referentie|kenmerk|dossier|zaak|polis|contract|lid|leden|ticket|registratie|kvk|btw|transactie|zending|track|pakket|offerte|project|batch|serie|product|sku|ean|bon|nota)\s*(?:nummer|nr\.?|no\.?|code|id)?\s*[:#.]?\s*$/i;

/** True when the text just before `start` (same line, up to 30 chars) names a business reference. */
export function precededByReferenceWord(text: string, start: number): boolean {
  const lineStart = text.lastIndexOf("\n", start - 1) + 1;
  const window = text.slice(Math.max(lineStart, start - 30), start);
  return REFERENCE_WORDS.test(window);
}

/** Build a detection from a regex match group, keeping offsets exact. */
export function makeDetection(type: PiiType, text: string, start: number, end: number): Detection {
  return { type, start, end, text: text.slice(start, end) };
}
