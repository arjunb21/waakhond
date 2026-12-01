import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, parseSettings } from "../src/shared/settings.ts";

describe("parseSettings", () => {
  it("returns the defaults for empty or invalid storage", () => {
    expect(parseSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("garbage")).toEqual(DEFAULT_SETTINGS);
  });

  it("keeps valid values and fills in missing types", () => {
    const s = parseSettings({ enabled: false, types: { BSN: false } });
    expect(s.enabled).toBe(false);
    expect(s.preview).toBe(true);
    expect(s.types.BSN).toBe(false);
    expect(s.types.PERSOON).toBe(true);
  });

  it("ignores values of the wrong type", () => {
    const s = parseSettings({ enabled: "no", types: { IBAN: 0 } });
    expect(s.enabled).toBe(true);
    expect(s.types.IBAN).toBe(true);
  });

  it("enables every type by default", () => {
    expect(Object.values(DEFAULT_SETTINGS.types).every(Boolean)).toBe(true);
  });
});
