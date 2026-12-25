// Page personnalisée sur téléphone : la bannière se montre en entier, quelle que soit sa version, et ne passe pas sous les cartes.
import assert from "node:assert/strict";
import { ETROIT, PROFIL, debord, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur({ taille: ETROIT });
const PHOTO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"/>')}`;

const mesure = (page) => page.evaluate(() => {
  const carte = document.querySelector('[data-i42-card="banner"]').getBoundingClientRect();
  const suivante = document.querySelector('[data-i42-card="logtime"]').getBoundingClientRect();
  const coupes = [...document.querySelectorAll(".profile-banner *")].filter((noeud) => {
    const b = noeud.getBoundingClientRect();
    return b.width && b.height && noeud.childElementCount === 0 && noeud.textContent.trim() && !noeud.closest("option, [hidden]") && (b.bottom > carte.bottom + 1 || b.top < carte.top - 1 || b.right > carte.right + 1);
  });
  return { dessous: suivante.top - carte.bottom, coupes: coupes.map((noeud) => noeud.textContent.trim()) };
});

for (const s of [undefined, "cover", "center", "poster", "slim"]) {
  essai(`téléphone, bannière « ${s ?? "d'origine"} » : rien de coupé, rien de recouvert`, { sync: { "board-home": [{ id: "banner", x: 0, y: 0, w: 24, h: 20, ...(s && { s }) }, { id: "logtime", x: 0, y: 20, w: 12, h: 29 }] } }, async ({ ouvrir }) => {
    const page = await ouvrir(PROFIL);
    await page.locator('[data-i42-card="logtime"]').waitFor();
    // La photo du téléphone arrive après le reste.
    await page.evaluate((src) => {
      const banniere = document.querySelector(".profile-banner");
      const photo = banniere.parentElement.querySelector(".profile-mobile-image") ?? document.createElement("img");
      photo.className = "profile-mobile-image visible-xxs";
      banniere.before(photo);
      photo.src = src;
    }, PHOTO);
    await jusqua(async () => { const m = await mesure(page); return m.dessous >= 0 && !m.coupes.length; }, "la bannière tient en entier dans sa carte");
    assert.equal(await debord(page), 0);
  });
}
