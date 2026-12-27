// Animations légères : ce qui ferait repeindre la page à chaque image est refusé dès l'écriture. node --test tests/unit/animations.test.mjs
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const STYLES = new URL("../../src/styles/", import.meta.url);
const feuilles = readdirSync(STYLES, { recursive: true }).filter((nom) => nom.endsWith(".css"))
  .map((nom) => ({ nom, css: readFileSync(new URL(nom, STYLES), "utf8").replace(/\/\*[\s\S]*?\*\//g, "") }));
// Chaque @keyframes : son nom, sa feuille et ce qu'il contient.
const images = feuilles.flatMap(({ nom, css }) => [...css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)/g)].map(([, cle, corps]) => ({ nom, cle, corps })));

test("deux animations n'ont jamais le même nom : la seconde remplacerait la première partout", () => {
  assert.ok(images.length > 100, `${images.length} animations lues`);
  const vues = new Map();
  for (const { nom, cle } of images) {
    assert.ok(!vues.has(cle), `${cle} : dans ${vues.get(cle)} et dans ${nom}`);
    vues.set(cle, nom);
  }
});

test("bannières dessinées : « transform » seulement, car « translate », « scale » et « rotate » repeignent un SVG à chaque image", () => {
  const bannieres = images.filter(({ nom }) => /effects\/covers[\w-]*\.css$/.test(nom));
  assert.ok(bannieres.length > 20, `${bannieres.length} animations de bannière lues`);
  assert.deepEqual(bannieres.filter(({ corps }) => /(?:^|[{;\s])(?:translate|scale|rotate)\s*:/.test(corps)).map(({ nom, cle }) => `${nom} : ${cle}`), []);
});
