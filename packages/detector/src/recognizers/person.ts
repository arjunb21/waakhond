import { makeDetection } from "../context.ts";
import {
  AMBIGUOUS_FIRST_NAMES,
  AMBIGUOUS_SURNAMES,
  CLOSING_WORDS,
  COMPANY_ENDING,
  COMPANY_SUFFIXES,
  COMPANY_WORDS,
  DEN_PLACES,
  FIRST_NAMES,
  GREETING_WORDS,
  GROUP_WORDS,
  HONORIFICS,
  IMPERATIVE_VERBS,
  NAME_FIELD_LABELS,
  NOT_NAMES,
  PARTICLES,
  RELATIONS,
  ROLE_WORDS,
  SURNAMES,
} from "../data/names.ts";
import type { Detection } from "../types.ts";

/*
 * Person names are the hardest type: there is no checksum, and many Dutch
 * surnames are ordinary words. The recognizer combines several weak signals:
 *
 *   1. a title or relation word before the name   ("mevrouw Visser", "mijn zus Lotte")
 *   2. a greeting or closing around the name      ("Beste Sanne,", "Groet,\nDaan")
 *   3. initials                                    ("J.P. de Vries")
 *   4. a known first name, plus what follows it    ("Pieter de Vries", "Sanne Wolterink")
 *   5. a known surname on its own                  ("Jansen belt terug")
 *   6. name memory: once "Pieter Bakker" is found, a later "Bakker" is flagged too
 *
 * Every candidate then passes the same filters: not a company name, not a street.
 */

// ---------- building blocks ----------

// A capitalised word that is not the start of a camel-case brand ("ArenA").
const CAP = String.raw`\p{Lu}[\p{Ll}\p{M}'’]+(?![\p{L}\p{M}])`;
const CAP_WORD = String.raw`${CAP}(?:-${CAP})*`;
const LOWER_WORD = String.raw`\p{Ll}[\p{Ll}\p{M}'’]+`;

const particleForms = PARTICLES.flatMap((p) => [p, p.charAt(0).toUpperCase() + p.slice(1)]);
const PART = `(?:${[...new Set(particleForms)].join("|")})`;

/**
 * Keyword lists match with either case on the first letter ("Beste", "beste").
 * We cannot use the regex `i` flag: with `u` it makes \p{Lu} match lower case
 * too, and capital letters are one of our main name signals.
 */
const firstLetterEitherCase = (alternatives: readonly string[]) =>
  alternatives
    .map((w) => {
      const c = w.charAt(0);
      const upper = c.toUpperCase();
      return upper === c ? w : `[${c}${upper}]${w.slice(1)}`;
    })
    .join("|");

/** A surname: optional particles, a capitalised word, optional double-barrel part. */
/** Names never cross a line break, so the gaps inside them are spaces or tabs only. */
const GAP = String.raw`[ \t]`;
const SURNAME = String.raw`(?:${PART}${GAP}){0,3}${CAP}(?:-(?:${PART}${GAP}){0,2}${CAP})*`;
const INITIALS = String.raw`(?:\p{Lu}\.${GAP}?){1,4}`;
/** A name phrase: initials + surname, or one or more given names and an optional surname. */
const PERSON_PHRASE = String.raw`(?:${INITIALS}${SURNAME}|${CAP_WORD}(?:${GAP}${SURNAME}){0,3})`;
/** After an honorific a bare particle surname is a name too: "mevrouw van Dijk". */
const NAME_PHRASE = String.raw`(?:${PERSON_PHRASE}|${SURNAME})`;

const NOT_LETTER_BEFORE = String.raw`(?<![\p{L}\p{M}\d.@])`;

const TITLE_RE = new RegExp(
  `${NOT_LETTER_BEFORE}(?:${firstLetterEitherCase(HONORIFICS)})${GAP}(${NAME_PHRASE})`,
  "gu",
);
/** "mijn zus Lotte", and "moeder van Ilyas" (the name is the child's). */
const RELATION_RE = new RegExp(
  `${NOT_LETTER_BEFORE}(?:${firstLetterEitherCase(RELATIONS)})${GAP}(?:van${GAP})?(${PERSON_PHRASE})`,
  "gu",
);
/** "Intakegesprek met Sanne de Vries", "Exitgesprek Bohdan Melnyk". */
const MEETING_RE = new RegExp(
  `(?<![\\p{L}])\\p{L}*gesprek(?:ken)?(?:${GAP}(?:met|van|voor))?${GAP}(${PERSON_PHRASE})`,
  "gu",
);
/** Email header display names: "Van: Mei Ling Tan <mei@example.nl>". */
const DISPLAY_NAME_RE = new RegExp(`(${PERSON_PHRASE})${GAP}*<[^<>\\s@]+@[^<>\\s]+>`, "gu");
const GREETING_RE = new RegExp(
  `${NOT_LETTER_BEFORE}(?:${firstLetterEitherCase(GREETING_WORDS)})[ ,]+(${NAME_PHRASE}|${LOWER_WORD})`,
  "gu",
);
const CLOSING_RE = new RegExp(
  `${NOT_LETTER_BEFORE}(?:${firstLetterEitherCase(CLOSING_WORDS)})[ \\t]*[,.!]?[ \\t]*\\n[ \\t]*(${NAME_PHRASE})`,
  "gu",
);
const FIELD_RE = new RegExp(
  `(?<![\\p{L}\\p{M}])(?:${firstLetterEitherCase(NAME_FIELD_LABELS)})${GAP}*:${GAP}*(${NAME_PHRASE})`,
  "gu",
);
const INITIALS_RE = new RegExp(`${NOT_LETTER_BEFORE}(${INITIALS}${SURNAME})`, "gu");
const MENTION_RE = /(?<![\p{L}\d])@(\p{L}[\p{L}\p{M}'’]*)/gu;
// Zero-width lookahead so every capitalised word gets its own try: in
// "Mail Sanne" the phrase starting at "Mail" must not swallow "Sanne".
const CAP_PHRASE_RE = new RegExp(`${NOT_LETTER_BEFORE}(?=(${CAP_WORD}(?:${GAP}${SURNAME}){0,3}))`, "gu");
const SURNAME_RE = new RegExp(`${NOT_LETTER_BEFORE}(?=(${SURNAME})(?![\\p{L}\\p{M}]))`, "gu");

/** A word with something in front of a street suffix: "Kerkdijk" is a street, "Dijk" (as in van Dijk) is not. */
const STREET_ENDING =
  /^\p{L}{2,}(straat|laan|weg|plein|gracht|kade|singel|dijk|steeg|pad|park|dreef|plantsoen|markt|burgwal|haven|boulevard|allee)$/iu;

const PARTICLE_SET = new Set(particleForms);
const ARTICLES = new Set(["de", "het", "een", "die", "deze", "onze", "mijn", "jouw", "zijn", "haar", "hun", "uw", "naar"]);

// ---------- helpers ----------

interface Span {
  start: number;
  end: number;
}

const isFirstName = (w: string) => FIRST_NAMES.has(w) || AMBIGUOUS_FIRST_NAMES.has(w);

/** True when position `i` starts a sentence, a line, or a list item. */
function atSentenceStart(text: string, i: number): boolean {
  let j = i - 1;
  while (j >= 0 && (text[j] === " " || text[j] === "\t" || text[j] === '"' || text[j] === "'" || text[j] === "(")) j--;
  if (j < 0) return true;
  return /[.!?:\n•*-]/.test(text[j] ?? "");
}

/** The word right before position `i`, if any. */
function previousWord(text: string, i: number): string | undefined {
  return /([\p{L}\p{M}.'’&]+)[ \t]+$/u.exec(text.slice(Math.max(0, i - 40), i))?.[1];
}

function nextWord(text: string, i: number): string | undefined {
  return /^[ \t]+([\p{L}\p{M}.&]+)/u.exec(text.slice(i, i + 40))?.[1];
}

/**
 * Shorten a raw name phrase so it only holds name words: cut at the first word
 * that is a known non-name ("Sanne Maandag" -> "Sanne"), and drop trailing particles.
 * Returns undefined when nothing name-like is left.
 */
function trimPhrase(text: string, start: number, end: number): Span | undefined {
  const phrase = text.slice(start, end);
  const tokens = [...phrase.matchAll(/\S+/g)];
  let keep = 0;
  // A company-shaped word anywhere makes the whole phrase an organisation.
  if (tokens.some((t) => isCompanyWord(t[0]))) return undefined;
  for (const [i, t] of tokens.entries()) {
    const word = t[0];
    if (!PARTICLE_SET.has(word) && (NOT_NAMES.has(word) || ROLE_WORDS.has(word))) break;
    if (STREET_ENDING.test(word)) {
      if (i === 0) return undefined;
      break;
    }
    keep = i + 1;
  }
  while (keep > 0 && PARTICLE_SET.has(tokens[keep - 1]?.[0] ?? "")) keep--;
  if (keep === 0) return undefined;
  const last = tokens[keep - 1];
  if (last === undefined) return undefined;
  return { start, end: start + last.index + last[0].length };
}

const isCompanyWord = (w: string) => COMPANY_WORDS.has(w) || COMPANY_SUFFIXES.has(w) || COMPANY_ENDING.test(w);

/** "Den Bosch", "Den Haag": a place, not the surname Bosch. */
function isDenPlace(text: string, span: Span): boolean {
  return /Den[ \t]$/.test(text.slice(Math.max(0, span.start - 4), span.start)) && DEN_PLACES.has(text.slice(span.start, span.end));
}

/** Company names: "Bakkerij Jansen", "Jansen Bouw B.V.". */
function isCompany(text: string, span: Span): boolean {
  let at = span.start;
  let before = previousWord(text, at);
  while (before !== undefined && PARTICLE_SET.has(before)) {
    at = text.lastIndexOf(before, at - 1);
    before = previousWord(text, at);
  }
  const after = nextWord(text, span.end);
  return (
    (before !== undefined && isCompanyWord(before)) ||
    (after !== undefined && COMPANY_SUFFIXES.has(after)) ||
    isDenPlace(text, span)
  );
}

/** The last capitalised word of a name, without particles: "van den Berg" -> "Berg". */
function coreOf(name: string): string {
  const words = name.split(/\s+/).filter((w) => !PARTICLE_SET.has(w));
  return words[words.length - 1] ?? name;
}

// ---------- the recognizer ----------

export function findPersons(text: string): Detection[] {
  const spans: Span[] = [];
  const add = (start: number, end: number) => {
    const span = trimPhrase(text, start, end);
    if (span && !isCompany(text, span)) spans.push(span);
  };
  const groupStart = (m: RegExpMatchArray, group: string) => (m.index ?? 0) + m[0].lastIndexOf(group);

  // 1. Titles and relations: "mevrouw Visser", "mijn zus Lotte".
  for (const m of text.matchAll(TITLE_RE)) {
    const g = m[1] ?? "";
    const s = groupStart(m, g);
    add(s, s + g.length);
  }

  // 1b. Relations and roles, meeting headings and email display names.
  for (const re of [RELATION_RE, MEETING_RE, DISPLAY_NAME_RE]) {
    for (const m of text.matchAll(re)) {
      const g = m[1] ?? "";
      const s = re === DISPLAY_NAME_RE ? (m.index ?? 0) : groupStart(m, g);
      add(s, s + g.length);
    }
  }

  // 2a. Greetings: "Beste Sanne," and lowercase chat style "hoi sanne".
  for (const m of text.matchAll(GREETING_RE)) {
    const g = m[1] ?? "";
    const s = groupStart(m, g);
    if (/^\p{Ll}/u.test(g)) {
      const cap = g.charAt(0).toUpperCase() + g.slice(1);
      // "hey quirine," : a lowercase word between a greeting and a comma addresses someone.
      // Only for chat-style greetings written in lower case ("hey quirine,", not "Beste klant,").
      const greetingIsLower = /^\p{Ll}/u.test(m[0]);
      const addressed = greetingIsLower && text[s + g.length] === "," && !GROUP_WORDS.has(g);
      if (isFirstName(cap) || addressed) spans.push({ start: s, end: s + g.length });
    } else {
      add(s, s + g.length);
    }
  }

  // 2b. Closings: "Met vriendelijke groet,\nSanne Jansen".
  for (const m of text.matchAll(CLOSING_RE)) {
    const g = m[1] ?? "";
    const s = groupStart(m, g);
    add(s, s + g.length);
  }

  // 2c. Mentions: "@sanne". In chat an @-handle is a person unless it names a group.
  for (const m of text.matchAll(MENTION_RE)) {
    const g = m[1] ?? "";
    // Known names always count. Other handles count when capitalised like a name
    // ("@Rutger"); lowercase handles are usually teams ("@marketing", "@hr").
    const cap = g.charAt(0).toUpperCase() + g.slice(1);
    const known = isFirstName(cap) || SURNAMES.has(cap);
    const nameLike = /^\p{Lu}\p{Ll}+$/u.test(g) && !NOT_NAMES.has(g) && !isCompanyWord(g) && !GROUP_WORDS.has(g.toLowerCase());
    if (known || nameLike) spans.push({ start: m.index + 1, end: m.index + 1 + g.length });
  }

  // 2d. Form fields: "Naam: Anissa Kloosterboer", "Aanvrager: ...". Fields like "Aan:" can
  // also hold a company, so the value must look like a person: a listed name, initials,
  // or at least two name words.
  for (const m of text.matchAll(FIELD_RE)) {
    const g = m[1] ?? "";
    const s = groupStart(m, g);
    const span = trimPhrase(text, s, s + g.length);
    if (!span || isCompany(text, span)) continue;
    const value = text.slice(span.start, span.end);
    const tokens = value.split(/[ \t]+/).filter((w) => !PARTICLE_SET.has(w));
    const hasKnown = tokens.some((w) => isFirstName(w) || SURNAMES.has(w));
    if (hasKnown || /^\p{Lu}\./u.test(value) || tokens.length >= 2) spans.push(span);
  }

  // 3. Initials: "J.P. de Vries", "A. Bakker".
  for (const m of text.matchAll(INITIALS_RE)) {
    const g = m[1] ?? "";
    add(m.index, m.index + g.length);
  }

  // 4. Known first names, with whatever surname follows.
  for (const m of text.matchAll(CAP_PHRASE_RE)) {
    const phrase = m[1] ?? "";
    const first = phrase.split(/\s/)[0] ?? "";
    if (!isFirstName(first)) continue;
    const startsSentence = atSentenceStart(text, m.index);
    const hasMore = phrase.length > first.length;
    // "Roos" (rose) and "Wil" (want) at the start of a sentence are words, not names.
    if (AMBIGUOUS_FIRST_NAMES.has(first) && startsSentence && !hasMore) continue;
    add(m.index, m.index + phrase.length);
  }

  // 5. Known surnames on their own.
  for (const m of text.matchAll(SURNAME_RE)) {
    const phrase = m[1] ?? "";
    const core = coreOf(phrase);
    const lowerFirst = phrase.charAt(0).toLowerCase() + phrase.slice(1);
    const known = SURNAMES.has(phrase) || SURNAMES.has(lowerFirst) || SURNAMES.has(core);
    if (!known) continue;
    const hasParticle = phrase !== core;
    // Listed *with* its particle, like "de Boer": the capital B already marks a name.
    const fullListed = hasParticle && (SURNAMES.has(phrase) || SURNAMES.has(lowerFirst));
    if (hasParticle && !fullListed) continue;
    if (AMBIGUOUS_SURNAMES.has(core) && !fullListed) {
      // "Bakker" alone needs a clue: mid-sentence capital, not after an article.
      if (atSentenceStart(text, m.index)) continue;
      const prev = previousWord(text, m.index);
      if (prev !== undefined && ARTICLES.has(prev.toLowerCase())) continue;
    }
    add(m.index, m.index + phrase.length);
  }

  const merged = mergeSpans(spans);

  // 6. Name memory: words of names already found are names elsewhere in the text too.
  const remembered = new Set<string>();
  const rememberedPhrases = merged.map((s) => text.slice(s.start, s.end).toLowerCase());
  for (const s of merged) {
    for (const w of text.slice(s.start, s.end).split(/[\s.]+/)) {
      if (w.length > 1 && /^\p{Lu}/u.test(w) && !PARTICLE_SET.has(w) && !NOT_NAMES.has(w)) remembered.add(w);
    }
  }
  if (remembered.size > 0) {
    const wordRe = /[\p{Lu}][\p{L}\p{M}'’-]*/gu;
    for (const m of text.matchAll(wordRe)) {
      if (!remembered.has(m[0])) continue;
      const before = m.index > 0 ? (text[m.index - 1] ?? "") : "";
      const after = text[m.index + m[0].length] ?? "";
      if (/[\p{L}\p{M}]/u.test(before) || /[\p{L}\p{M}]/u.test(after)) continue;
      const end = m.index + m[0].length;
      // Take particles along only if the earlier mention had them too ("de Boer" ... "De Boer").
      const withParticles = extendOverParticles(text, m.index);
      const phrase = text.slice(withParticles, end).toLowerCase();
      const start = rememberedPhrases.some((p) => p.includes(phrase)) ? withParticles : m.index;
      const span = { start, end };
      if (!isCompany(text, span)) spans.push(span);
    }
  }

  return mergeSpans(mergeSpans(spans).map((s) => extendOverGivenNames(text, s))).map((s) =>
    makeDetection("PERSOON", text, s.start, s.end),
  );
}

/** "... De Boer": include particles written right before a remembered surname. */
function extendOverParticles(text: string, start: number): number {
  let begin = start;
  for (;;) {
    const m = /([\p{L}']+)[ \t]$/u.exec(text.slice(Math.max(0, begin - 12), begin));
    if (!m?.[1] || !PARTICLE_SET.has(m[1])) return begin;
    begin -= m[0].length;
  }
}

/**
 * "Douwe Jansen": a capitalised word written right before a found name, on the
 * same line, is almost always an unlisted given name. Up to two such words are
 * added, unless they are known non-names ("Volgens Jansen") or company words.
 */
function extendOverGivenNames(text: string, span: Span): Span {
  // Initials already start a complete name.
  if (/^\p{Lu}\./u.test(text.slice(span.start, span.end))) return span;
  let start = span.start;
  for (let i = 0; i < 2; i++) {
    const m = new RegExp(`(?<![\\p{L}\\p{M}.'’-])(${CAP})[ \\t]$`, "u").exec(text.slice(Math.max(0, start - 30), start));
    const word = m?.[1];
    if (!m || word === undefined) break;
    if (
      NOT_NAMES.has(word) ||
      IMPERATIVE_VERBS.has(word) ||
      ROLE_WORDS.has(word) ||
      isCompanyWord(word) ||
      STREET_ENDING.test(word) ||
      PARTICLE_SET.has(word) ||
      /(gesprek|gever|nemer|ing|heid|schap|teur)$/u.test(word)
    )
      break;
    start -= m[0].length;
  }
  return { start, end: span.end };
}

/** Union overlapping spans, so "Pieter de Vries" and "de Vries" become one name. */
function mergeSpans(spans: Span[]): Span[] {
  const sorted = [...spans].sort((a, b) => a.start - b.start || b.end - a.end);
  const out: Span[] = [];
  for (const s of sorted) {
    const last = out[out.length - 1];
    if (last && s.start < last.end) last.end = Math.max(last.end, s.end);
    else out.push({ ...s });
  }
  return out;
}
