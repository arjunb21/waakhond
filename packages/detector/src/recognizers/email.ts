import { makeDetection } from "../context.ts";
import type { Detection } from "../types.ts";

const LABEL = "[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?";
const EMAIL_PATTERN = new RegExp(
  `(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+@${LABEL}(?:\\.${LABEL})*\\.[A-Za-z]{2,24}(?![A-Za-z0-9-])`,
  "g",
);

export function findEmail(text: string): Detection[] {
  return [...text.matchAll(EMAIL_PATTERN)].map((m) =>
    makeDetection("EMAIL", text, m.index, m.index + m[0].length),
  );
}
