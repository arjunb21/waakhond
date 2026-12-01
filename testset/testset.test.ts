import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { isValidBsn, isValidIban, PII_TYPES } from "../packages/detector/src/index.ts";
import { generate } from "./generate.ts";
import type { Example } from "./generate.ts";

const load = (name: string): Example[] =>
  readFileSync(fileURLToPath(new URL(name, import.meta.url)), "utf8")
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l) => JSON.parse(l) as Example);

const sets = { dev: load("./dev.jsonl"), validation: load("./validation.jsonl"), heldout: load("./heldout.jsonl") };

describe.each(Object.entries(sets))("%s set integrity", (_name, examples) => {
  it("has unique ids", () => {
    expect(new Set(examples.map((e) => e.id)).size).toBe(examples.length);
  });

  it("has offsets that slice back to each entity's text, in order, without overlaps", () => {
    for (const ex of examples) {
      let lastEnd = 0;
      for (const ent of ex.entities) {
        expect(ex.text.slice(ent.start, ent.end), ex.id).toBe(ent.text);
        expect(ent.start, ex.id).toBeGreaterThanOrEqual(lastEnd);
        lastEnd = ent.end;
      }
    }
  });

  it("only uses known types", () => {
    const known = new Set<string>(PII_TYPES);
    for (const ex of examples) for (const ent of ex.entities) expect(known.has(ent.type), ent.type).toBe(true);
  });

  it("only labels BSNs that pass the elfproef and IBANs that pass mod-97", () => {
    for (const ex of examples) {
      for (const ent of ex.entities) {
        if (ent.type === "BSN") expect(isValidBsn(ent.text), ent.text).toBe(true);
        if (ent.type === "IBAN") expect(isValidIban(ent.text), ent.text).toBe(true);
      }
    }
  });

  it("only uses reserved example.* email domains (synthetic data only)", () => {
    for (const ex of examples) {
      for (const ent of ex.entities) {
        if (ent.type === "EMAIL") expect(ent.text, ent.text).toMatch(/@([a-z0-9-]+\.)*example\.(com|nl|org)$/);
      }
    }
  });
});

describe("generator", () => {
  it("is deterministic for a given seed", () => {
    expect(generate(20, 42)).toEqual(generate(20, 42));
  });

  it("produced the committed dev set (regenerate with npm run testset:generate)", () => {
    expect(generate(sets.dev.length, 20261201)).toEqual(sets.dev);
  });

  it("gives about 500 texts in total", () => {
    expect(sets.dev.length + sets.validation.length + sets.heldout.length).toBeGreaterThanOrEqual(480);
  });
});
