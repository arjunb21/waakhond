import { PII_TYPES } from "../packages/detector/src/index.ts";
import type { Detection, PiiType } from "../packages/detector/src/index.ts";

export interface Entity {
  type: string;
  start: number;
  end: number;
  text: string;
}

export interface Example {
  id: string;
  split: string;
  kind: string;
  text: string;
  entities: Entity[];
}

export interface TypeScore {
  tp: number;
  fp: number;
  fn: number;
  support: number;
  precision: number;
  recall: number;
  f1: number;
}

export interface ErrorItem {
  kind: "FP" | "FN";
  type: string;
  text: string;
  id: string;
  context: string;
}

export interface Report {
  strict: Record<PiiType, TypeScore>;
  lenient: Record<PiiType, TypeScore>;
  strictMicro: TypeScore;
  lenientMicro: TypeScore;
  goldChars: number;
  leakedChars: number;
  leakRate: number;
  fullyMaskedRate: number;
  negativeTexts: number;
  negativeTextsWithFp: number;
  errors: ErrorItem[];
}

interface Counts {
  tp: number;
  fp: number;
  fn: number;
}

function finish(c: Counts): TypeScore {
  const precision = c.tp + c.fp === 0 ? Number.NaN : c.tp / (c.tp + c.fp);
  const recall = c.tp + c.fn === 0 ? Number.NaN : c.tp / (c.tp + c.fn);
  const f1 = precision + recall === 0 || Number.isNaN(precision) || Number.isNaN(recall) ? Number.NaN : (2 * precision * recall) / (precision + recall);
  return { ...c, support: c.tp + c.fn, precision, recall, f1 };
}

const emptyCounts = (): Record<PiiType, Counts> =>
  Object.fromEntries(PII_TYPES.map((t) => [t, { tp: 0, fp: 0, fn: 0 }])) as Record<PiiType, Counts>;

const overlaps = (a: { start: number; end: number }, b: { start: number; end: number }) =>
  a.start < b.end && b.start < a.end;

function contextOf(text: string, start: number, end: number): string {
  return text.slice(Math.max(0, start - 30), Math.min(text.length, end + 30)).replace(/\n/g, "⏎");
}

/**
 * Scores predictions against gold labels.
 * Strict: same type, same start, same end. Lenient: same type and overlapping,
 * matched one-to-one. Privacy metrics ignore the type: a character is "masked"
 * when any prediction covers it.
 */
export function score(examples: readonly Example[], predict: (ex: Example) => Detection[]): Report {
  const strict = emptyCounts();
  const lenient = emptyCounts();
  const errors: ErrorItem[] = [];
  let goldChars = 0;
  let leakedChars = 0;
  let goldItems = 0;
  let fullyMasked = 0;
  let negativeTexts = 0;
  let negativeTextsWithFp = 0;

  for (const ex of examples) {
    const preds = predict(ex);
    const gold = ex.entities.filter((e): e is Entity & { type: PiiType } => (PII_TYPES as readonly string[]).includes(e.type));

    // strict
    const key = (x: { type: string; start: number; end: number }) => `${x.type}:${x.start}:${x.end}`;
    const goldKeys = new Set(gold.map(key));
    const predKeys = new Set(preds.map(key));
    for (const g of gold) {
      if (predKeys.has(key(g))) strict[g.type].tp++;
      else {
        strict[g.type].fn++;
        errors.push({ kind: "FN", type: g.type, text: g.text, id: ex.id, context: contextOf(ex.text, g.start, g.end) });
      }
    }
    for (const p of preds) {
      if (!goldKeys.has(key(p))) {
        strict[p.type].fp++;
        errors.push({ kind: "FP", type: p.type, text: p.text, id: ex.id, context: contextOf(ex.text, p.start, p.end) });
      }
    }

    // lenient, one-to-one
    const usedPred = new Set<number>();
    for (const g of gold) {
      const i = preds.findIndex((p, idx) => !usedPred.has(idx) && p.type === g.type && overlaps(p, g));
      if (i >= 0) {
        usedPred.add(i);
        lenient[g.type].tp++;
      } else lenient[g.type].fn++;
    }
    preds.forEach((p, idx) => {
      if (!usedPred.has(idx)) lenient[p.type].fp++;
    });

    // privacy: character coverage, any type
    const covered = new Uint8Array(ex.text.length);
    for (const p of preds) covered.fill(1, p.start, p.end);
    for (const g of gold) {
      goldItems++;
      let leaked = 0;
      for (let i = g.start; i < g.end; i++) if (covered[i] === 0 && !/\s/.test(ex.text[i] ?? "")) leaked++;
      const chars = ex.text.slice(g.start, g.end).replace(/\s/g, "").length;
      goldChars += chars;
      leakedChars += leaked;
      if (leaked === 0) fullyMasked++;
    }

    if (gold.length === 0) {
      negativeTexts++;
      if (preds.length > 0) negativeTextsWithFp++;
    }
  }

  const micro = (counts: Record<PiiType, Counts>) =>
    finish(
      Object.values(counts).reduce((a, c) => ({ tp: a.tp + c.tp, fp: a.fp + c.fp, fn: a.fn + c.fn }), { tp: 0, fp: 0, fn: 0 }),
    );

  return {
    strict: Object.fromEntries(PII_TYPES.map((t) => [t, finish(strict[t])])) as Record<PiiType, TypeScore>,
    lenient: Object.fromEntries(PII_TYPES.map((t) => [t, finish(lenient[t])])) as Record<PiiType, TypeScore>,
    strictMicro: micro(strict),
    lenientMicro: micro(lenient),
    goldChars,
    leakedChars,
    leakRate: goldChars === 0 ? 0 : leakedChars / goldChars,
    fullyMaskedRate: goldItems === 0 ? 1 : fullyMasked / goldItems,
    negativeTexts,
    negativeTextsWithFp,
    errors,
  };
}
