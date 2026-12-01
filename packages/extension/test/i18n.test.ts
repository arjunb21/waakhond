import { PII_TYPES } from "@waakhond/detector";
import { describe, expect, it } from "vitest";
import { resolveLanguage, STRINGS } from "../src/shared/i18n.ts";
import { parseSettings } from "../src/shared/settings.ts";

describe("i18n", () => {
  it("has the same keys in English and Dutch", () => {
    const keys = (o: object): string[] =>
      Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? keys(v).map((s) => `${k}.${s}`) : [k])).sort();
    expect(keys(STRINGS.en)).toEqual(keys(STRINGS.nl));
  });

  it("names every type in both languages", () => {
    for (const lang of ["en", "nl"] as const) for (const t of PII_TYPES) expect(STRINGS[lang].types[t].short).not.toBe("");
  });

  it("follows the browser in auto mode: Dutch for nl-*, English otherwise", () => {
    expect(resolveLanguage("auto", "nl-NL")).toBe("nl");
    expect(resolveLanguage("auto", "nl")).toBe("nl");
    expect(resolveLanguage("auto", "en-GB")).toBe("en");
    expect(resolveLanguage("auto", "de-DE")).toBe("en");
    expect(resolveLanguage("en", "nl-NL")).toBe("en");
    expect(resolveLanguage("nl", "en-US")).toBe("nl");
  });

  it("formats counts in both languages", () => {
    expect(STRINGS.en.countAll(1)).toBe("1 field to replace");
    expect(STRINGS.en.countSome(1, 3)).toBe("1 of 3 fields to replace");
    expect(STRINGS.nl.countAll(2)).toBe("2 velden vervangen");
  });
});

describe("settings: language", () => {
  it("defaults to auto and accepts only known values", () => {
    expect(parseSettings({}).language).toBe("auto");
    expect(parseSettings({ language: "en" }).language).toBe("en");
    expect(parseSettings({ language: "fr" }).language).toBe("auto");
  });
});
