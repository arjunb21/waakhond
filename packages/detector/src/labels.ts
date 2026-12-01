import type { PiiType } from "./types.ts";

/**
 * The word inside a placeholder, per language. The AI sees these words, so they
 * should match the language the user works in: "[PERSON_1]" in English,
 * "[PERSOON_1]" in Dutch. Labels use only A-Z and underscores.
 */
export const PLACEHOLDER_LABELS: Readonly<Record<"nl" | "en", Readonly<Record<PiiType, string>>>> = {
  nl: {
    PERSOON: "PERSOON",
    BSN: "BSN",
    IBAN: "IBAN",
    EMAIL: "EMAIL",
    TELEFOON: "TELEFOON",
    POSTCODE: "POSTCODE",
    ADRES: "ADRES",
    GEBOORTEDATUM: "GEBOORTEDATUM",
  },
  en: {
    PERSOON: "PERSON",
    BSN: "BSN",
    IBAN: "IBAN",
    EMAIL: "EMAIL",
    TELEFOON: "PHONE",
    POSTCODE: "POSTCODE",
    ADRES: "ADDRESS",
    GEBOORTEDATUM: "DATE_OF_BIRTH",
  },
};

/**
 * A global pattern for placeholders with any of these labels: "[LABEL_N]", the
 * markdown-escaped "\[LABEL\_N\]", and a bare "LABEL_N".
 */
export function placeholderPattern(labels: Iterable<string>): RegExp {
  const alternatives = [...new Set(labels)]
    .sort((a, b) => b.length - a.length)
    .map((l) => l.replace(/_/g, String.raw`\\?_`));
  return new RegExp(String.raw`(?:\\?\[)?\b(${alternatives.join("|")})\\?_(\d{1,4})\b(?:\\?\])?`, "g");
}
