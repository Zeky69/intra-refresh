// Le site suit la version du Chrome Web Store : un seul choix quand elle est à jour, deux quand GitHub est en avance.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { LANGS, textsOf } from "../../../server/src/langues/index.js";
import { home } from "../../../server/src/pages/accueil.js";
import { older } from "../../../server/src/store.js";
import { bench } from "./banc.mjs";

const until = async (check) => {
  for (let i = 0; i < 100; i += 1) { if (await check()) return true; await new Promise((done) => { setTimeout(done, 30); }); }
  return false;
};
// Un faux Google et un faux GitHub, qui annoncent les versions données.
async function shops(t, { store, github }) {
  const asked = [];
  const server = createServer((request, response) => {
    asked.push(request.url);
    if (request.url.startsWith("/store")) return response.end(store ? `<gupdate server="prod"><app status="ok"><updatecheck codebase="https://x/a.crx" size="1" status="ok" version="${store}"/></app></gupdate>` : "<gupdate/>");
    if (request.url.endsWith("/latest")) return response.end(JSON.stringify({ tag_name: `v${github}`, assets: [] }));
    return response.end("[]");
  });
  await new Promise((done) => { server.listen(0, "127.0.0.1", done); });
  t.after(() => { server.closeAllConnections(); server.close(); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const b = await bench(t, { GITHUB_REPO: "essai/essai", GITHUB_API: base, STORE_API: `${base}/store` });
  await b.start();
  return { b, asked };
}

test("comparer deux versions : par nombre, et sans retard annoncé quand on ne sait pas", () => {
  assert.equal(older("2.6.0", "2.9.2"), true);
  assert.equal(older("2.9.2", "2.10.0"), true);
  assert.equal(older("2.9", "2.9.0"), false);
  assert.equal(older("3.0.0", "2.9.9"), false);
  assert.equal(older("", "2.9.2"), false);
  assert.equal(older("2.9.2", ""), false);
});

test("Store en retard : la page donne le choix, avec les deux numéros", async (t) => {
  const { b, asked } = await shops(t, { store: "2.6.0", github: "7.8.9" });
  const page = async () => (await b.call("GET", "/fr")).body;
  assert.ok(await until(async () => (await page()).includes('class="versions"')));
  const html = await page();
  for (const text of ["<strong>v2.6.0</strong>", "<strong>v7.8.9</strong>", "Avoir la v7.8.9 maintenant", 'href="/download"', "chrome://extensions"]) assert.ok(html.includes(text), text);
  const { version, store } = (await b.call("GET", "/api/update")).body;
  assert.deepEqual([version, store], ["7.8.9", "2.6.0"], "l'extension reçoit les deux numéros");
  assert.ok(asked.some((url) => url.startsWith("/store?") && url.includes("kghacgoengjdfhnpkjieeemmeelpokjl")));
});

test("Store à jour : la page ne parle que du Store", async (t) => {
  const { b, asked } = await shops(t, { store: "7.8.9", github: "7.8.9" });
  assert.ok(await until(async () => asked.length >= 2 && (await b.call("GET", "/fr")).body.includes("v7.8.9")));
  const { body } = await b.call("GET", "/fr");
  assert.ok(!/class="versions"|class="get second"|href="\/download"|chrome:\/\/extensions/.test(body));
});

test("Google ne répond rien d'utile : la page reste celle du Store", async (t) => {
  const { b } = await shops(t, { store: "", github: "7.8.9" });
  assert.ok(await until(() => b.log.includes("Chrome Web Store : nouvel essai")));
  assert.ok(!(await b.call("GET", "/fr")).body.includes('class="versions"'));
});

test("les sept langues ont tous les textes du choix", () => {
  const shape = (value) => (Array.isArray(value) ? value.map(shape) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([key, one]) => [key, shape(one)])) : typeof value);
  for (const lang of LANGS) {
    assert.deepEqual(shape(textsOf(lang).latest), shape(textsOf("en").latest), lang);
    const html = home(lang, "2.9.2", "", {}, "2.6.0");
    assert.ok(html.includes("v2.9.2") && !html.includes("{v}") && !html.includes("undefined"), lang);
  }
});

test("Firefox : le bouton et les étapes mènent à la fiche de Mozilla, dans chaque langue", () => {
  for (const lang of LANGS) {
    const html = home(lang, "2.9.2", "", {}, "2.9.2");
    const steps = html.slice(html.indexOf('class="for-firefox"'), html.indexOf('id="privacy"'));
    assert.ok(html.includes('data-firefox="https://addons.mozilla.org/firefox/addon/intra-refresh/"'), lang);
    assert.ok(steps.includes('href="https://addons.mozilla.org/firefox/addon/intra-refresh/"'), lang);
    assert.equal(steps.match(/<li>/g).length, 3, lang);
    assert.ok(!/about:debugging|\/download\/firefox|undefined/.test(html), lang);
  }
});
