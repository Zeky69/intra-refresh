// Une couleur grise ou blanche n'a pas de teinte : lui imposer une dose de couleur donnerait du rose.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const SRC = join(import.meta.dirname, "../../src");
const files = readdirSync(SRC, { recursive: true }).filter((name) => /\.(css|js)$/.test(name));

const RAINBOW = /longer hue/; // un arc-en-ciel a toutes les couleurs, quelle que soit celle choisie

test("aucune couleur dérivée n'impose une dose de couleur", () => {
  const bad = [];
  for (const name of files) {
    const text = readFileSync(join(SRC, name), "utf8");
    for (const found of text.matchAll(/oklch\(from (?:var\((?:[^()]|\([^()]*\))*\)|[\w#$}{.-]+) (?:(?:clamp|calc|min|max)\((?:[^()]|\([^()]*\))*\)|[\w.]+) ([\d.]+|max\((?:c, )?[\d.]+(?:, c)?\)) h/g)) if (Number(found[1]) !== 0 && !RAINBOW.test(text.slice(Math.max(0, found.index - 160), found.index + 240))) bad.push(`${name} : ${found[0]}`);
  }
  assert.deepEqual(bad, []);
});
