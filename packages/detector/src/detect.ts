import { makeDetection } from "./context.ts";
import { readings } from "./plain.ts";
import type { Reading } from "./plain.ts";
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
 * Positions and texts are those of the original, also when the value is written
 * with special spaces, dashes or invisible characters (see plain.ts).
 */
export function detect(text: string, options: DetectOptions = {}): Detection[] {
  let found: Detection[] = [];
  for (const reading of readings(text)) found = combine(text, found, detectIn(reading, text, options));
  return found;
}

/** Find personal data in one reading of `text`, at its place in `text` itself. */
function detectIn(reading: Reading, text: string, options: DetectOptions): Detection[] {
  const candidates: Detection[] = [];
  for (const [type, recognize] of Object.entries(RECOGNIZERS) as [PiiType, Recognizer][]) {
    if (options.enabled?.[type] === false) continue;
    for (const found of recognize(reading.text)) {
      const { start, end } = reading.toOriginal(found.start, found.end);
      const detection = makeDetection(type, text, start, end);
      candidates.push(detection.text === found.text ? detection : { ...detection, plain: found.text });
    }
  }
  return resolveOverlaps(candidates);
}

/** A word glued to an e-mail address by an invisible character: the "Bel" of "jan@example.nl\u200bBel". A soft hyphen does belong inside. */
const GLUED_WORD = /^(?:(?!\u00ad)\p{Cf})+\p{L}+$/u;

/**
 * Add what a later reading found to what the earlier ones found. The promise is
 * that nothing found earlier is uncovered: making a text plain can glue two
 * values together, and the glued find must not push out the real ones.
 * Both lists are sorted and free of overlaps, and so is the result.
 */
function combine(text: string, earlier: Detection[], later: Detection[]): Detection[] {
  const replaced = new Set<Detection>();
  const added: Detection[] = [];
  let next = 0;
  for (let d of later) {
    while ((earlier[next]?.end ?? Infinity) <= d.start) next++;
    let met: Detection[] = [];
    for (let i = next; (earlier[i]?.start ?? Infinity) < d.end; i++) met.push(earlier[i] as Detection);
    if (met.length === 0) {
      added.push(d);
      continue;
    }

    const email = met.find((m) => m.type === "EMAIL" && d.type === "EMAIL" && GLUED_WORD.test(text.slice(m.end, d.end)));
    if (email) {
      d = makeDetection(d.type, text, d.start, email.end);
      met = met.filter((m) => m.start < email.end);
    }

    const rest = uncovered(text, d, met);
    const contains = met.every((m) => m.start >= d.start && m.end <= d.end);
    // Parts of one name around a no-break space: the later reading sees the whole name.
    const joins = met.length > 1 && met.every((m) => m.type === d.type);
    if (contains && (rest.length > 0 || joins)) {
      for (const m of met) replaced.add(m);
      added.push(d);
    } else {
      added.push(...rest);
    }
  }
  return [...earlier.filter((d) => !replaced.has(d)), ...added].sort((a, b) => a.start - b.start);
}

/** The parts of `d` that none of `met` covers, from the first letter or digit to the last. */
function uncovered(text: string, d: Detection, met: Detection[]): Detection[] {
  const rest: Detection[] = [];
  let from = d.start;
  for (const { start, end } of [...met, { start: d.end, end: d.end }]) {
    const part = /[\p{L}\p{N}](?:.*[\p{L}\p{N}\p{M}])?/su.exec(text.slice(from, Math.max(from, start)));
    if (part) rest.push(makeDetection(d.type, text, from + part.index, from + part.index + part[0].length));
    from = Math.max(from, end);
  }
  return rest;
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
