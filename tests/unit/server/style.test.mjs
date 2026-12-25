// La page d'un style partagé : une par langue, hors des moteurs de recherche, et le site ne reçoit pas le style.
import assert from "node:assert/strict";
import { test } from "node:test";
import { LANGS, textsOf } from "../../../server/src/langues/index.js";
import { stylePage } from "../../../server/src/pages/style.js";
import { bench } from "./banc.mjs";

test("chaque langue a tous les textes de la page", () => {
  const shape = (texts) => Object.entries(texts).map(([key, value]) => [key, Array.isArray(value) ? value.length : typeof value]);
  for (const lang of LANGS) {
    assert.deepEqual(shape(textsOf(lang).style), shape(textsOf("fr").style), lang);
    const html = stylePage(lang);
    assert.match(html, new RegExp(`<html lang="${lang}">`));
    assert.match(html, /<main id="i42-style">/, "l'extension y pose l'aperçu");
    assert.match(html, /<meta name="robots" content="noindex">/);
    assert.doesNotMatch(html, /undefined|\[object/);
    for (const code of LANGS) assert.ok(html.includes(`href="/style/${code}"`), `${lang} : lien vers ${code}`);
  }
  assert.equal(new Set(LANGS.map((lang) => textsOf(lang).style.title)).size, LANGS.length);
});

test("GET /style suit la langue du navigateur, /style/xx la langue demandée", async (t) => {
  const b = await bench(t);
  await b.start();
  const german = await b.call("GET", "/style", { headers: { "accept-language": "de-AT,en;q=0.5" } });
  assert.equal(german.status, 200);
  assert.match(german.body, /<html lang="de">/);
  assert.equal(german.headers.vary, "Accept-Language");
  assert.equal(german.headers["x-robots-tag"], "noindex");
  assert.match(german.headers["content-security-policy"], /default-src 'none'/);
  assert.match((await b.call("GET", "/style/tr", { headers: { "accept-language": "de" } })).body, /<html lang="tr">/);
  for (const path of ["/style/xx", "/style/", "/styles"]) assert.equal((await b.call("GET", path)).status, 404, path);
  assert.equal((await b.call("POST", "/style")).status, 404);
  const script = await b.call("GET", "/style.js");
  assert.equal(script.headers["content-type"], "text/javascript; charset=utf-8");
  assert.doesNotMatch(script.body, /fetch|XMLHttpRequest|sendBeacon|search/, "le style reste dans l'adresse");
});
