/** Every kind of personal data the detector knows. The names double as placeholder labels. */
export const PII_TYPES = [
  "PERSOON",
  "BSN",
  "IBAN",
  "EMAIL",
  "TELEFOON",
  "POSTCODE",
  "ADRES",
  "GEBOORTEDATUM",
] as const;

export type PiiType = (typeof PII_TYPES)[number];

/** One piece of personal data found in a text. `end` is exclusive, like `String.prototype.slice`. */
export interface Detection {
  type: PiiType;
  start: number;
  end: number;
  text: string;
  /** The value in ordinary characters, when it was only found that way. For comparing spellings, not for display. */
  plain?: string;
}

/** Which types to look for. Types that are left out default to on. */
export type EnabledTypes = Partial<Record<PiiType, boolean>>;

export interface DetectOptions {
  enabled?: EnabledTypes;
}

/** A recognizer finds candidates of one type. Overlaps between types are resolved later. */
export type Recognizer = (text: string) => Detection[];
