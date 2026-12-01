import { detect } from "../src/index.ts";
import type { PiiType } from "../src/index.ts";

/** The texts of all detections of one type, in order. */
export function found(text: string, type: PiiType): string[] {
  return detect(text)
    .filter((d) => d.type === type)
    .map((d) => d.text);
}

/** Every detection as "TYPE:text", for asserting on the whole result. */
export function all(text: string): string[] {
  return detect(text).map((d) => `${d.type}:${d.text}`);
}
