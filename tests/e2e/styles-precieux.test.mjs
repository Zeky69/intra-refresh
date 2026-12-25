// Velours, Vitrail, Cosmos, Cuivre, Coalition : chaque style se pose en sombre et en clair, laisse les cartes à leur place et la souris libre, puis s'enlève.
import assert from "node:assert/strict";
import { ETROIT, LARGE, PROFIL, debord, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const STYLES = ["velours", "vitrail", "cosmos", "cuivre", "coalition"];
const etat = (page) => page.evaluate(() => {
  const racine = document.documentElement, carte = document.querySelector(".i42-track"), cadre = getComputedStyle(carte, "::after"), titre = getComputedStyle(carte.querySelector(".i42-title"));
  return {
    look: racine.dataset.i42Look ?? "", clair: racine.classList.contains("i42-light"), page: getComputedStyle(racine).backgroundImage, police: titre.fontFamily,
    carte: getComputedStyle(carte).backgroundImage, cadre: cadre.content, souris: cadre.pointerEvents,
    // Le bas d'une carte (::after, calque de la page) ne reçoit jamais la souris à la place de la page.
    calque: getComputedStyle(document.body, "::before").content === "none" || getComputedStyle(document.body, "::before").pointerEvents === "none",
    places: [...document.querySelectorAll(".profile-banner, .i42-track, .boxed, .i42-friends")].map((noeud) => { const { x, y, width, height } = noeud.getBoundingClientRect(); return [x, y, width, height]; }),
  };
});

essai("les cinq styles, sombres et clairs, gardent la disposition d'origine et s'enlèvent", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL, { taille: LARGE });
  await page.locator(".i42-track:not(.i42-wait)").waitFor();
  const origine = await etat(page);
  const vus = new Set();
  for (const look of STYLES) for (const shade of ["", "light"]) {
    await stockage.regler("sync", { look, shade });
    await jusqua(async () => { const e = await etat(page); return e.look === look && e.clair === (shade === "light"); }, `« ${look} » ${shade || "sombre"} arrive`);
    const vu = await etat(page);
    assert.ok(vu.page !== "none" && vu.carte !== "none", `${look} : un fond de page et une matière de carte`);
    assert.equal(vu.cadre, '""', `${look} : la carte a son cadre`);
    assert.ok(vu.souris === "none" && vu.calque, `${look} : les décors laissent passer la souris`);
    vus.add(vu.page).add(vu.carte);
    vu.places.forEach((carte, i) => carte.forEach((valeur, j) => assert.ok(Math.abs(valeur - origine.places[i][j]) <= 8, `${look}, carte ${i} : ${origine.places[i]} puis ${carte}`)));
    assert.ok(await debord(page) <= 0, `${look} : pas de défilement horizontal`);
  }
  assert.equal(vus.size, STYLES.length * 4, "dix fonds et dix matières différents");
  await page.setViewportSize(ETROIT);
  for (const look of STYLES) {
    await stockage.regler("sync", { look, shade: "" });
    await jusqua(async () => (await etat(page)).look === look, `« ${look} » sur un téléphone`);
    assert.ok(await debord(page) <= 0, `${look} : pas de défilement horizontal sur un téléphone`);
  }
  await page.setViewportSize(LARGE);
  await stockage.regler("sync", { look: "", shade: "" });
  await jusqua(async () => (await etat(page)).look === origine.look, "le style d'origine revient");
  const fin = await etat(page);
  assert.deepEqual([fin.page, fin.carte, fin.cadre, fin.police], [origine.page, origine.carte, origine.cadre, origine.police]);
});

essai("les jours du calendrier suivent le temps passé, et l'étiquette sort du fanion", { sync: { look: "coalition" } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL, { taille: LARGE });
  const jours = page.locator(".i42-days .on:not(.today)");
  await jours.first().waitFor();
  for (const look of STYLES) {
    await stockage.regler("sync", { look });
    await jusqua(async () => (await page.evaluate(() => document.documentElement.dataset.i42Look)) === look, look);
    const fonds = await jours.evaluateAll((liste) => new Set(liste.map((jour) => { const { backgroundImage, backgroundColor } = getComputedStyle(jour); return backgroundImage + backgroundColor; })).size);
    assert.ok(fonds > 1, `${look} : ${fonds} teintes`);
  }
  assert.notEqual(await jours.first().evaluate((jour) => getComputedStyle(jour).clipPath), "none");
  await jours.first().hover();
  assert.equal(await jours.first().evaluate((jour) => getComputedStyle(jour).clipPath), "none");
});
