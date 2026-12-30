// Carte « Shortcuts » : l'icône de 42 pour ses pages, l'icône des autres sites, et la lettre quand il n'y a rien.
import assert from "node:assert/strict";
import { PROFIL, jusqua, navigateur } from "./lib/index.mjs";
const { essai } = navigateur();
const LIENS = [["Slots", "https://profile.intra.42.fr/slots"], ["Clusters", "https://meta.intra.42.fr/clusters"], ["GitHub", "https://github.com/moi"], ["Phare", "https://phare.exemple.com/"], ["Récent", "https://recent.exemple.com/page"]];
const carte = (s, o = {}) => ({ sync: { "board-home": [{ id: "links-a1", x: 0, y: 0, w: 12, h: 24, s, o: { links: LIENS, ...o } }] } });
const icones = (page) => page.locator(".w-links a > i").evaluateAll((liste) => liste.map((n) => (n.querySelector(".i42-glyph") ? "icône" : n.querySelector("img") ? n.querySelector("img").src : n.textContent)));

for (const s of ["tiles", "list", "chips"]) essai(`raccourcis « ${s} »`, carte(s), async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await jusqua(async () => String(await icones(page)) === "icône,icône,https://github.com/favicon.svg,P,https://recent.exemple.com/icon.svg", "les icônes");
  const [slots, clusters] = await page.locator(".w-links a > i .i42-glyph").evaluateAll((liste) => liste.map((n) => n.dataset.glyph));
  assert.notEqual(slots, clusters);
  assert.equal(clusters, await page.locator(".i42-nav-icon").first().getAttribute("data-glyph"), "la même icône que dans le menu");
  assert.ok(await page.locator(".w-links a").evaluateAll((liste) => liste.every((n) => n.scrollWidth <= n.clientWidth)));
});
essai("l'option éteinte : seulement les lettres, et rien n'est demandé aux sites", carte("tiles", { icons: false }), async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".w-links a").first().waitFor();
  await page.waitForTimeout(400);
  assert.deepEqual(await icones(page), ["S", "C", "G", "P", "R"]);
});
