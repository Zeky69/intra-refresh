// Topo, Départs, Vinyle, Couture, Pellicule, Holo : les cartes gardent leur place, et rien ne bouge en mouvement réduit.
import assert from "node:assert/strict";
import { LARGE, PROFIL, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const STYLES = ["topo", "departs", "vinyle", "couture", "pellicule", "holo"];
const cartes = (page) => page.locator(".profile-banner, .i42-track, .boxed, .i42-friends").evaluateAll((liste) => liste.map((carte) => {
  const { x, y, width, height } = carte.getBoundingClientRect();
  return [x, y, width, height];
}));

essai("les six styles gardent la disposition d'origine", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL, { taille: LARGE });
  await page.locator(".i42-track:not(.i42-wait)").waitFor();
  const origine = await cartes(page);
  for (const look of STYLES) {
    await stockage.regler("sync", { look });
    await jusqua(() => page.evaluate((voulu) => document.documentElement.dataset.i42Look === voulu, look), `le style « ${look} » arrive`);
    const place = await cartes(page);
    assert.equal(place.length, origine.length);
    place.forEach((carte, i) => carte.forEach((valeur, j) => assert.ok(Math.abs(valeur - origine[i][j]) <= 8, `${look}, carte ${i} : ${origine[i]} puis ${carte}`)));
  }
});

essai("Holo en mouvement réduit : le reflet ne suit pas la souris", { sync: { look: "holo" } }, async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL, { taille: LARGE });
  await page.locator(".i42-track").waitFor();
  await page.mouse.move(200, 300);
  await page.mouse.move(900, 600, { steps: 4 });
  await page.waitForTimeout(200);
  assert.equal(await page.locator(".i42-track").first().evaluate((carte) => carte.style.getPropertyValue("--l-turn")), "");
});
