import { makeDetection } from "../context.ts";
import type { Detection } from "../types.ts";

/** Endings that make a word a Dutch street name: Kerk-straat, Dorps-weg, Prinsen-gracht. */
const STREET_SUFFIXES = [
  "straatweg", "straat", "laan", "weg", "plein", "gracht", "kade", "singel", "dijk", "steeg", "pad", "hof",
  "park", "dreef", "plantsoen", "markt", "baan", "burgwal", "wal", "haven", "veld", "ring", "boulevard",
  "allee", "dam", "vaart", "erf", "hoven", "poort", "zijde", "kwartier", "pier", "dreef", "kamp", "akker",
];

/** Generic street words that start a multi-word name: "Laan van Meerdervoort". */
const LEADING_STREET_WORDS = [
  "Laan", "Plein", "Kade", "Weg", "Dijk", "Singel", "Gracht", "Pad", "Hof", "Park", "Dreef", "Markt", "Straatweg",
  "Burgwal", "Wal", "Steeg", "Ring", "Baan", "Plantsoen",
];

/** Words ending in a street suffix that are not streets, or are too often not one. */
const NOT_STREETS = new Set([
  "snelweg", "onderweg", "uitweg", "zijweg", "ringweg", "fietspad", "voetpad", "wandelpad", "bospad", "pad",
  "loopbaan", "rijbaan", "spoorbaan", "ijsbaan", "startbaan", "landingsbaan", "renbaan", "baan", "park",
  "hof", "weg", "dam", "erf", "ring", "veld", "markt", "haven", "plein", "kade", "dijk", "straat", "laan",
  "zijstraat", "winkelstraat", "speelveld", "voetbalveld", "sportveld", "werkveld", "vakgebied", "kamp",
  "akker", "poort", "pier", "zijde", "kwartier", "gerechtshof", "binnenhof", "binnenhaven", "jachthaven",
  "luchthaven", "zeehaven", "arbeidsmarkt", "woningmarkt", "huizenmarkt", "jaarmarkt", "boerenmarkt",
  "zwembad", "carrièreweg", "levensweg", "vaarweg", "waterweg", "spoorweg", "parkeerdak", "beginpunt",
  "achterzijde", "voorzijde", "buitenzijde", "binnenzijde", "bovenzijde", "onderzijde", "keerzijde",
]);

/** Small words that can sit inside a street name: "Laan van ...", "Burgemeester de ...". */
const PARTICLES = new Set(["van", "de", "der", "den", "het", "'t", "ter", "ten", "op", "aan", "in", "tot", "bij", "la", "le"]);

/** Capitalised words that start sentences or labels and are never part of a street name. */
const LEADING_STOPWORDS = new Set([
  "De", "Het", "Een", "Ik", "Wij", "We", "Zij", "Ze", "Hij", "Jij", "Je", "U", "Mijn", "Ons", "Onze", "Uw", "Op", "Aan",
  "In", "Naar", "Bij", "Via", "Adres", "Graag", "Bezorgen", "Verhuisd", "Woonachtig", "Woont", "Wonende",
  "Gevestigd", "Nieuw", "Nieuwe", "Postadres", "Bezoekadres", "Factuuradres", "Afleveradres", "Straat", "Te",
  "Vanaf", "Tot", "Sinds", "Ook", "En", "Of", "Maar", "Dus", "Dan", "Nu", "Hier", "Daar", "Waar", "Wie", "Wat",
]);

/** House number with optional range and addition: 12, 12a, 12-B, 12-14, 263 hs, 7 bis. */
const HOUSE_NUMBER = String.raw`\d{1,5}(?:[ \t]?[-/][ \t]?\d{1,4})?(?:[ -]?[A-Za-z](?![\wÀ-ÿ]))?(?:[ \t](?:hs|bis|I{1,3}|IV|huis|boven)(?![A-Za-zÀ-ÿ0-9]))?(?!\d)`;

const WORD = String.raw`[A-Za-zÀ-ÿ'][A-Za-zÀ-ÿ'-]*`;
const SUFFIXED_STREET = new RegExp(
  String.raw`(?<![\wÀ-ÿ'-])(${WORD}?(?:${STREET_SUFFIXES.join("|")}))\s(${HOUSE_NUMBER})`,
  "gi",
);
const LEADING_STREET = new RegExp(
  String.raw`(?<![\wÀ-ÿ'-])(?:${LEADING_STREET_WORDS.join("|")})(?:\s(?:${[...PARTICLES].join("|")}))+(?:\s[A-Z][\wÀ-ÿ'-]*){1,2}\s(${HOUSE_NUMBER})`,
  "g",
);

/**
 * Streets without a suffix (Damrak, Rokin, Lange Voorhout) are recognised from
 * their surroundings: right before a postcode, or after an address label.
 */
const STREET_WORDS = String.raw`\p{Lu}[\p{L}'-]*(?:[ \t](?:\p{Lu}[\p{L}'-]*|${[...PARTICLES].join("|")})){0,3}`;
const BEFORE_POSTCODE = new RegExp(
  String.raw`(?<![\p{L}\d])(${STREET_WORDS})[ \t](${HOUSE_NUMBER})(?=[ \t]*,?[ \t]*\n?[ \t]*[1-9]\d{3} ?[A-Z]{2}(?![\p{L}]))`,
  "gu",
);
const AFTER_LABEL = new RegExp(
  String.raw`(?:[Aa]dres|[Ss]traat|[Bb]ezoekadres|[Pp]ostadres|[Aa]fleveradres|[Ff]actuuradres|[Ww]oonadres)[ \t]*:[ \t]*(${STREET_WORDS}[ \t]${HOUSE_NUMBER})`,
  "gu",
);

/** A number followed by one of these is a quantity, not a house number. */
const UNIT_AFTER =
  /^\s*(?:km|kilometer|m|meter|cm|mm|min|minuten|minuut|uur|sec|seconden|%|procent|euro|eur|keer|x|stuks|kg|kilo|gram|jaar|dagen|weken|maanden|personen|mensen|graden|°|jan(?:uari)?|feb(?:ruari)?|maart|mrt|apr(?:il)?|mei|jun(?:i)?|jul(?:i)?|aug(?:ustus)?|sep(?:t|tember)?|okt(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i;

/** Walk back over capitalised words and particles that belong to the street name. */
function extendBackwards(text: string, start: number): number {
  let begin = start;
  for (let steps = 0; steps < 4; steps++) {
    const before = text.slice(0, begin);
    const m = /(\S+) $/.exec(before);
    if (!m) break;
    const token = m[1] ?? "";
    const isCapitalised = /^[A-ZÀ-Ý][a-zà-ÿ'-]*$/.test(token) && !LEADING_STOPWORDS.has(token);
    if (!isCapitalised && !PARTICLES.has(token)) break;
    begin = m.index;
  }
  // A street name never starts with a particle: "op de Kerkstraat" -> "Kerkstraat".
  while (begin < start) {
    const m = /^(\S+) /.exec(text.slice(begin, start));
    if (!m || !PARTICLES.has(m[1] ?? "")) break;
    begin += m[0].length;
  }
  return begin;
}

export function findAddresses(text: string): Detection[] {
  const out: Detection[] = [];

  for (const m of text.matchAll(SUFFIXED_STREET)) {
    const word = m[1] ?? "";
    const end = m.index + m[0].length;
    if (NOT_STREETS.has(word.toLowerCase())) continue;
    if (UNIT_AFTER.test(text.slice(end))) continue;
    out.push(makeDetection("ADRES", text, extendBackwards(text, m.index), end));
  }

  for (const m of text.matchAll(BEFORE_POSTCODE)) {
    const first = (m[1] ?? "").split(/[ \t]/)[0] ?? "";
    if (LEADING_STOPWORDS.has(first)) continue;
    out.push(makeDetection("ADRES", text, m.index, m.index + m[0].length));
  }

  for (const m of text.matchAll(AFTER_LABEL)) {
    const g = m[1] ?? "";
    const start = m.index + m[0].length - g.length;
    if (UNIT_AFTER.test(text.slice(start + g.length))) continue;
    out.push(makeDetection("ADRES", text, start, start + g.length));
  }

  for (const m of text.matchAll(LEADING_STREET)) {
    const end = m.index + m[0].length;
    if (UNIT_AFTER.test(text.slice(end))) continue;
    out.push(makeDetection("ADRES", text, m.index, end));
  }
  return out;
}
