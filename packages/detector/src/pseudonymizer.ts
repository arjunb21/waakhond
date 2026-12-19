import { detect } from "./detect.ts";
import { PLACEHOLDER_LABELS, placeholderPattern } from "./labels.ts";
import { plainValue } from "./plain.ts";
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
export interface PseudonymizerOptions {
  /**
   * Placeholders that must not be issued, for example because an earlier session
   * left them on the page. Reusing one would make "[PERSOON_1]" mean two people.
   */
  isReserved?: (placeholder: string) => boolean;
  /** The words inside placeholders. Default: Dutch (`PLACEHOLDER_LABELS.nl`). */
  labels?: Readonly<Partial<Record<PiiType, string>>>;
}

export class Pseudonymizer {
  readonly #isReserved: (placeholder: string) => boolean;
  #labels: Record<PiiType, string> = { ...PLACEHOLDER_LABELS.nl };
  /** Every label this instance may have issued, so restore keeps working after a language switch. */
  readonly #knownLabels = new Set<string>([...Object.values(PLACEHOLDER_LABELS.nl), ...Object.values(PLACEHOLDER_LABELS.en)]);
  readonly #byKey = new Map<string, string>(); // normalised value -> placeholder
  readonly #byPlaceholder = new Map<string, string>(); // placeholder -> original value
  readonly #counters = new Map<PiiType, number>();

  constructor(options: PseudonymizerOptions = {}) {
    this.#isReserved = options.isReserved ?? (() => false);
    if (options.labels) this.setLabels(options.labels);
  }

  /**
   * Change the words used in new placeholders (e.g. when the user switches
   * language). Values that already have a placeholder keep it.
   */
  setLabels(labels: Readonly<Partial<Record<PiiType, string>>>): void {
    for (const [type, label] of Object.entries(labels) as [PiiType, string][]) {
      if (!/^[A-Z][A-Z_]*[A-Z]$|^[A-Z]$/.test(label)) throw new Error(`Invalid placeholder label: ${label}`);
      this.#labels[type] = label;
      this.#knownLabels.add(label);
    }
  }

  /** A fresh global pattern matching every placeholder form this instance can restore. */
  placeholderPattern(): RegExp {
    return placeholderPattern(this.#knownLabels);
  }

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
      const placeholder = commit ? this.#placeholderFor(d) : this.#draftPlaceholderFor(d, draft, draftCounters);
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
    return text.replace(this.placeholderPattern(), (match: string, label: string, n: string) => {
      return this.#byPlaceholder.get(`[${label.replace(/\\/g, "")}_${n}]`) ?? match;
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

  #draftPlaceholderFor(d: Detection, draft: Map<string, string>, counters: Map<PiiType, number>): string {
    const { type } = d;
    const key = keyOf(d);
    const existing = this.#byKey.get(key) ?? draft.get(key);
    if (existing !== undefined) return existing;
    const n = this.#nextFree(type, counters.get(type) ?? this.#counters.get(type) ?? 0);
    counters.set(type, n);
    const placeholder = `[${this.#labels[type]}_${n}]`;
    draft.set(key, placeholder);
    return placeholder;
  }

  /** The next number after `last` whose placeholder is not reserved. */
  #nextFree(type: PiiType, last: number): number {
    let n = last + 1;
    while (this.#isReserved(`[${this.#labels[type]}_${n}]`)) n++;
    return n;
  }

  #placeholderFor(d: Detection): string {
    const { type } = d;
    const key = keyOf(d);
    const existing = this.#byKey.get(key);
    if (existing !== undefined) return existing;
    const n = this.#nextFree(type, this.#counters.get(type) ?? 0);
    this.#counters.set(type, n);
    const placeholder = `[${this.#labels[type]}_${n}]`;
    this.#byKey.set(key, placeholder);
    this.#byPlaceholder.set(placeholder, d.text);
    return placeholder;
  }
}

/** Two spellings of the same value should share a placeholder. */
function keyOf(d: Detection): string {
  return `${d.type}:${normalise(d.type, plainValue(d.plain ?? d.text))}`;
}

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
