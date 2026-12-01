import { detect } from "./detect.ts";
import { PII_TYPES } from "./types.ts";
import type { DetectOptions, Detection, PiiType } from "./types.ts";

export interface Replacement {
  type: PiiType;
  /** The real value as it appeared in the text. */
  original: string;
  placeholder: string;
  /** Position of the original in the input text. */
  start: number;
  end: number;
}

export interface PseudonymizeResult {
  text: string;
  replacements: Replacement[];
}

export interface PseudonymizeOptions extends DetectOptions {
  /** Use these detections instead of running the detector (e.g. after the user unticked some). */
  detections?: readonly Detection[];
}

/**
 * Swaps personal data for placeholders such as [PERSOON_1] and swaps them back.
 *
 * One instance holds the mapping for one conversation. It lives only in memory:
 * nothing is persisted, and `clear()` forgets everything. The same value always
 * gets the same placeholder, so the AI can still tell people apart.
 */
export class Pseudonymizer {
  readonly #byKey = new Map<string, string>(); // normalised value -> placeholder
  readonly #byPlaceholder = new Map<string, string>(); // placeholder -> original value
  readonly #counters = new Map<PiiType, number>();

  /** Run the detector with the given options. */
  findAll(text: string, options: DetectOptions = {}): Detection[] {
    return detect(text, options);
  }

  pseudonymize(text: string, options: PseudonymizeOptions = {}): PseudonymizeResult {
    return this.#run(text, options, true);
  }

  /** What pseudonymize would produce, without remembering any new values. */
  preview(text: string, options: PseudonymizeOptions = {}): PseudonymizeResult {
    return this.#run(text, options, false);
  }

  #run(text: string, options: PseudonymizeOptions, commit: boolean): PseudonymizeResult {
    const draft = new Map<string, string>();
    const draftCounters = new Map<PiiType, number>();
    const detections = [...(options.detections ?? detect(text, options))].sort((a, b) => a.start - b.start);
    const replacements: Replacement[] = [];
    let out = "";
    let cursor = 0;
    for (const d of detections) {
      if (d.start < cursor) continue; // defensive: skip overlaps
      const placeholder = commit ? this.#placeholderFor(d.type, d.text) : this.#draftPlaceholderFor(d.type, d.text, draft, draftCounters);
      out += text.slice(cursor, d.start) + placeholder;
      cursor = d.end;
      replacements.push({ type: d.type, original: d.text, placeholder, start: d.start, end: d.end });
    }
    out += text.slice(cursor);
    return { text: out, replacements };
  }

  /** Replace every placeholder this instance issued with its real value. */
  restore(text: string): string {
    if (this.#byPlaceholder.size === 0) return text;
    return text.replace(PLACEHOLDER_PATTERN, (match: string, type: string, n: string) => {
      return this.#byPlaceholder.get(`[${type}_${n}]`) ?? match;
    });
  }

  /** Number of distinct values currently mapped. */
  get size(): number {
    return this.#byPlaceholder.size;
  }

  /** Forget every mapping. */
  clear(): void {
    this.#byKey.clear();
    this.#byPlaceholder.clear();
    this.#counters.clear();
  }

  #draftPlaceholderFor(type: PiiType, value: string, draft: Map<string, string>, counters: Map<PiiType, number>): string {
    const key = `${type}:${normalise(type, value)}`;
    const existing = this.#byKey.get(key) ?? draft.get(key);
    if (existing !== undefined) return existing;
    const n = (counters.get(type) ?? this.#counters.get(type) ?? 0) + 1;
    counters.set(type, n);
    const placeholder = `[${type}_${n}]`;
    draft.set(key, placeholder);
    return placeholder;
  }

  #placeholderFor(type: PiiType, value: string): string {
    const key = `${type}:${normalise(type, value)}`;
    const existing = this.#byKey.get(key);
    if (existing !== undefined) return existing;
    const n = (this.#counters.get(type) ?? 0) + 1;
    this.#counters.set(type, n);
    const placeholder = `[${type}_${n}]`;
    this.#byKey.set(key, placeholder);
    this.#byPlaceholder.set(placeholder, value);
    return placeholder;
  }
}

/**
 * Matches [TYPE_N], the markdown-escaped \[TYPE\_N\], and a bare TYPE_N.
 * Brackets are optional on each side because chat UIs sometimes drop them.
 */
const PLACEHOLDER_PATTERN = new RegExp(
  String.raw`(?:\\?\[)?\b(${PII_TYPES.join("|")})\\?_(\d{1,4})\b(?:\\?\])?`,
  "g",
);

/** Two spellings of the same value should share a placeholder. */
function normalise(type: PiiType, value: string): string {
  switch (type) {
    case "BSN":
    case "IBAN":
    case "TELEFOON":
    case "POSTCODE":
      return value.replace(/[\s.\-()]/g, "").toUpperCase();
    default:
      return value.replace(/\s+/g, " ").trim().toLowerCase();
  }
}
