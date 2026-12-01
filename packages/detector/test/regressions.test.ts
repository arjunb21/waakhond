import { describe, expect, it } from "vitest";
import { found } from "./helpers.ts";

/** Behaviours found missing during error analysis on the dev split. */
describe("names: error-analysis round 1", () => {
  it("does not let a name run onto the next line", () => {
    expect(found("Afleveradres:\nSanne van Dijk\nBrouwerspark 172\n1234 AB Gouda", "PERSOON")).toEqual(["Sanne van Dijk"]);
  });

  it("includes an unknown first name written right before a known surname", () => {
    expect(found("Zaak 1234 - Douwe Jansen\nGeboortedatum: 1-2-1990", "PERSOON")).toEqual(["Douwe Jansen"]);
    expect(found("HR-notitie: Quirine de Boer is gestart.", "PERSOON")).toEqual(["Quirine de Boer"]);
  });

  it("does not extend a surname backwards over a sentence opener", () => {
    expect(found("Volgens Jansen klopt het.", "PERSOON")).toEqual(["Jansen"]);
  });

  it("recognises a listed particle surname capitalised at the start of a sentence", () => {
    expect(found("Pieter de Boer komt morgen. De Boer zei rond 12 uur.", "PERSOON")).toEqual(["Pieter de Boer", "De Boer"]);
  });

  it("does not pull a preposition into a remembered name", () => {
    expect(found("Hoi Zeynep! Wie heeft het nummer van Zeynep?", "PERSOON")).toEqual(["Zeynep", "Zeynep"]);
  });

  it("keeps surnames that look like adjectives (de Groot, Klein)", () => {
    expect(found("HR-notitie: Jesse de Groot is gestart.", "PERSOON")).toEqual(["Jesse de Groot"]);
    expect(found("Afspraak met mevrouw Klein.", "PERSOON")).toEqual(["Klein"]);
  });

  it("finds initials and surname after t.n.v.", () => {
    expect(found("Gestort op NL91 ABNA 0417 1643 00 t.n.v. O. van Dijk.", "PERSOON")).toEqual(["O. van Dijk"]);
  });

  it("finds the sender after a two-word closing", () => {
    expect(found("Tot snel.\n\nHartelijke groet,\nMila van Dijk", "PERSOON")).toEqual(["Mila van Dijk"]);
  });

  it("treats a name after a company word and a particle as a company", () => {
    expect(found("Klantenservice Installatiebedrijf De Ster", "PERSOON")).toEqual([]);
  });
});

describe("names: error-analysis round 2", () => {
  it("finds a particle surname right after a title", () => {
    expect(found("Geachte heer van Zuylen,", "PERSOON")).toEqual(["van Zuylen"]);
    expect(found("Beste mevrouw ter Beek,", "PERSOON")).toEqual(["ter Beek"]);
  });

  it("treats @-mentions and chat greetings of ambiguous first names as names", () => {
    expect(found("@roos kun jij dit delen?", "PERSOON")).toEqual(["roos"]);
    expect(found("hoi fleur, ben je er?", "PERSOON")).toEqual(["fleur"]);
  });

  it("knows the most common Dutch given names", () => {
    expect(found("hoi noa kun je bellen?", "PERSOON")).toEqual(["noa"]);
    expect(found("Kun jij dit aan Tess doorsturen?", "PERSOON")).toEqual(["Tess"]);
  });
});

describe("names: error-analysis round 3 (generic clues for unlisted names)", () => {
  it("treats the value of a name field in a form as a name", () => {
    expect(found("Naam: Anissa Kloosterboer\nGeboortedatum: 1-2-1990", "PERSOON")).toEqual(["Anissa Kloosterboer"]);
    expect(found("Gegevens partner: Yfke Sluijter, geboren 1990", "PERSOON")).toEqual(["Yfke Sluijter"]);
    expect(found("Aan: Benthe Heemskerk\nTulpenhof 190", "PERSOON")).toEqual(["Benthe Heemskerk"]);
  });

  it("treats any @-mention as a person except group handles", () => {
    expect(found("@germaine kun jij dit delen?", "PERSOON")).toEqual(["germaine"]);
    expect(found("@iedereen en @team: borrel om 5", "PERSOON")).toEqual([]);
  });

  it("treats the word between a chat greeting and a comma as a name", () => {
    expect(found("hey quirine, kun je me bellen?", "PERSOON")).toEqual(["quirine"]);
    expect(found("hoi allemaal, de borrel is om 5", "PERSOON")).toEqual([]);
  });
});

describe("addresses and postcodes: error-analysis round 1", () => {
  it("finds a street without a street suffix when a postcode follows", () => {
    expect(found("Daan\nDamrak 11\n9190 AZ Amsterdam", "ADRES")).toEqual(["Damrak 11"]);
    expect(found("Rokin 165a, 8771 ZN Nijmegen", "ADRES")).toEqual(["Rokin 165a"]);
  });

  it("finds a street without a suffix after an address label", () => {
    expect(found("Adres: Lange Voorhout 169 hs, Den Haag", "ADRES")).toEqual(["Lange Voorhout 169 hs"]);
  });

  it("accepts real postcodes whose letters look like abbreviations", () => {
    expect(found("Oranjegracht 183, 9729 KB Tilburg", "POSTCODE")).toEqual(["9729 KB"]);
    expect(found("Spoordijk 218, 3752 AM Rotterdam", "POSTCODE")).toEqual(["3752 AM"]);
  });
});
