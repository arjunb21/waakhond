import { findAddresses } from "./recognizers/address.ts";
import { findBirthdates } from "./recognizers/birthdate.ts";
import { findBsn } from "./recognizers/bsn.ts";
import { findEmail } from "./recognizers/email.ts";
import { findIban } from "./recognizers/iban.ts";
import { findPersons } from "./recognizers/person.ts";
import { findPhone } from "./recognizers/phone.ts";
import { findPostcode } from "./recognizers/postcode.ts";
import type { DetectOptions, Detection, PiiType, Recognizer } from "./types.ts";

const RECOGNIZERS: Readonly<Partial<Record<PiiType, Recognizer>>> = {
  EMAIL: findEmail,
  IBAN: findIban,
  BSN: findBsn,
  TELEFOON: findPhone,
  POSTCODE: findPostcode,
  ADRES: findAddresses,
  GEBOORTEDATUM: findBirthdates,
  PERSOON: findPersons,
};

/**
 * When two candidates overlap, the higher priority wins. Checksummed and very
 * specific patterns beat fuzzy ones: an email address that contains a name is
 * an email, and an IBAN's digits are never a BSN.
 */
const PRIORITY: Readonly<Record<PiiType, number>> = {
  EMAIL: 8,
  IBAN: 7,
  BSN: 6,
  TELEFOON: 5,
  GEBOORTEDATUM: 4,
  POSTCODE: 4,
  ADRES: 3,
  PERSOON: 1,
};

/**
 * Find personal data in `text`. Returns non-overlapping detections sorted by position.
 * Every type is on unless `options.enabled[type] === false`.
 */
export function detect(text: string, options: DetectOptions = {}): Detection[] {
  const enabled = options.enabled ?? {};
  const candidates: Detection[] = [];
  for (const [type, recognize] of Object.entries(RECOGNIZERS) as [PiiType, Recognizer][]) {
    if (enabled[type] === false) continue;
    candidates.push(...recognize(text));
  }
  return resolveOverlaps(candidates);
}

function resolveOverlaps(candidates: Detection[]): Detection[] {
  const ranked = [...candidates].sort(
    (a, b) => PRIORITY[b.type] - PRIORITY[a.type] || b.end - b.start - (a.end - a.start) || a.start - b.start,
  );
  const kept: Detection[] = [];
  for (const c of ranked) {
    if (kept.every((k) => c.end <= k.start || c.start >= k.end)) kept.push(c);
  }
  return kept.sort((a, b) => a.start - b.start);
}
