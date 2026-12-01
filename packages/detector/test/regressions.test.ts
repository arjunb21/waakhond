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

  it("treats @-mentions of known names as people, and group handles as groups", () => {
    // Round 3 also flagged every lowercase handle; the validation split showed those
    // are mostly teams (@hr, @sales), so only known names count in lower case.
    expect(found("@noa kun jij dit delen?", "PERSOON")).toEqual(["noa"]);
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

/** Behaviours found during error analysis on the independently written validation split. */
describe("validation round 1: companies, departments and places are not people", () => {
  it.each([
    ["Aan: Bakkerij De Vries\nOnderwerp: taart", []],
    ["Van: Studio Zonnewijzer\nContactpersoon: Pieter Jansen", ["Pieter Jansen"]],
    ["Naam: Jumbo Supermarkten Gouda", []],
    ["Met vriendelijke groet,\nWoonstichting De Haven", []],
    ["T.a.v. Crediteurenadministratie", []],
    ["De IND zit in Den Bosch, vlakbij Den Haag.", []],
  ])("%j", (text, expected) => {
    expect(found(text, "PERSOON")).toEqual(expected);
  });

  it("treats lowercase @-handles as teams and capitalised ones as people", () => {
    expect(found("@marketing en @servicedesk, kijk even", "PERSOON")).toEqual([]);
    expect(found("@Rutger @Anouk kunnen jullie kijken?", "PERSOON")).toEqual(["Rutger", "Anouk"]);
  });

  it("does not pull a capitalised role or relation word into a name", () => {
    expect(found("Beoordelingsgesprek Sanne Wolterink (HR)", "PERSOON")).toEqual(["Sanne Wolterink"]);
    expect(found("Opdrachtgever Thijs van den Berg claimt schade.", "PERSOON")).toEqual(["Thijs van den Berg"]);
    expect(found("Saturatie goed. Dochter Lotte is contactpersoon.", "PERSOON")).toEqual(["Lotte"]);
  });

  it("finds the child, not 'van ...', in 'moeder van <naam>'", () => {
    expect(found("Gesprek met de moeder van Ilyas (groep 3).", "PERSOON")).toEqual(["Ilyas"]);
  });
});

describe("validation round 1: generic clues", () => {
  it("finds speaker names in exported chats", () => {
    expect(found("[12-11-2026 18:02] Hylke Postma: ben morgen ziek", "PERSOON")).toEqual(["Hylke Postma"]);
    expect(found("Marta Kowalczyk  3:17 PM\nik ben er", "PERSOON")).toEqual(["Marta Kowalczyk"]);
  });

  it("finds the name after a '...gesprek' heading", () => {
    expect(found("Exitgesprek Bohdan Melnyk – reden vertrek: verhuizing", "PERSOON")).toEqual(["Bohdan Melnyk"]);
  });

  it("finds the display name in an email header", () => {
    expect(found("Van: Mei Ling Tan <mei@example.nl>", "PERSOON")).toEqual(["Mei Ling Tan"]);
  });

  it("knows common given names across generations and communities", () => {
    expect(found("Kun je dit voor Annelies regelen?", "PERSOON")).toEqual(["Annelies"]);
    expect(found("De dienst van Semhar is overgenomen.", "PERSOON")).toEqual(["Semhar"]);
  });
});

describe("validation round 1: addresses", () => {
  it("does not read a date as a house number", () => {
    expect(found("Levering 8 december. Volgende vergadering 10 januari.", "ADRES")).toEqual([]);
  });

  it("keeps a Roman-numeral floor in the house number", () => {
    expect(found("Adres: Javastraat 77 III\nPostcode: 1094 HC", "ADRES")).toEqual(["Javastraat 77 III"]);
  });
});

/** Behaviours found in the final code review. */
describe("code review: phone numbers with a parenthesised area code", () => {
  it.each(["(0172) 123456", "(0172)123456", "(0118) 12 34 56", "(020) 1234567", "(010) 123 4567"])("finds %s", (phone) => {
    expect(found(`Bel me op ${phone} graag`, "TELEFOON")).toEqual([phone]);
  });

  it("still rejects a parenthesised number with the wrong number of digits", () => {
    expect(found("Bel (0172) 1234567 graag", "TELEFOON")).toEqual([]);
  });
});

describe("code review: imperative verbs at the start of a prompt are not names", () => {
  it.each([
    ["Bel Sanne op 0612345678", "Sanne"],
    ["Stuur Daan de offerte.", "Daan"],
    ["Vraag Lotte om de stukken.", "Lotte"],
    ["Herinner Jansen aan de afspraak.", "Jansen"],
  ])("%j", (text, name) => {
    expect(found(text, "PERSOON")).toEqual([name]);
  });
});

describe("security review: verbs must not block names that are spelled the same", () => {
  it("still finds a name that is also a verb (Wil, Kan)", () => {
    expect(found("Gisteren sprak ik Wil de Vries over het dossier.", "PERSOON")).toEqual(["Wil de Vries"]);
    expect(found("Afspraak met mevrouw Kan om tien uur.", "PERSOON")).toEqual(["Kan"]);
  });
});

describe("English prompts with Dutch personal data", () => {
  it.each([
    ["Write a letter to Mrs Visser about the refund.", ["Visser"]],
    ["Please reply to Ms. de Boer today.", ["de Boer"]],
    ["Dear Mr Bakker, thank you.", ["Bakker"]],
  ])("%j", (text, expected) => {
    expect(found(text, "PERSOON")).toEqual(expected);
  });
});
