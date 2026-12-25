// Fonds vivants : chacun se pose derrière la page, ne reçoit pas la souris et s'enlève sans laisser de toile.
import assert from "node:assert/strict";
import { ETROIT, META, PROFIL, PROJETS, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const FONDS = ["courants", "aimant", "niveaux", "ondes", "ciel", "constellation", "neige", "vie", "pluie", "voyage"];
const toile = (page) => page.locator("canvas.i42-backdrop");
// Combien de points de la toile sont peints, sa taille et ce qu'il y a sous la souris au milieu d'une marge.
const etat = (page) => page.evaluate(() => {
  const node = document.querySelector("canvas.i42-backdrop");
  if (!node) return null;
  const { data } = node.getContext("2d").getImageData(0, 0, node.width, node.height);
  let peints = 0, somme = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i]) { peints++; somme = (somme * 31 + data[i] + data[i - 1] + i) % 1e9; }
  const { width, height } = node.getBoundingClientRect();
  return {
    peints, somme, pleine: Math.abs(width - innerWidth) < 1 && Math.abs(height - innerHeight) < 1,
    touche: [[5, 5], [innerWidth / 2, innerHeight / 2], [innerWidth - 5, innerHeight - 5]].some(([x, y]) => document.elementsFromPoint(x, y).includes(node)),
    corps: getComputedStyle(document.body).backgroundColor, derriere: getComputedStyle(node).zIndex, glisse: document.documentElement.scrollWidth > innerWidth,
  };
});

essai("chaque fond se pose, laisse passer la souris et s'enlève", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-logtime").waitFor();
  assert.equal(await toile(page).count(), 0, "rien tant qu'on n'a rien choisi");
  const corps = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  for (const fond of FONDS) {
    await stockage.regler("sync", { fx: { bg: fond } });
    const vu = await jusqua(async () => { const e = await etat(page); return e?.peints > 200 && (await page.evaluate(() => document.documentElement.dataset.i42Fx)) === `bg-${fond}` && e; }, `${fond} est dessiné`);
    assert.equal(await toile(page).count(), 1, `${fond} : une seule toile`);
    assert.ok(vu.pleine && !vu.touche, `${fond} : toute la fenêtre, sans prendre la souris`);
    assert.equal(vu.derriere, "-1");
    assert.equal(vu.corps, "rgba(0, 0, 0, 0)", "le fond de la page ne la cache pas");
  }
  await stockage.regler("sync", { fx: {} });
  await toile(page).waitFor({ state: "detached" });
  assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), corps, "la page redevient comme avant");
});

essai("mouvement réduit : une image fixe, refaite quand la taille ou le thème change", { sync: { fx: { bg: "niveaux" }, theme: "dark" } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await toile(page).waitFor();
  await page.waitForTimeout(500);
  const avant = await etat(page);
  await page.mouse.move(20, 400);
  await page.waitForTimeout(400);
  assert.equal((await etat(page)).somme, avant.somme, "l'image ne bouge pas");
  await stockage.regler("sync", { theme: "light" });
  await jusqua(async () => (await etat(page)).somme !== avant.somme, "les couleurs suivent le thème");
  await page.setViewportSize(ETROIT);
  await jusqua(async () => { const e = await etat(page); return e.pleine && e.peints > 200; }, "redessinée à la nouvelle taille");
  assert.equal((await etat(page)).glisse, false, "pas de défilement horizontal");
});

essai("le fond est aussi sur les projets et les clusters", { sync: { fx: { bg: "pluie" }, look: "ligne" } }, async ({ ouvrir }) => {
  for (const adresse of [`${PROJETS}/`, `${META}/clusters`]) {
    const page = await ouvrir(adresse);
    await jusqua(async () => (await etat(page))?.peints > 200, `dessiné sur ${adresse}`);
  }
});
