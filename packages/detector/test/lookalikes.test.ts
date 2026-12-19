import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { detect, Pseudonymizer } from "../src/index.ts";
import type { Detection } from "../src/index.ts";
import { all, found } from "./helpers.ts";

/**
 * Text copied from Word, Outlook, PDFs and web pages holds characters that look
 * ordinary but are not. Personal data written with them must still be found.
 */
const NBSP = " ";
const NARROW_NBSP = " ";
const ZERO_WIDTH_SPACE = "​";
const SOFT_HYPHEN = "­";
const EN_DASH = "–";
const NB_HYPHEN = "‑";
const EM_DASH = "\u2014";
const WORD_JOINER = "\u2060";
const BYTE_ORDER_MARK = "\ufeff";

/** The text as the AI would get it. */
const swapped = (text: string) => new Pseudonymizer().pseudonymize(text).text;

describe("special spaces inside personal data", () => {
  it.each([
    ["no-break space", NBSP],
    ["narrow no-break space", NARROW_NBSP],
    ["thin space", " "],
    ["figure space", " "],
  ])("finds every grouped number written with a %s", (_name, space) => {
    const s = (value: string) => value.replaceAll(" ", space);
    expect(found(`Mijn BSN is ${s("111 222 333")}.`, "BSN")).toEqual([s("111 222 333")]);
    expect(found(`IBAN ${s("NL91 ABNA 0417 1643 00")} graag.`, "IBAN")).toEqual([s("NL91 ABNA 0417 1643 00")]);
    expect(found(`Bel me op ${s("06 12345678")}.`, "TELEFOON")).toEqual([s("06 12345678")]);
    expect(found(`Ik woon op ${s("Dorpsstraat 12, 1234 AB")} Utrecht.`, "POSTCODE")).toEqual([s("1234 AB")]);
  });

  it("finds names, addresses and dates of birth written with no-break spaces", () => {
    const text = "Mevrouw Sanne van Dijk, geboren op 12 maart 1987, woont op Lange Voorhout 12, 2514 EA Den Haag.";
    expect(all(text.replaceAll(" ", NBSP))).toEqual(all(text).map((d) => d.replaceAll(" ", NBSP)));
  });
});

describe("special dashes, digits and apostrophes", () => {
  it.each([
    ["en dash", EN_DASH],
    ["non-breaking hyphen", NB_HYPHEN],
    ["minus sign", "−"],
  ])("finds a phone number and a date of birth written with a %s", (_name, dash) => {
    expect(found(`Bel 06${dash}12345678 graag`, "TELEFOON")).toEqual([`06${dash}12345678`]);
    expect(found(`Geboren: 12${dash}03${dash}1987`, "GEBOORTEDATUM")).toEqual([`12${dash}03${dash}1987`]);
  });

  it("finds a BSN in full-width digits", () => {
    expect(found("Mijn BSN is １１１２２２３３３.", "BSN")).toEqual(["１１１２２２３３３"]);
  });

  it("finds a BSN in digits that each take two positions, up to the very end", () => {
    const styled = "111222333".replace(/\d/g, (d) => String.fromCodePoint(0x1d7ce + Number(d)));
    expect(found(`Mijn BSN is ${styled} graag`, "BSN")).toEqual([styled]);
  });

  it("finds an e-mail address and a date of birth with full-width signs", () => {
    expect(found("Mail sanne＠example．nl graag", "EMAIL")).toEqual(["sanne＠example．nl"]);
    expect(found("Geboren: 12／03／1987", "GEBOORTEDATUM")).toEqual(["12／03／1987"]);
  });

  it("finds an address with the curly apostrophe Word puts in", () => {
    expect(found("Ik woon op Laan van ’t Hof 12 in Delft.", "ADRES")).toEqual(["Laan van ’t Hof 12"]);
  });

  it("finds the whole name when its accent is a separate character", () => {
    const decomposed = "André Jansen".normalize("NFD");
    expect(found(`Bel mevrouw ${decomposed} terug.`, "PERSOON")).toEqual([decomposed]);
    const listed = "Zoë".normalize("NFD");
    expect(found(`Morgen belt ${listed} terug.`, "PERSOON")).toEqual([listed]);
  });

  it("does not take a quotation mark for the first letter of an address", () => {
    expect(swapped("Ik woon op ‘Kerkstraat 12’, dus Kerkstraat 12.")).toBe("Ik woon op ‘[ADRES_1]’, dus [ADRES_1].");
    expect(found("Ik woon op ‘Laan van ’t Hof 12’ in Delft.", "ADRES")).toEqual(["Laan van ’t Hof 12"]);
    // Word turns the apostrophe of 't the wrong way round.
    expect(found("Ik woon op Laan van ‘t Hof 12 in Delft.", "ADRES")).toEqual(["Laan van ‘t Hof 12"]);
  });
});

describe("invisible characters", () => {
  it("finds an e-mail address or BSN with an invisible character inside it", () => {
    expect(found(`Mail naar sanne${ZERO_WIDTH_SPACE}@example.nl graag`, "EMAIL")).toEqual([`sanne${ZERO_WIDTH_SPACE}@example.nl`]);
    expect(found(`Mail naar san${SOFT_HYPHEN}ne@example.nl graag`, "EMAIL")).toEqual([`san${SOFT_HYPHEN}ne@example.nl`]);
    expect(found(`BSN 111${ZERO_WIDTH_SPACE}222333`, "BSN")).toEqual([`111${ZERO_WIDTH_SPACE}222333`]);
  });

  it("still sees an invisible character as the edge of a number", () => {
    expect(found(`BSN${ZERO_WIDTH_SPACE}111222333${ZERO_WIDTH_SPACE}graag`, "BSN")).toEqual(["111222333"]);
    expect(found(`BSN${ZERO_WIDTH_SPACE}111${NBSP}222${NBSP}333`, "BSN")).toEqual([`111${NBSP}222${NBSP}333`]);
  });

  it("knows more invisible characters than the two common ones", () => {
    expect(found(`BSN 111${WORD_JOINER}222333`, "BSN")).toEqual([`111${WORD_JOINER}222333`]);
    expect(found(`Bel 06${BYTE_ORDER_MARK}12345678`, "TELEFOON")).toEqual([`06${BYTE_ORDER_MARK}12345678`]);
  });

  it.each([
    ["zero-width space", ZERO_WIDTH_SPACE],
    ["word joiner", WORD_JOINER],
  ])("does not let an e-mail address run on into the next word over a %s", (_name, mark) => {
    expect(swapped(`sanne@example.nl en sanne@example.nl${mark}Bel mij`)).toBe(`[EMAIL_1] en [EMAIL_1]${mark}Bel mij`);
    // The address itself may still hold invisible characters, before and after the dot.
    expect(found(`Mail san${SOFT_HYPHEN}ne@example.nl${mark}Bel mij`, "EMAIL")).toEqual([`san${SOFT_HYPHEN}ne@example.nl`]);
    expect(found(`Mail sanne@post.ex${mark}ample.nl graag`, "EMAIL")).toEqual([`sanne@post.ex${mark}ample.nl`]);
  });

  it("reads on over a soft hyphen, which always sits inside a word", () => {
    expect(found(`Mail sanne@example.co${SOFT_HYPHEN}m graag`, "EMAIL")).toEqual([`sanne@example.co${SOFT_HYPHEN}m`]);
  });

  it("stays fast when one letter carries a huge pile of accents", () => {
    const pile = `e${"\u0301\u0323".repeat(25_000)}`;
    const start = performance.now();
    expect(found(`${pile} BSN 111${NBSP}222${NBSP}333`, "BSN")).toEqual([`111${NBSP}222${NBSP}333`]);
    // A few milliseconds in practice. Normalising the pile as one character took seconds.
    expect(performance.now() - start).toBeLessThan(1000);
  });
});

describe("nothing that was found before gets lost", () => {
  it("finds both numbers when an en dash joins them", () => {
    expect(found(`Bel 0612345678${EN_DASH}0687654321`, "TELEFOON")).toEqual(["0612345678", "0687654321"]);
    const spaced = `Bel 06${NBSP}12345678${EN_DASH}06${NBSP}87654321`;
    expect(found(spaced, "TELEFOON")).toEqual([`06${NBSP}12345678`, `06${NBSP}87654321`]);
  });

  it("finds a number with a footnote mark behind it", () => {
    expect(found("Mijn BSN is 111222333²", "BSN")).toEqual(["111222333"]);
    expect(found(`Mijn BSN is 111${NBSP}222${NBSP}333²`, "BSN")).toEqual([`111${NBSP}222${NBSP}333`]);
    // The accent or variation mark behind the last digit is not part of the number.
    expect(found(`Mijn BSN is 111${NBSP}222${NBSP}333\ufe0f`, "BSN")).toEqual([`111${NBSP}222${NBSP}333`]);
  });

  it("finds a phone number that only the special space keeps apart from the next number", () => {
    expect(found(`Bel 0612345678${NBSP}2 keer`, "TELEFOON")).toEqual(["0612345678"]);
  });

  it.each([
    [`NL91 ABNA 0417 1643 00${EN_DASH}jan@example.nl graag`, `[IBAN_1]${EN_DASH}[EMAIL_1] graag`],
    [`111 222 333${EN_DASH}jan@example.nl graag`, `[BSN_1]${EN_DASH}[EMAIL_1] graag`],
    [`Sanne de Vries${EN_DASH}jan@example.nl graag`, `[PERSOON_1]${EN_DASH}[EMAIL_1] graag`],
    [`piet.jansen@example.nl${EN_DASH}jan@example.nl graag`, `[EMAIL_1]${EN_DASH}[EMAIL_2] graag`],
    [`piet.jansen@example.nl${ZERO_WIDTH_SPACE}jan@example.nl graag`, `[EMAIL_1]${ZERO_WIDTH_SPACE}[EMAIL_2] graag`],
    [`Kerkstraat 12${EN_DASH}jan@example.nl graag`, `[ADRES_1]${EN_DASH}[EMAIL_1] graag`],
    [`Geboortedatum 12-03-1987${NBSP}3511 AB Utrecht`, `Geboortedatum [GEBOORTEDATUM_1]${NBSP}[POSTCODE_1] Utrecht`],
    [`Contact: J.P. Bakker${EN_DASH}Kerkstraat 12, 1234 AB`, `Contact: [PERSOON_1]${EN_DASH}[ADRES_1], [POSTCODE_1]`],
    [`0612345678${EN_DASH}jan@example.nl graag`, `[TELEFOON_1]${EN_DASH}[EMAIL_1] graag`],
  ])("keeps two joined values apart: %s", (text, expected) => {
    expect(swapped(text)).toBe(expected);
  });

  it("masks what is left when a new find crosses an earlier one", () => {
    // "B. Code" looks like initials and a surname; the house number "14 B" is only seen in plain digits.
    expect(swapped("De sleutel ligt op Zeeweg １４ B. Code volgt.")).toBe("De sleutel ligt op [ADRES_1] [PERSOON_1] volgt.");
  });

  /** One value of every type, with the words it needs in front of it. */
  const VALUES: [before: string, value: string][] = [
    ["", "111 222 333"],
    ["", "NL91 ABNA 0417 1643 00"],
    ["", "06 12345678"],
    ["", "piet.jansen@example.nl"],
    ["", "1234 AB"],
    ["", "Kerkstraat 12"],
    ["geboren ", "12-03-1987"],
    ["", "Sanne de Vries"],
  ];

  // v1.0.0 found both values in every one of these, because it saw the joining character as an edge.
  it.each([
    ["en dash", EN_DASH],
    ["em dash", EM_DASH],
    ["zero-width space", ZERO_WIDTH_SPACE],
    ["no-break space", NBSP],
  ])("leaves nothing of either value for every pair of types, joined by: %s", (_name, joiner) => {
    const left = VALUES.flatMap(([beforeA, a]) =>
      VALUES.flatMap(([beforeB, b]) => {
        const text = `Gegevens: ${beforeA}${a}${joiner}${beforeB}${b} graag`;
        const places = [
          { start: text.indexOf(a), end: text.indexOf(a) + a.length },
          { start: text.lastIndexOf(b), end: text.lastIndexOf(b) + b.length },
        ];
        return places.every((place) => covered(place, detect(text), text)) ? [] : [swapped(text)];
      }),
    );
    expect(left).toEqual([]);
  });
});

describe("positions point into the text as it was written", () => {
  it("reports the original characters, also after emoji, accents and invisible characters", () => {
    const text = `👩‍💻 Café${ZERO_WIDTH_SPACE}! Bel 06${NBSP}1234${SOFT_HYPHEN}5678 of mail san${SOFT_HYPHEN}ne@example.nl`;
    const detections = detect(text);
    expect(detections.map((d) => d.type)).toEqual(["TELEFOON", "EMAIL"]);
    for (const d of detections) expect(text.slice(d.start, d.end)).toBe(d.text);
    expect(detections[0]?.text).toBe(`06${NBSP}1234${SOFT_HYPHEN}5678`);
  });

  it("replaces the value completely and restores it exactly", () => {
    const text = `BSN 111${NBSP}222${NBSP}333, bel 06${EN_DASH}12345678.`;
    const p = new Pseudonymizer();
    const result = p.pseudonymize(text);
    expect(result.text).toBe("BSN [BSN_1], bel [TELEFOON_1].");
    expect(p.restore(result.text)).toBe(text);
  });
});

describe("one value keeps one placeholder", () => {
  it("shares a placeholder between ordinary and special spellings", () => {
    const p = new Pseudonymizer();
    const text = `06-12345678, 06${EN_DASH}12345678, 06${NBSP}12345678, 06${ZERO_WIDTH_SPACE}12345678 en ０６１２３４５６７８`;
    expect(p.pseudonymize(text).text).toBe("[TELEFOON_1], [TELEFOON_1], [TELEFOON_1], [TELEFOON_1] en [TELEFOON_1]");
    expect(p.size).toBe(1);
  });

  it("shares a placeholder when the special character stands inside a word or between two", () => {
    expect(swapped(`san${SOFT_HYPHEN}ne@example.nl en sanne@example.nl`)).toBe("[EMAIL_1] en [EMAIL_1]");
    expect(swapped(`Kerkstraat${ZERO_WIDTH_SPACE}12 en Kerkstraat 12`)).toBe("[ADRES_1] en [ADRES_1]");
    expect(swapped(`Sanne${ZERO_WIDTH_SPACE}Jansen en Sanne Jansen`)).toBe("[PERSOON_1] en [PERSOON_1]");
  });

  it("shares a placeholder between two ways to write an accent", () => {
    const decomposed = "André Jansen".normalize("NFD");
    expect(swapped(`Bel mevrouw ${decomposed} of mevrouw André Jansen.`)).toBe("Bel mevrouw [PERSOON_1] of mevrouw [PERSOON_1].");
  });

  it("also does so for detections that a caller made itself", () => {
    const text = `06${EN_DASH}12345678, san${SOFT_HYPHEN}ne@example.nl, 06-12345678, sanne@example.nl`;
    let end = 0;
    const detections = text.split(", ").map((value, i): Detection => {
      const start = text.indexOf(value, end);
      end = start + value.length;
      return { type: i % 2 === 0 ? "TELEFOON" : "EMAIL", start, end, text: value };
    });
    expect(new Pseudonymizer().pseudonymize(text, { detections }).text).toBe("[TELEFOON_1], [EMAIL_1], [TELEFOON_1], [EMAIL_1]");
  });

  it("still keeps two different values apart", () => {
    expect(swapped(`Kerkstraat${ZERO_WIDTH_SPACE}12 en Kerkstraat 1-2`)).toBe("[ADRES_1] en [ADRES_2]");
    expect(swapped(`Sanne${ZERO_WIDTH_SPACE}Jansen en Sanne${NBSP}de${NBSP}Vries`)).toBe("[PERSOON_1] en [PERSOON_2]");
  });
});

/** Every character of `value` is inside some detection. A space between two masked parts gives nothing away. */
function covered(value: Pick<Detection, "start" | "end">, by: Detection[], text: string): boolean {
  for (let i = value.start; i < value.end; i++) {
    if (text[i] !== " " && !by.some((d) => i >= d.start && i < d.end)) return false;
  }
  return true;
}

/** The dev and validation splits. The held-out split is only ever reported, never tested against. */
const TEXTS = ["dev", "validation"].flatMap((split) =>
  readFileSync(new URL(`../../../testset/${split}.jsonl`, import.meta.url), "utf8")
    .trim()
    .split("\n")
    .map((line) => (JSON.parse(line) as { text: string }).text),
);

describe("the whole test set, written with special characters", () => {
  // Each of these swaps one character for one, so positions stay comparable.
  it.each([
    ["no-break spaces", (t: string) => t.replaceAll(" ", NBSP)],
    ["narrow no-break spaces", (t: string) => t.replaceAll(" ", NARROW_NBSP)],
    ["en dashes", (t: string) => t.replaceAll("-", EN_DASH)],
    ["no-break spaces and non-breaking hyphens", (t: string) => t.replaceAll(" ", NBSP).replaceAll("-", NB_HYPHEN)],
    ["curly apostrophes", (t: string) => t.replaceAll("'", "\u2019")],
    ["full-width digits", (t: string) => t.replace(/\d/g, (d) => String.fromCharCode(d.charCodeAt(0) + 0xfee0))],
  ])("finds everything it finds in the ordinary text: %s", (_name, rewrite) => {
    const missed = TEXTS.flatMap((text) => {
      const special = detect(rewrite(text));
      return detect(text).filter((d) => !covered(d, special, text));
    });
    expect(missed).toEqual([]);
  });
});
