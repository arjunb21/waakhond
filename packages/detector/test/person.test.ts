import { describe, expect, it } from "vitest";
import { found } from "./helpers.ts";

const persons = (text: string) => found(text, "PERSOON");

describe("PERSOON: names with a context clue", () => {
  it.each([
    ["Beste Sanne,\n\nDank voor je mail.", ["Sanne"]],
    ["Hoi Daan, kom je morgen?", ["Daan"]],
    ["hoi sanne, ben je er al?", ["sanne"]],
    ["Geachte heer Jansen,", ["Jansen"]],
    ["Ik heb meneer Jansen gebeld.", ["Jansen"]],
    ["Afspraak met mevrouw van den Berg om 10 uur.", ["van den Berg"]],
    ["T.a.v. J.P. de Vries", ["J.P. de Vries"]],
    ["Dhr. A. Bakker heeft betaald.", ["A. Bakker"]],
    ["Gesprek met mw. Yılmaz over de aanvraag.", ["Yılmaz"]],
    ["mr. De Boer vertegenwoordigt de cliënt.", ["De Boer"]],
  ])("%j", (text, expected) => {
    expect(persons(text)).toEqual(expected);
  });
});

describe("PERSOON: full names", () => {
  it.each([
    ["Pieter de Vries belde vanochtend.", ["Pieter de Vries"]],
    ["Gesprek met Fatima El Amrani over haar contract.", ["Fatima El Amrani"]],
    ["Sanne Wolterink start maandag.", ["Sanne Wolterink"]],
    ["Contactpersoon: Anna de Haan-Boersma", ["Anna de Haan-Boersma"]],
    ["Jan Bakker komt de sleutels brengen.", ["Jan Bakker"]],
    ["Met vriendelijke groet,\nMehmet Yıldız", ["Mehmet Yıldız"]],
  ])("%j", (text, expected) => {
    expect(persons(text)).toEqual(expected);
  });

  it("finds a known surname on its own", () => {
    expect(persons("Morgen belt Jansen terug.")).toEqual(["Jansen"]);
  });

  it("finds a first name right after another capitalised word", () => {
    expect(persons("Mail Sanne of Daan even.")).toEqual(["Sanne", "Daan"]);
  });

  it("finds a known first name on its own", () => {
    expect(persons("Kun jij dit aan Lotte doorsturen?")).toEqual(["Lotte"]);
  });
});

describe("PERSOON: surnames that are also ordinary words", () => {
  it.each([
    "Ik ga even naar de bakker.",
    "De visser ving een snoek.",
    "Na de lunch gaan we de boer op.",
    "De smit sloeg het ijzer.",
    "Bakker is een mooi beroep.",
  ])("does not flag %j", (text) => {
    expect(persons(text)).toEqual([]);
  });

  it("flags an ambiguous surname when a title points at a person", () => {
    expect(persons("Ik sprak mevrouw Visser vanmiddag.")).toEqual(["Visser"]);
  });

  it("remembers a surname seen in a full name and flags later mentions", () => {
    expect(persons("Pieter Bakker komt morgen. Bakker neemt de stukken mee.")).toEqual(["Pieter Bakker", "Bakker"]);
  });
});

describe("PERSOON: words that are not names", () => {
  it.each([
    "Morgen komt de monteur.",
    "Ik woon in Amsterdam en werk in Utrecht.",
    "Ik kocht een roos voor mijn moeder.",
    "Beste klant, uw bestelling is onderweg.",
    "Hoi allemaal, de borrel is om vijf uur.",
    "Maandag 3 maart is de deadline.",
  ])("does not flag %j", (text) => {
    expect(persons(text)).toEqual([]);
  });

  it("flags a first name that is also a word when it is capitalised mid-sentence", () => {
    expect(persons("Gisteren zag ik Roos nog bij de bakker.")).toEqual(["Roos"]);
  });

  it("does not flag a surname inside a company name", () => {
    expect(persons("Bestel het brood bij Bakkerij Jansen.")).toEqual([]);
  });

  it("leaves street names to the address detector", () => {
    const text = "Ze woont op de Pieter de Hoochweg 55b.";
    expect(persons(text)).toEqual([]);
    expect(found(text, "ADRES")).toEqual(["Pieter de Hoochweg 55b"]);
  });
});
