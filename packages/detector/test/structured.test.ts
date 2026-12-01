import { describe, expect, it } from "vitest";
import { detect } from "../src/index.ts";
import { found } from "./helpers.ts";

describe("detect() result shape", () => {
  it("returns spans whose offsets slice back to the matched text", () => {
    const text = "Mijn BSN is 111222333, graag verwerken.";
    const [d] = detect(text);
    expect(d).toEqual({ type: "BSN", start: 12, end: 21, text: "111222333" });
    expect(text.slice(d!.start, d!.end)).toBe(d!.text);
  });

  it("returns nothing for text without personal data", () => {
    expect(detect("De vergadering is verplaatst naar donderdag.")).toEqual([]);
  });
});

describe("BSN", () => {
  it("finds a BSN that passes the elfproef", () => {
    expect(found("BSN: 111222333", "BSN")).toEqual(["111222333"]);
  });

  it("finds a BSN written with dots or spaces", () => {
    expect(found("burgerservicenummer 111.222.333 klopt", "BSN")).toEqual(["111.222.333"]);
    expect(found("bsn 1112 22 333", "BSN")).toEqual(["1112 22 333"]);
  });

  it("does not flag a 9-digit number that fails the elfproef", () => {
    expect(found("Mijn nummer is 123456789.", "BSN")).toEqual([]);
  });

  it("does not flag 9 digits inside a longer number", () => {
    expect(found("Referentie 11122233345", "BSN")).toEqual([]);
  });

  it("does not flag a valid-looking number labelled as an order or customer number", () => {
    expect(found("Ordernummer 111222333 is verzonden.", "BSN")).toEqual([]);
    expect(found("klantnummer: 111222333", "BSN")).toEqual([]);
  });
});

describe("IBAN", () => {
  it("finds a Dutch IBAN with or without spaces", () => {
    expect(found("Rekening NL91ABNA0417164300 graag", "IBAN")).toEqual(["NL91ABNA0417164300"]);
    expect(found("IBAN: NL91 ABNA 0417 1643 00.", "IBAN")).toEqual(["NL91 ABNA 0417 1643 00"]);
  });

  it("finds a foreign IBAN", () => {
    expect(found("Duitse rekening DE89 3704 0044 0532 0130 00", "IBAN")).toEqual(["DE89 3704 0044 0532 0130 00"]);
  });

  it("does not flag an IBAN-shaped string with a bad checksum", () => {
    expect(found("NL91ABNA0417164301", "IBAN")).toEqual([]);
  });

  it("does not report the account digits inside an IBAN as a BSN or phone number", () => {
    const types = detect("NL91ABNA0417164300").map((d) => d.type);
    expect(types).toEqual(["IBAN"]);
  });
});

describe("EMAIL", () => {
  it("finds an email address and leaves trailing punctuation out", () => {
    expect(found("Mail naar sanne.jansen@example.nl.", "EMAIL")).toEqual(["sanne.jansen@example.nl"]);
  });

  it("finds addresses with plus signs and subdomains", () => {
    expect(found("(j.de-vries+werk@mail.example.com)", "EMAIL")).toEqual(["j.de-vries+werk@mail.example.com"]);
  });

  it("does not flag a bare @-mention", () => {
    expect(found("Thanks @sanne voor je hulp", "EMAIL")).toEqual([]);
  });
});

describe("TELEFOON", () => {
  it.each([
    "0612345678",
    "06-12345678",
    "06 12345678",
    "06 12 34 56 78",
    "06-1234 5678",
    "+31612345678",
    "+31 6 12345678",
    "+31 (0)6 12345678",
    "0031 6 1234 5678",
    "020-1234567",
    "010 123 4567",
    "0172-123456",
  ])("finds %s", (phone) => {
    expect(found(`Bel me op ${phone} vandaag`, "TELEFOON")).toEqual([phone]);
  });

  it("does not flag numbers with the wrong number of digits", () => {
    expect(found("Bel 061234567 of 06123456789", "TELEFOON")).toEqual([]);
  });

  it("does not flag 0800 and 0900 service numbers", () => {
    expect(found("Klantenservice: 0800-1234567 of 0900 1234", "TELEFOON")).toEqual([]);
  });

  it("does not flag a phone-shaped order number", () => {
    expect(found("Bestelnummer 0612345678", "TELEFOON")).toEqual([]);
  });
});
