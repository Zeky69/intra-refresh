// La liste des styles, et ce que la feuille de style en fait.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import "../../src/shared/looks.js";

const { I42_LOOKS: LOOKS, I42_TUNES: TUNES } = globalThis;
const dossier = new URL("../../src/styles/", import.meta.url);
const css = readdirSync(dossier, { recursive: true }).filter((nom) => nom.endsWith(".css")).map((nom) => readFileSync(new URL(nom, dossier), "utf8")).join("\n");

test("chaque style a un nom, une phrase et une version sombre ou claire", () => {
  assert.equal(LOOKS[""].shade, undefined, "le style d'origine suit le thème");
  for (const [cle, { en, hint, shade }] of Object.entries(LOOKS)) {
    assert.match(cle, /^[a-z]{0,16}$/);
    assert.ok(en && hint, cle);
    if (cle) assert.ok(["dark", "light"].includes(shade), cle);
  }
  assert.equal(new Set(Object.values(LOOKS).map(({ en }) => en)).size, Object.keys(LOOKS).length, "noms tous différents");
});

test("chaque style est dessiné dans les feuilles de style, et rien d'inconnu ne l'est", () => {
  const dessines = new Set([...css.matchAll(/data-i42-look="?([a-z]+)"?\]/g)].map(([, cle]) => cle));
  for (const cle of Object.keys(LOOKS).filter(Boolean)) assert.ok(dessines.has(cle), `« ${cle} » n'a aucune règle`);
  for (const cle of dessines) assert.ok(cle in LOOKS || cle === "base", `« ${cle} » n'est pas dans la liste`);
});

test("chaque réglage commence par « comme le style » et ses choix sont dessinés", () => {
  for (const { key, en, options } of TUNES) {
    assert.ok(en, key);
    assert.equal(options[0][0], "", key);
    assert.equal(new Set(options.map(([valeur]) => valeur)).size, options.length, key);
    for (const [valeur] of options.slice(1)) assert.ok(css.includes(`${key}-${valeur}`), `${key}-${valeur} n'a aucune règle`);
  }
});
