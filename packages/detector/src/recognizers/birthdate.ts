import { makeDetection } from "../context.ts";
import type { Detection } from "../types.ts";

/**
 * A date is only a date of birth when the text says so. We look for a birth
 * keyword and take the first date that follows it within a short window.
 */
const BIRTH_KEYWORD =
  /(?<![\wÀ-ÿ])(?:geboren|geb\.|geb(?=[\s:])|geboortedatum|geboorte\s?datum|geb\.?\s?datum|d\.o\.b\.?|date of birth|born|geboortedag)/gi;

const MONTHS: Readonly<Record<string, number>> = {
  januari: 1, jan: 1, februari: 2, feb: 2, maart: 3, mrt: 3, mar: 3, april: 4, apr: 4, mei: 5, juni: 6, jun: 6,
  juli: 7, jul: 7, augustus: 8, aug: 8, september: 9, sept: 9, sep: 9, oktober: 10, okt: 10, oct: 10,
  november: 11, nov: 11, december: 12, dec: 12,
};

const MONTH_NAMES = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join("|");

const DATE = new RegExp(
  String.raw`(?<!\d)(?:` +
    String.raw`(\d{1,2})([-/.])(\d{1,2})\2((?:19|20)\d{2}|\d{2})` + // 12-03-1987
    String.raw`|((?:19|20)\d{2})-(\d{1,2})-(\d{1,2})` + // 1987-03-12
    String.raw`|(\d{1,2})\s+(${MONTH_NAMES})\.?\s+((?:19|20)\d{2})` + // 12 maart 1987
    String.raw`)(?!\d)`,
  "i",
);

const WINDOW = 40;

function plausible(day: number, month: number): boolean {
  return day >= 1 && day <= 31 && month >= 1 && month <= 12;
}

export function findBirthdates(text: string): Detection[] {
  const out: Detection[] = [];
  for (const kw of text.matchAll(BIRTH_KEYWORD)) {
    const from = kw.index + kw[0].length;
    const window = text.slice(from, from + WINDOW);
    const m = DATE.exec(window);
    if (!m) continue;
    // The gap between keyword and date must stay on one line.
    if (window.slice(0, m.index).includes("\n")) continue;

    let day: number;
    let month: number;
    if (m[1] !== undefined) {
      day = Number(m[1]);
      month = Number(m[3]);
    } else if (m[5] !== undefined) {
      day = Number(m[7]);
      month = Number(m[6]);
    } else {
      day = Number(m[8]);
      month = MONTHS[(m[9] ?? "").toLowerCase()] ?? 0;
    }
    if (!plausible(day, month)) continue;

    const start = from + m.index;
    out.push(makeDetection("GEBOORTEDATUM", text, start, start + m[0].length));
  }
  return out;
}
