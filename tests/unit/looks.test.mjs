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

test("la case « garder les décorations » n'existe que pour les styles qui en ont sur leurs cartes", () => {
  const details = readdirSync(new URL("looks/", dossier)).filter((nom) => nom.startsWith("details-")).map((nom) => readFileSync(new URL(`looks/${nom}`, dossier), "utf8")).join("\n");
  // Un bloc par style : celui qui coupe quelque chose quand un autre type de carte est choisi.
  const blocs = details.split(/^html:where/m).filter((bloc) => bloc.includes('&:not([data-i42-tune*="cards-"])') && !bloc.startsWith("(:scope).i42.i42.i42.i42.i42:is("));
  const decores = blocs.map((bloc) => bloc.match(/data-i42-look="([a-z]+)"/)[1]);
  assert.deepEqual([...new Set(decores)].sort(), Object.keys(LOOKS).filter((cle) => LOOKS[cle].deco).sort());
});
