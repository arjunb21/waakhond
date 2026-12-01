import { describe, expect, it } from "vitest";
import { isValidBsn, isValidIban } from "../src/checksums.ts";

describe("isValidBsn (elfproef)", () => {
  it("accepts a 9-digit number that passes the elfproef", () => {
    // 9*1 + 8*1 + 7*1 + 6*2 + 5*2 + 4*2 + 3*3 + 2*3 - 1*3 = 66 = 6 * 11
    expect(isValidBsn("111222333")).toBe(true);
  });

  it("rejects a 9-digit number that fails the elfproef", () => {
    expect(isValidBsn("111222334")).toBe(false);
  });

  it("ignores dots and spaces used as separators", () => {
    expect(isValidBsn("111.222.333")).toBe(true);
    expect(isValidBsn("1112 22 333")).toBe(true);
  });

  it("accepts an 8-digit BSN (which is a 9-digit BSN with a leading zero)", () => {
    // 012345672: 9*0+8*1+7*2+6*3+5*4+4*5+3*6+2*7-1*2 = 110 = 10 * 11
    expect(isValidBsn("12345672")).toBe(true);
  });

  it("rejects all zeros, which passes the arithmetic but is not a BSN", () => {
    expect(isValidBsn("000000000")).toBe(false);
  });

  it("rejects wrong lengths and non-digits", () => {
    expect(isValidBsn("1112223330")).toBe(false);
    expect(isValidBsn("1234567")).toBe(false);
    expect(isValidBsn("11122233a")).toBe(false);
  });
});

describe("isValidIban (mod-97)", () => {
  it("accepts a valid Dutch IBAN in compact form", () => {
    expect(isValidIban("NL91ABNA0417164300")).toBe(true);
  });

  it("accepts spaces and lowercase", () => {
    expect(isValidIban("NL91 ABNA 0417 1643 00")).toBe(true);
    expect(isValidIban("nl91abna0417164300")).toBe(true);
  });

  it("rejects a single changed digit", () => {
    expect(isValidIban("NL91ABNA0417164301")).toBe(false);
  });

  it("accepts other European IBANs with their own lengths", () => {
    expect(isValidIban("DE89370400440532013000")).toBe(true);
    expect(isValidIban("BE68539007547034")).toBe(true);
  });

  it("rejects a Dutch IBAN with the wrong length", () => {
    // Correct check digits for this string would not help: NL IBANs are 18 characters.
    expect(isValidIban("NL91ABNA04171643")).toBe(false);
  });

  it("rejects strings that are not IBAN-shaped", () => {
    expect(isValidIban("hello world")).toBe(false);
    expect(isValidIban("")).toBe(false);
  });
});
