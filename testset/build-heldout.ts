/**
 * Converts the independently written held-out and validation sets (entities listed as strings,
 * in order of appearance) into the same format as the dev set, with exact
 * character offsets.
 *
 *   node testset/build-heldout.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

interface RawExample {
  id: string;
  kind: string;
  text: string;
  entities: { type: string; text: string }[];
}

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

function convert(rawFile: string, outFile: string, split: string): number {
const raw = readFileSync(here(rawFile), "utf8")
  .split("\n")
  .filter((line) => line.trim() !== "")
  .map((line) => JSON.parse(line) as RawExample);

const out = raw.map((ex) => {
  let cursor = 0;
  const entities = ex.entities.map((ent) => {
    const start = ex.text.indexOf(ent.text, cursor);
    if (start < 0) throw new Error(`${ex.id}: entity ${JSON.stringify(ent.text)} not found after offset ${cursor}`);
    cursor = start + ent.text.length;
    return { type: ent.type, start, end: cursor, text: ent.text };
  });
  return { id: ex.id, split, kind: ex.kind, text: ex.text, entities };
});

writeFileSync(here(outFile), out.map((e) => JSON.stringify(e)).join("\n") + "\n");
return out.length;
}

console.log(`Wrote ${convert("./heldout-raw.jsonl", "./heldout.jsonl", "heldout")} held-out examples.`);
console.log(`Wrote ${convert("./validation-raw.jsonl", "./validation.jsonl", "validation")} validation examples.`);
