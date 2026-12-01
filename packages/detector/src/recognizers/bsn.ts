import { isValidBsn } from "../checksums.ts";
import { makeDetection, precededByReferenceWord } from "../context.ts";
import type { Detection } from "../types.ts";

/**
 * Nine digits, optionally grouped with dots or spaces in the common ways
 * (123456782, 123.456.782, 1234.56.782, 1234 56 782, 123 456 782, 12.34.56.782).
 * Only numbers that pass the elfproef are reported.
 */
const BSN_PATTERN =
  /(?<![\w.,/-])(\d{9}|\d{3}([. ])\d{3}\2\d{3}|\d{4}([. ])\d{2}\3\d{3}|\d{2}\.\d{2}\.\d{2}\.\d{3})(?![\w/-]|[.,]\d)/g;

export function findBsn(text: string): Detection[] {
  const out: Detection[] = [];
  for (const m of text.matchAll(BSN_PATTERN)) {
    const value = m[1] ?? "";
    const start = m.index;
    if (!isValidBsn(value)) continue;
    if (precededByReferenceWord(text, start)) continue;
    out.push(makeDetection("BSN", text, start, start + value.length));
  }
  return out;
}
