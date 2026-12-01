import { describe, expect, it } from "vitest";
import { found } from "./helpers.ts";

describe("POSTCODE", () => {
  it("finds a postcode with and without the space", () => {
    expect(found("1234 AB Amsterdam", "POSTCODE")).toEqual(["1234 AB"]);
    expect(found("postcode 3511AB te Utrecht", "POSTCODE")).toEqual(["3511AB"]);
  });

  it("does not flag letter pairs that Dutch postcodes never use (SA, SD, SS)", () => {
    expect(found("1234 SS", "POSTCODE")).toEqual([]);
  });

  it("does not flag postcodes starting with 0", () => {
    expect(found("0123 AB", "POSTCODE")).toEqual([]);
  });

  it("does not flag amounts with units", () => {
    expect(found("Een schijf van 2000 GB en 1500 KG lading, 1200 KM rijden.", "POSTCODE")).toEqual([]);
  });
});

describe("ADRES", () => {
  it.each([
    ["Ik woon op de Kerkstraat 12 in Gouda.", "Kerkstraat 12"],
    ["Bezorgen op Dorpsweg 7a graag.", "Dorpsweg 7a"],
    ["Adres: Prinsengracht 263 hs, 1016 GV Amsterdam", "Prinsengracht 263 hs"],
    ["Laan van Meerdervoort 120-B, Den Haag", "Laan van Meerdervoort 120-B"],
    ["Jan van Galenstraat 45, Amsterdam", "Jan van Galenstraat 45"],
    ["Verhuisd naar Burgemeester de Withstraat 3.", "Burgemeester de Withstraat 3"],
    ["ze woont op de molenweg 14", "molenweg 14"],
  ])("finds the street and number in %j", (text, expected) => {
    expect(found(text, "ADRES")).toEqual([expected]);
  });

  it("does not flag road distances or chapter numbers", () => {
    expect(found("Op de snelweg 12 km file. Zie hoofdstuk 12.", "ADRES")).toEqual([]);
    expect(found("Het fietspad 3 meter breder maken.", "ADRES")).toEqual([]);
  });
});

describe("GEBOORTEDATUM", () => {
  it.each([
    ["Hij is geboren op 12-03-1987.", "12-03-1987"],
    ["Geboortedatum: 01/02/1990", "01/02/1990"],
    ["geb. 4 juli 1975, Utrecht", "4 juli 1975"],
    ["Ze werd geboren op 3 mrt. 2001 in Leiden", "3 mrt. 2001"],
    ["Geboren: 1985-11-23", "1985-11-23"],
  ])("finds the date of birth in %j", (text, expected) => {
    expect(found(text, "GEBOORTEDATUM")).toEqual([expected]);
  });

  it("does not flag dates without a birth context", () => {
    expect(found("De vergadering is op 12-03-2024.", "GEBOORTEDATUM")).toEqual([]);
    expect(found("Factuurdatum 01-02-2024, vervaldatum 01-03-2024", "GEBOORTEDATUM")).toEqual([]);
  });

  it("does not flag impossible dates", () => {
    expect(found("geboren op 45-13-1987", "GEBOORTEDATUM")).toEqual([]);
  });

  it("only flags the date right after the birth keyword, not a later one", () => {
    expect(found("Geboren op 12-03-1987. Afspraak op 14-05-2024.", "GEBOORTEDATUM")).toEqual(["12-03-1987"]);
  });
});
