import { isValidIban } from "../checksums.ts";
import { makeDetection } from "../context.ts";
import type { Detection } from "../types.ts";

/** Compact form (any case) or the printed form in groups of four (upper case). */
const COMPACT = /(?<![A-Za-z0-9])[A-Za-z]{2}\d{2}[A-Za-z0-9]{11,30}(?![A-Za-z0-9])/g;
const GROUPED = /(?<![A-Za-z0-9])[A-Z]{2}\d{2}(?: [A-Z0-9]{4}){2,7}(?: [A-Z0-9]{1,3})?(?![A-Za-z0-9])/g;

export function findIban(text: string): Detection[] {
  const out: Detection[] = [];
  for (const m of text.matchAll(COMPACT)) {
    if (isValidIban(m[0])) out.push(makeDetection("IBAN", text, m.index, m.index + m[0].length));
  }
  for (const m of text.matchAll(GROUPED)) {
    // The grouped pattern can swallow a following capitalised word or number
    // group; shrink one group at a time until the checksum passes.
    let candidate = m[0];
    while (candidate.length >= 15) {
      if (isValidIban(candidate)) {
        out.push(makeDetection("IBAN", text, m.index, m.index + candidate.length));
        break;
      }
      const lastSpace = candidate.lastIndexOf(" ");
      if (lastSpace < 0) break;
      candidate = candidate.slice(0, lastSpace);
    }
  }
  return out;
}
