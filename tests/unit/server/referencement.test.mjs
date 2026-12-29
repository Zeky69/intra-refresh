// Ce que lisent les moteurs de recherche : un titre et une description propres à chaque langue, les données de l'extension, le plan du site.
import assert from "node:assert/strict";
import { test } from "node:test";
import { LANGS } from "../../../server/src/langues/index.js";
import { home } from "../../../server/src/pages/accueil.js";
import { bench } from "./banc.mjs";

const SITE = "https://exemple.test";
const un = (page, motif) => { const vus = [...page.matchAll(motif)]; assert.equal(vus.length, 1, String(motif)); return vus[0][1]; };

test("chaque langue a son titre, sa description et un seul h1 au nom de l'extension", () => {
  const vus = new Set();
  for (const lang of LANGS) {
    const page = home(lang, "9.8.7", SITE);
    const titre = un(page, /<title>([^<]+)<\/title>/g), texte = un(page, /<meta name="description" content="([^"]+)"/g);
    assert.match(titre, /^42 Intra Refresh/, lang);
    assert.ok(titre.replace(/&#39;/g, "'").length <= 60, `${lang} : titre coupé dans les résultats`);
    assert.ok(texte.replace(/&#39;/g, "'").length <= 160, `${lang} : description coupée dans les résultats`);
    assert.equal(un(page, /<h1>([^<]+)<\/h1>/g), "42 Intra Refresh");
    assert.equal(un(page, /<link rel="canonical" href="([^"]+)"/g), `${SITE}/${lang}`);
    assert.equal([...page.matchAll(/hreflang="[^"]+" href="https:/g)].length, LANGS.length + 1);
    vus.add(titre).add(texte);
  }
  assert.equal(vus.size, LANGS.length * 2);
});

test("les données de l'extension sont lisibles et vraies : gratuite, bonne version, aucune note", () => {
  for (const lang of LANGS) {
    const data = JSON.parse(un(home(lang, "9.8.7", SITE), /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g));
    assert.deepEqual([data["@type"], data.name, data.softwareVersion, data.url, data.offers.price], ["SoftwareApplication", "42 Intra Refresh", "9.8.7", `${SITE}/${lang}`, 0]);
    assert.ok(!("aggregateRating" in data) && !("review" in data));
  }
});

test("robots.txt ouvre le site et mène au plan, qui liste chaque langue", async (t) => {
  const b = await bench(t);
  await b.start();
  const robots = await b.call("GET", "/robots.txt"), plan = await b.call("GET", "/sitemap.xml");
  assert.deepEqual([robots.status, plan.status], [200, 200]);
  assert.match(robots.body, /^User-agent: \*/);
  assert.doesNotMatch(robots.body, /^Disallow: \/(?:style)?$/m, "ni tout le site, ni /style, dont la balise noindex doit être lue");
  const adresse = robots.body.match(/^Sitemap: (.+)\/sitemap\.xml$/m)[1];
  assert.deepEqual([...plan.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url), LANGS.map((lang) => `${adresse}/${lang}`));
  for (const lang of LANGS) assert.equal((await b.call("GET", `/${lang}`)).status, 200, lang);
});
