import { makeDetection, precededByReferenceWord } from "../context.ts";
import type { Detection } from "../types.ts";

/**
 * Dutch phone numbers:
 *  - national: 0 + 9 digits (06 mobile, 010/020/0172 ... landlines)
 *  - international: +31 or 0031, optional "(0)", then 9 digits
 *  - an area code in brackets: "(020) 1234567", "(0172) 123456"; the
 *    total is checked below, so the bracket branch may take 5-8 digits
 * A single space or dash may sit between any two digits.
 */
const PHONE_PATTERN =
  /(?<![\w+])(?:(?:(?:\+|00)31[ -]?(?:\(0\)[ -]?)?[1-9]|0[1-9])(?:[ -]?\d){7,8}|\(0[1-9]\d{0,2}\)[ ]?(?:[ -]?\d){5,8})(?![\w]|[ -]?\d)/g;

/** Numbers that are not personal: free-phone and paid service lines, machine-to-machine. */
const SERVICE_PREFIXES = ["0800", "090", "097"];

function nationalDigits(raw: string): string {
  const digits = raw.replace(/\(0\)/, "").replace(/\D/g, "");
  if (digits.startsWith("0031")) return "0" + digits.slice(4);
  if (digits.startsWith("31") && raw.trimStart().startsWith("+")) return "0" + digits.slice(2);
  return digits;
}

export function findPhone(text: string): Detection[] {
  const out: Detection[] = [];
  for (const m of text.matchAll(PHONE_PATTERN)) {
    const national = nationalDigits(m[0]);
    if (national.length !== 10 || !national.startsWith("0")) continue;
    if (SERVICE_PREFIXES.some((p) => national.startsWith(p))) continue;
    if (precededByReferenceWord(text, m.index)) continue;
    out.push(makeDetection("TELEFOON", text, m.index, m.index + m[0].length));
  }
  return out;
}
