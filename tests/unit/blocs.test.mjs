// Chrome ne garantit pas l'ordre entre deux blocs de scripts : chaque page doit en recevoir un seul, complet.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { contentScripts, packs } from "../../scripts/manifeste.mjs";

const { content_scripts: blocs } = JSON.parse(readFileSync(new URL("../../manifest.json", import.meta.url), "utf8"));
const convient = (motif, adresse) => new RegExp(`^${motif.replace(/[.?+^$()|[\]{}\\]/g, "\\$&").replaceAll("*", ".*")}$`).test(adresse);
const recus = (adresse) => blocs.filter(({ matches, exclude_matches: sauf = [] }) =>
  matches.some((motif) => convient(motif, adresse)) && !sauf.some((motif) => convient(motif, adresse)));

test("le manifeste correspond à scripts/manifeste.mjs (sinon : npm run manifeste)", () => {
  assert.deepEqual(blocs, contentScripts());
  for (const [fichier, texte] of Object.entries(packs())) assert.equal(readFileSync(new URL(`../../${fichier}`, import.meta.url), "utf8"), texte, fichier);
});
test("une page de l'intra reçoit un seul bloc, avec le socle en tête", () => {
  for (const site of ["profile", "meta", "projects", "shop", "elearning", "companies", "translate", "un-autre"]) {
    const [bloc, ...autres] = recus(`https://${site}.intra.42.fr/`);
    assert.equal(autres.length, 0, `${site} : plusieurs blocs, leur ordre n'est pas garanti`);
    assert.ok(bloc.js.includes("src/core/dom.js"), `${site} : le socle manque`);
    assert.equal(new Set(bloc.js).size, bloc.js.length, `${site} : un script est cité deux fois`);
  }
});
test("la connexion et l'administration de l'intra ne reçoivent rien", () => {
  for (const site of ["signin", "admin"]) assert.deepEqual(recus(`https://${site}.intra.42.fr/`), []);
});
