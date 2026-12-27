// Vitesse : une décoration ne réveille pas la page sans raison, et ce qui doit être repeint avance au rythme commun (core/pace.js).
import assert from "node:assert/strict";
import { PROFIL, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const BANNIERE = [{ id: "banner", s: "cover", x: 0, y: 0, w: 24, h: 26 }];
const horloge = (edge) => ({ "board-home": [...BANNIERE, { id: "clock-a1", x: 0, y: 26, w: 24, h: 10, o: { edge } }] });
const ouvrirAnime = async (ouvrir, adresse = PROFIL) => {
  const page = await ouvrir(adresse);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  return page;
};
// Combien de fois par seconde la page recalcule ses styles, une fois posée.
async function reveils(page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  const lire = async () => (await cdp.send("Performance.getMetrics")).metrics.find(({ name }) => name === "RecalcStyleCount").value;
  const avant = await lire();
  await page.waitForTimeout(1500);
  const total = (await lire()) - avant;
  await cdp.detach();
  return total / 1.5;
}
const calme = (page, max, quoi) => jusqua(async () => (await reveils(page)) <= max, `${quoi} : ${max} réveils par seconde au plus`, 15000);
// L'heure et l'état de chaque animation en cours, sans les fondus d'arrivée déjà finis.
const animations = (page, ou = ".i42-cover") => page.evaluate((sel) => document.getAnimations().filter((a) => a.effect?.target?.closest(sel) && a.playState !== "finished")
  .map((a) => ({ nom: a.animationName, etat: a.playState, heure: Number(a.currentTime) })), ou);

for (const [nom, reglages] of [["Code rain", { fx: { cover: "matrice" } }], ["Ocean", { fx: { cover: "ocean" } }], ["bord Fire", horloge("feu")], ["bord Stars", horloge("etoiles")]]) {
  essai(`${nom} : tout glisse sans réveiller la page`, { sync: { seeOthers: false, "board-home": BANNIERE, ...reglages } }, async ({ ouvrir }) => {
    const page = await ouvrirAnime(ouvrir);
    const ou = reglages.fx ? ".i42-cover" : ".i42-edge";
    await jusqua(async () => (await animations(page, ou)).filter(({ etat }) => etat === "running").length >= 5, "ça bouge");
    await calme(page, 6, nom);
    assert.ok((await animations(page, ou)).filter(({ etat }) => etat === "running").length >= 5, "et ça bouge encore");
  });
}

essai("ce qui doit être repeint avance avec la boucle commune, et s'arrête une fois figé ou hors de l'écran", { sync: { seeOthers: false, fx: { cover: "circuit" }, "board-home": BANNIERE } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrirAnime(ouvrir);
  const tenues = async () => (await animations(page)).filter(({ etat }) => etat === "paused");
  await jusqua(async () => (await tenues()).length > 3, "la boucle les a prises");
  const heure = async () => (await tenues())[0].heure;
  const avance = async () => { const avant = await heure(); await page.waitForTimeout(400); return (await heure()) - avant; };
  await jusqua(async () => (await avance()) > 100, "elles avancent");
  // Hors de l'écran : plus rien ne bouge, puis tout repart au retour.
  await page.evaluate(() => { document.body.style.minHeight = "6000px"; scrollTo(0, 4000); for (const n of document.querySelectorAll("*")) if (n.scrollHeight > n.clientHeight + 2000) n.scrollTop = 4000; });
  await jusqua(() => page.evaluate(() => document.querySelector(".profile-banner").closest("[data-i42-away]") !== null), "la bannière est notée hors de l'écran");
  await jusqua(async () => (await avance()) === 0, "elles s'arrêtent");
  await page.evaluate(() => { scrollTo(0, 0); for (const n of document.querySelectorAll("*")) if (n.scrollTop) n.scrollTop = 0; });
  await jusqua(async () => (await avance()) > 100, "elles repartent");
  // Figée : aucune animation ne survit, même celles que la boucle tenait.
  await stockage.regler("sync", { fx: { cover: "circuit", coverStill: true } });
  await jusqua(async () => (await animations(page)).length === 0, "figée");
  await page.waitForTimeout(400);
  assert.equal((await animations(page)).length, 0, "aucune ne revient");
});
