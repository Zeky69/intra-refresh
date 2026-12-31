// Ce que lisent les moteurs de recherche : un titre et une description propres à chaque langue, les données de l'extension, le plan du site.
import assert from "node:assert/strict";
import { test } from "node:test";
import { LANGS } from "../../../server/src/langues/index.js";
import { INDEX_KEY, KEY_PATH } from "../../../server/src/moteurs.js";
import { OPENINGS } from "../../../server/src/arrivees.js";
import { filled, findGuide, GUIDE_LANGS, guideOf, IDS, pathOf } from "../../../server/src/guides/index.js";
import { home } from "../../../server/src/pages/accueil.js";
import { guidePage } from "../../../server/src/pages/guide.js";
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
    const data = JSON.parse(un(home(lang, "9.8.7", SITE), /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))["@graph"].find((one) => one["@type"] === "SoftwareApplication");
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
  assert.deepEqual([...plan.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url), [...LANGS.map((lang) => `/${lang}`), ...IDS.flatMap((id) => GUIDE_LANGS.map((lang) => pathOf(lang, id)))].map((path) => adresse + path));
  for (const lang of LANGS) assert.equal((await b.call("GET", `/${lang}`)).status, 200, lang);
});

test("chaque guide existe dans chaque langue de guides, avec ses propres textes et des liens qui mènent quelque part", () => {
  const vus = new Set();
  for (const lang of GUIDE_LANGS) {
    assert.deepEqual(IDS.filter((id) => !guideOf(lang, id)), [], lang);
    for (const id of IDS) {
      const page = guidePage(lang, id, SITE), ou = `${lang} ${id}`;
      const titre = un(page, /<title>([^<]+)<\/title>/g).replace(/&#39;/g, "'"), texte = un(page, /<meta name="description" content="([^"]+)"/g).replace(/&#39;/g, "'");
      assert.ok(titre.length <= 60, `${ou} : titre coupé (${titre.length})`);
      assert.ok(texte.length <= 160, `${ou} : description coupée (${texte.length})`);
      un(page, /<h1>([^<]+)<\/h1>/g);
      assert.equal(un(page, /<link rel="canonical" href="([^"]+)"/g), SITE + pathOf(lang, id));
      assert.deepEqual(findGuide(pathOf(lang, id)), { lang, id });
      assert.doesNotMatch(page, /undefined|\{n\}|href="@/, ou);
      JSON.parse(un(page, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g));
      for (const [, path] of page.matchAll(/href="(\/[a-z]{2}(?:\/[^"#]+)?)(?:#[^"]*)?"/g)) assert.ok(LANGS.includes(path.slice(1)) || findGuide(path), `${ou} : ${path}`);
      vus.add(titre).add(texte);
    }
    for (const id of IDS) assert.ok(home(lang, "", SITE).includes(`href="${pathOf(lang, id)}"`), `l'accueil mène à ${id}`);
  }
  assert.equal(vus.size, IDS.length * GUIDE_LANGS.length * 2);
  assert.equal(filled("fr", 'href="@home"'), 'href="/fr"');
});

test("les guides, la clé IndexNow et les adresses finies par « / » répondent", async (t) => {
  const b = await bench(t);
  await b.start();
  for (const lang of GUIDE_LANGS) for (const id of IDS) assert.equal((await b.call("GET", pathOf(lang, id))).status, 200);
  const cle = await b.call("GET", KEY_PATH);
  assert.deepEqual([cle.status, cle.body], [200, INDEX_KEY]);
  for (const path of ["/fr", pathOf("fr", "v3")]) {
    const { status, headers } = await b.call("GET", `${path}/`);
    assert.equal(status, 301);
    assert.ok(headers.location.endsWith(path));
  }
  for (const path of ["/fr/rien", "/es/logtime-42", "/xx/"]) assert.equal((await b.call("GET", path)).status, 404, path);
});

test("la vidéo d'une arrivée se lit en entier ou par morceaux, et n'est jamais chargée d'avance", async (t) => {
  const b = await bench(t);
  await b.start();
  const lire = (range) => b.call("GET", "/video/sakura.mp4", { headers: range ? { range } : {} });
  const toute = await lire(), debut = await lire("bytes=0-1"), fin = await lire("bytes=-5"), trop = await lire("bytes=999999999-");
  assert.deepEqual([toute.status, toute.headers["content-type"], toute.headers["accept-ranges"]], [200, "video/mp4", "bytes"]);
  const taille = debut.headers["content-range"].split("/")[1];
  assert.deepEqual([debut.status, debut.headers["content-range"]], [206, `bytes 0-1/${taille}`]);
  assert.deepEqual([fin.status, fin.headers["content-range"]], [206, `bytes ${taille - 5}-${taille - 1}/${taille}`]);
  assert.equal(trop.status, 416);
  assert.match(toute.headers["content-security-policy"], /media-src 'self'/);
  for (const lang of LANGS) {
    const page = home(lang);
    assert.match(page, /<video [^>]*preload="none" muted playsinline hidden aria-label="[^"]+"/, lang);
    const choix = [...page.matchAll(/data-id="(\w+)" data-color="#[\da-f]{6}" data-mark="[\da-f]{8}" data-place='([^']+)' aria-pressed="false"><img src="\/video\/(\w+)\.webp"[^>]*><b>([^<]+)</g)];
    assert.deepEqual(choix.map(([, id]) => id).sort(), [...OPENINGS].sort(), lang);
    for (const [, id, place, image, nom] of choix) { assert.equal(id, image); assert.notEqual(nom, "undefined"); assert.deepEqual(Object.keys(JSON.parse(place)), ["cover", "photo", "pose"]); }
  }
});

test("les vraies arrivées : le code de l'extension, un paquet par thème, avec leur image et leur vidéo de secours", async (t) => {
  const b = await bench(t);
  await b.start();
  assert.ok(OPENINGS.length >= 6);
  for (const id of ["moteur", ...OPENINGS]) {
    const { status, headers, body } = await b.call("GET", `/arrivees/${id}.js`);
    assert.deepEqual([status, headers["content-type"]], [200, "text/javascript; charset=utf-8"], id);
    new Function(body); // se lit sans erreur
    if (id !== "moteur") {
      assert.ok(body.includes(`I42.signature.add("${id}"`), id);
      for (const path of [`/arrivees/${id}.webp`, `/video/${id}.webp`, `/video/${id}.mp4`]) assert.equal((await b.call("HEAD", path)).status, 200, path);
    }
  }
  const petit = await b.call("HEAD", "/arrivees/moteur.js", { headers: { "accept-encoding": "gzip, br" } });
  assert.deepEqual([petit.headers["content-encoding"], petit.headers.vary], ["gzip", "Accept-Encoding"]);
  assert.equal((await b.call("GET", "/arrivees/manga-planches.json")).status, 200);
  assert.equal((await b.call("GET", "/arrivees.js")).status, 200);
  assert.match(petit.headers["content-security-policy"], /connect-src 'self'/);
  for (const path of ["/arrivees/oni.js", "/arrivees/toString.js", "/arrivees/engine.js", "/arrivees/../server.js", "/arrivees/moteur.json"]) assert.equal((await b.call("GET", path)).status, 404, path);
});
