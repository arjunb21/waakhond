import { makeDetection } from "../context.ts";
import type { Detection } from "../types.ts";

/**
 * Dutch postcode: four digits (first is not 0) and two letters.
 * Upper case with or without a space ("1234 AB", "1234AB"), or lower case
 * written together ("1234ab"). SA, SD and SS are never issued.
 */
const POSTCODE_PATTERN = /(?<![\wÀ-ÿ€$.,])[1-9]\d{3}(?: ?([A-Z]{2})|([a-z]{2}))(?![\wÀ-ÿ])/g;

const NEVER_ISSUED = new Set(["SA", "SD", "SS"]);

/** Units and abbreviations that commonly follow a 4-digit number. */
const UNITS = new Set([
  // Real postcodes can use any pair except SA/SD/SS, so this list stays short:
  // only units that are commonly written in capitals after a 4-digit number.
  "MB", "GB", "TB", "KG", "MG", "KM", "CM", "MM", "ML", "KW", "MW", "PK",
]);

export function findPostcode(text: string): Detection[] {
  const out: Detection[] = [];
  for (const m of text.matchAll(POSTCODE_PATTERN)) {
    const letters = (m[1] ?? m[2] ?? "").toUpperCase();
    if (NEVER_ISSUED.has(letters) || UNITS.has(letters)) continue;
    out.push(makeDetection("POSTCODE", text, m.index, m.index + m[0].length));
  }
  return out;
}
