// Les sept langues disent la même chose : mêmes clés, mêmes nombres de choix.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import "../../src/shared/langs/index.js";
import "../../src/shared/looks.js";
import "../../src/shared/effects.js";

const { NAMES, TEXTS, pick } = globalThis.I42_LANGS;
const LANGUES = ["de", "en", "es", "fr", "it", "pt", "tr"];

// Forme d'un texte : sa sorte, et pour une liste ou un groupe, tout ce qu'il contient.
function forme(valeur) {
  if (Array.isArray(valeur)) return valeur.map(forme);
  if (valeur && typeof valeur === "object") return Object.fromEntries(Object.keys(valeur).sort().map((cle) => [cle, forme(valeur[cle])]));
  return typeof valeur === "function" ? `fonction(${valeur.length})` : typeof valeur;
}
function feuilles(valeur, chemin = "") {
  if (typeof valeur === "function") return [[chemin, valeur("7", "12")]];
  return valeur && typeof valeur === "object" ? Object.entries(valeur).flatMap(([cle, sous]) => feuilles(sous, `${chemin}/${cle}`)) : [[chemin, valeur]];
}

test("les sept langues sont là", () => {
  assert.deepEqual(Object.keys(NAMES).sort(), LANGUES);
  assert.deepEqual(Object.keys(TEXTS).sort(), LANGUES);
});

for (const langue of LANGUES) {
  test(`${langue} : mêmes clés et mêmes nombres de choix que l'anglais`, () => assert.deepEqual(forme(TEXTS[langue]), forme(TEXTS.en)));
  test(`${langue} : aucun texte vide`, () => {
    for (const [chemin, texte] of feuilles(TEXTS[langue])) assert.ok(typeof texte === "string" && texte.trim() && !texte.includes("undefined"), `${chemin} : « ${texte} »`);
  });
  test(`${langue} : un nom pour chaque style, chaque réglage et chacun de ses choix`, () => {
    assert.deepEqual(Object.keys(TEXTS[langue].looks).sort(), Object.keys(globalThis.I42_LOOKS).sort());
    for (const { key, options } of globalThis.I42_TUNES) assert.equal(TEXTS[langue].tunes[key]?.length, options.length + 1, key);
  });
  test(`${langue} : un nom différent pour chaque famille d'effets`, () => {
    assert.deepEqual(Object.keys(TEXTS[langue].fx), globalThis.I42_FX.map(({ key }) => key));
    assert.equal(new Set(Object.values(TEXTS[langue].fx)).size, globalThis.I42_FX.length);
  });
}

test("chaque texte demandé par la fenêtre existe", () => {
  const racine = new URL("../../", import.meta.url);
  const { action } = JSON.parse(readFileSync(new URL("manifest.json", racine), "utf8"));
  const html = readFileSync(new URL(action.default_popup, racine), "utf8");
  const cles = [...html.matchAll(/data-t(?:-label)?="([^"]+)"/g)].map(([, cle]) => cle);
  assert.ok(cles.length > 20);
  for (const cle of cles) assert.equal(typeof TEXTS.en[cle], "string", cle);
});

test("choix de la langue : la tienne, sinon celle du navigateur, sinon l'anglais", () => {
  assert.equal(pick("it", "fr-FR"), "it");
  assert.equal(pick("", "pt-BR"), "pt");
  assert.equal(pick("", "de_AT"), "de");
  assert.equal(pick("", "ja"), "en");
  assert.equal(pick("xx", ""), "en");
});
