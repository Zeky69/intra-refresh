// Le texte de « About me » : les signes deviennent une mise en forme, un texte ordinaire ne change pas.
import assert from "node:assert/strict";
import { test } from "node:test";

globalThis.I42 = {};
await import("../../src/cards/rich.js");
const { parse } = globalThis.I42.rich;
const ligne = (texte) => parse(texte)[0].lines[0];

test("un texte ordinaire reste tel quel, même avec des signes isolés", () => {
  for (const texte of ["Bonjour !", "5 * 3 * 2", "2*3*4", "a == b et c == d", "~ 20 ans", "#42born2code", "snake*case", "**", "****", "[42] (Mulhouse)", "x ** y"]) assert.deepEqual(parse(texte), [{ kind: "text", lines: [[texte]] }], texte);
  assert.deepEqual(parse("un\n\ndeux"), [{ kind: "text", lines: [["un"], [], ["deux"]] }], "les lignes vides restent");
});

test("les signes, seuls, à la suite ou l'un dans l'autre", () => {
  assert.deepEqual(ligne("**gras** et *penché*"), [["strong", ["gras"]], " et ", ["em", ["penché"]]]);
  assert.deepEqual(ligne("~~non~~ ==oui=="), [["s", ["non"]], " ", ["mark", ["oui"]]]);
  assert.deepEqual(ligne("***les deux***"), [["strong", [["em", ["les deux"]]]]]);
  assert.deepEqual(ligne("**gras et *penché* dedans**"), [["strong", ["gras et ", ["em", ["penché"]], " dedans"]]]);
});

test("titres et listes, une ligne à la fois", () => {
  assert.deepEqual(parse("# Moi\nSalut\n- un\n- **deux**\n## Fin").map(({ kind, lines }) => [kind, lines.length]), [["title", 1], ["text", 1], ["list", 2], ["small", 1]]);
});

test("un lien ne mène qu'à une adresse du web", () => {
  assert.deepEqual(ligne("[site](https://exemple.invalid/a)"), [["a", ["site"], "https://exemple.invalid/a"]]);
  for (const url of ["javascript:alert(1)", "data:text/html,x", "https://moi:secret@exemple.invalid", "//exemple.invalid"]) assert.ok(ligne(`[x](${url})`).every((morceau) => typeof morceau === "string"), url);
});

test("un long texte plein de signes se lit vite", () => {
  const debut = performance.now();
  for (const signe of ["*", "**", "==", "~~", "[", "[a](https://"]) parse(signe.repeat(600).slice(0, 600)), parse(`${signe}a `.repeat(300).slice(0, 600));
  assert.ok(performance.now() - debut < 300, `${performance.now() - debut} ms`);
});
