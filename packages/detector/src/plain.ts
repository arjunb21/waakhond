/**
 * Plain readings of a text.
 *
 * Text copied from Word, Outlook, PDFs and web pages holds characters that only
 * look ordinary: a no-break space inside an IBAN, an en dash in a phone number,
 * full-width digits, a soft hyphen inside an e-mail address. The recognizers
 * expect ordinary characters. So the detector also reads the text with those
 * characters made plain, and translates what it finds back to the original.
 */

/** One reading of a text, with the way back to the original. */
export interface Reading {
  text: string;
  /** The place in the original of the part of this reading from `start` to `end`. */
  toOriginal(start: number, end: number): { start: number; end: number };
}

interface ReadingOptions {
  /** Make typographic dashes "-". Off: leave them, so a dash can still separate two numbers. */
  dashes: boolean;
  /** What an invisible character becomes: nothing (it sits inside a word) or a space (it sits between two). */
  invisible: "" | " ";
}

const ONLY_ASCII = /^[\0-\x7f]*$/;
/** A character with the accents that belong to it. */
const CHARACTERS = /\P{M}\p{M}*|\p{M}+/gu;
const SPACE = /^\p{Zs}/u;
const DASH = /^[\p{Pd}−]/u;
const INVISIBLE = /^\p{Cf}/u;
const SINGLE_QUOTE = /^[‘’ʼ]/;
/** Letters and digits, and the full-width forms of ordinary signs. Not "²" or "№", which are not part of a number. */
const COMPATIBLE = /^[\p{L}\p{Nd}！-～]/u;
/** Longer than any real character with its accents. Normalising a pile of thousands would take seconds. */
const LONGEST_CHARACTER = 16;

/** "Jansen’s" and "’t Hof" have an apostrophe. In "‘Kerkstraat 12’" the first one is a quotation mark, not part of the address. */
function isApostrophe(original: string, index: number): boolean {
  return /[\p{L}\p{M}\p{Nd}]/u.test(original[index - 1] ?? "") || /^[ts](?!\p{L})/u.test(original.slice(index + 1, index + 3));
}

function plainCharacter(character: string, original: string, index: number, options: ReadingOptions): string {
  if (character.length > LONGEST_CHARACTER || ONLY_ASCII.test(character)) return character;
  if (SPACE.test(character)) return " ";
  if (INVISIBLE.test(character)) return options.invisible;
  if (DASH.test(character)) return options.dashes ? "-" : character;
  if (SINGLE_QUOTE.test(character)) return isApostrophe(original, index) ? "'" : character;
  return COMPATIBLE.test(character) ? character.normalize("NFKC") : character;
}

function read(original: string, options: ReadingOptions): Reading {
  let text = "";
  // For every position in `text`: where its character starts and ends in the original.
  const starts: number[] = [];
  const ends: number[] = [];
  for (const { 0: character, index } of original.matchAll(CHARACTERS)) {
    const plain = plainCharacter(character, original, index, options);
    for (let i = 0; i < plain.length; i++) {
      // A character that stays as long as it was keeps its exact positions.
      const same = plain.length === character.length;
      starts.push(same ? index + i : index);
      ends.push(same ? index + i + 1 : index + character.length);
    }
    text += plain;
  }
  return {
    text,
    toOriginal: (start, end) => ({ start: starts[start] ?? original.length, end: ends[end - 1] ?? original.length }),
  };
}

/**
 * The text itself, followed by its plain readings. Ordinary text has only the
 * first. A dash or an invisible character can belong to a value or separate two,
 * and only the recognizers can tell, so each possibility is a reading of its own.
 */
export function readings(original: string): Reading[] {
  const all: Reading[] = [{ text: original, toOriginal: (start, end) => ({ start, end }) }];
  if (ONLY_ASCII.test(original)) return all;
  for (const dashes of [false, true]) {
    for (const invisible of ["", " "] as const) {
      const reading = read(original, { dashes, invisible });
      if (!all.some((r) => r.text === reading.text)) all.push(reading);
    }
  }
  return all;
}

/** A single value in ordinary characters, for comparing two spellings of it. */
export function plainValue(value: string): string {
  return ONLY_ASCII.test(value) ? value : read(value, { dashes: true, invisible: "" }).text;
}
