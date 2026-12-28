import assert from "node:assert/strict";
import { test } from "node:test";
import { LANGS } from "../../../server/src/langues/index.js";
import { home } from "../../../server/src/pages/accueil.js";

test("le site montre l'accueil et le profil comme deux pages, dans chaque langue", () => {
  const vus = new Set();
  for (const lang of LANGS) {
    const page = home(lang);
    const section = page.slice(page.indexOf('id="customize"'), page.indexOf('class="night"'));
    const titres = [...section.matchAll(/<h3>([^<]+)<\/h3>/g)].map(([, titre]) => titre);
    assert.equal(titres.length, 2, lang);
    assert.notEqual(titres[0], titres[1], lang);
    assert.doesNotMatch(section, /undefined/, lang);
    assert.match(section, /class="board"[\s\S]*class="showcase" role="img" aria-label="[^"]+"/, lang);
    vus.add(titres.join());
  }
  assert.equal(vus.size, LANGS.length);
});
