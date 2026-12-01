import { describe, expect, it } from "vitest";
import { Pseudonymizer } from "../src/index.ts";

describe("Pseudonymizer.pseudonymize", () => {
  it("replaces each detection with a numbered placeholder of its type", () => {
    const p = new Pseudonymizer();
    const result = p.pseudonymize("Beste Sanne, je BSN 111222333 is ontvangen.");
    expect(result.text).toBe("Beste [PERSOON_1], je BSN [BSN_1] is ontvangen.");
    expect(result.replacements.map((r) => [r.placeholder, r.original])).toEqual([
      ["[PERSOON_1]", "Sanne"],
      ["[BSN_1]", "111222333"],
    ]);
  });

  it("gives the same value the same placeholder, also across messages", () => {
    const p = new Pseudonymizer();
    expect(p.pseudonymize("Hoi Sanne, en Sanne nog een keer").text).toBe("Hoi [PERSOON_1], en [PERSOON_1] nog een keer");
    expect(p.pseudonymize("Mail Sanne of Daan even.").text).toBe("Mail [PERSOON_1] of [PERSOON_2] even.");
  });

  it("treats differently formatted copies of a number as the same value", () => {
    const p = new Pseudonymizer();
    const result = p.pseudonymize("IBAN NL91ABNA0417164300 oftewel NL91 ABNA 0417 1643 00");
    expect(result.text).toBe("IBAN [IBAN_1] oftewel [IBAN_1]");
  });

  it("only replaces the detections the caller keeps", () => {
    const p = new Pseudonymizer();
    const text = "Hoi Sanne, mijn BSN is 111222333.";
    const keep = p.findAll(text).filter((d) => d.type === "BSN");
    expect(p.pseudonymize(text, { detections: keep }).text).toBe("Hoi Sanne, mijn BSN is [BSN_1].");
  });

  it("respects per-type switches", () => {
    const p = new Pseudonymizer();
    const result = p.pseudonymize("Hoi Sanne, bel 0612345678", { enabled: { TELEFOON: false } });
    expect(result.text).toBe("Hoi [PERSOON_1], bel 0612345678");
  });

  it("returns the text unchanged when there is nothing to replace", () => {
    const p = new Pseudonymizer();
    expect(p.pseudonymize("Wat is de hoofdstad van Frankrijk?")).toEqual({
      text: "Wat is de hoofdstad van Frankrijk?",
      replacements: [],
    });
  });
});

describe("Pseudonymizer.restore", () => {
  it("puts the real values back", () => {
    const p = new Pseudonymizer();
    p.pseudonymize("Beste Sanne, je BSN 111222333 is ontvangen.");
    expect(p.restore("Hallo [PERSOON_1]! BSN [BSN_1] staat genoteerd.")).toBe(
      "Hallo Sanne! BSN 111222333 staat genoteerd.",
    );
  });

  it("restores placeholders that markdown rendering escaped or that lost their brackets", () => {
    const p = new Pseudonymizer();
    p.pseudonymize("Hoi Sanne");
    expect(p.restore("Groet aan \\[PERSOON\\_1\\] en PERSOON_1.")).toBe("Groet aan Sanne en Sanne.");
  });

  it("leaves placeholders it never issued alone", () => {
    const p = new Pseudonymizer();
    p.pseudonymize("Hoi Sanne");
    expect(p.restore("[PERSOON_7] en [EMAIL_1] en PERSOON_10")).toBe("[PERSOON_7] en [EMAIL_1] en PERSOON_10");
  });

  it("forgets everything after clear()", () => {
    const p = new Pseudonymizer();
    p.pseudonymize("Hoi Sanne");
    p.clear();
    expect(p.restore("[PERSOON_1]")).toBe("[PERSOON_1]");
    expect(p.size).toBe(0);
  });
});

describe("Pseudonymizer.preview", () => {
  it("shows the placeholders that pseudonymize would use, without remembering anything", () => {
    const p = new Pseudonymizer();
    p.pseudonymize("Hoi Daan");
    const preview = p.preview("Hoi Sanne en Daan");
    expect(preview.text).toBe("Hoi [PERSOON_2] en [PERSOON_1]");
    expect(p.size).toBe(1);
    expect(p.pseudonymize("Hoi Sanne en Daan").text).toBe(preview.text);
  });
});

describe("Pseudonymizer isReserved", () => {
  it("skips placeholder numbers that are reserved, e.g. still visible from an earlier session", () => {
    const onPage = new Set(["[PERSOON_1]", "[PERSOON_2]"]);
    const p = new Pseudonymizer({ isReserved: (ph) => onPage.has(ph) });
    expect(p.pseudonymize("Hoi Sanne en BSN 111222333").text).toBe("Hoi [PERSOON_3] en BSN [BSN_1]");
    expect(p.preview("Hoi Daan").text).toBe("Hoi [PERSOON_4]");
  });

  it("never restores a reserved placeholder it did not issue", () => {
    const p = new Pseudonymizer({ isReserved: (ph) => ph === "[PERSOON_1]" });
    p.pseudonymize("Hoi Sanne");
    expect(p.restore("[PERSOON_1] en [PERSOON_2]")).toBe("[PERSOON_1] en Sanne");
  });
});
