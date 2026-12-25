// Fonds « espace, formes et code » : chacun se dessine, bouge, laisse passer la souris et s'enlève sans rien laisser.
import assert from "node:assert/strict";
import { ETROIT, PROFIL, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const FONDS = ["nebuleuse", "orbites", "soie", "bulles", "lave", "facettes", "hexagones", "circuit", "grille", "briques"];
const toile = (page) => page.locator("canvas.i42-backdrop");
const etat = (page) => page.evaluate(() => {
  const node = document.querySelector("canvas.i42-backdrop");
  if (!node) return null;
  const { data } = node.getContext("2d").getImageData(0, 0, node.width, node.height);
  let peints = 0, somme = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i]) { peints++; somme = (somme * 31 + data[i] + data[i - 1] + i) % 1e9; }
  return {
    fond: document.documentElement.dataset.i42Fx, peints: peints / (node.width * node.height), somme,
    touche: [[40, 500], [innerWidth / 2, innerHeight / 2], [innerWidth - 5, innerHeight - 5]].some(([x, y]) => document.elementsFromPoint(x, y).includes(node)),
    glisse: document.documentElement.scrollWidth > innerWidth,
  };
});
const dessine = (page, fond) => jusqua(async () => { const e = await etat(page); return e?.fond === `bg-${fond}` && e.peints > 0.01 && e; }, `${fond} est dessiné`);

essai("chaque fond se dessine, bouge et s'enlève", { sync: { theme: "dark" } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-logtime").waitFor();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.mouse.move(40, 500);
  for (const fond of FONDS) {
    await stockage.regler("sync", { fx: { bg: fond } });
    const vu = await dessine(page, fond);
    assert.equal(await toile(page).count(), 1, `${fond} : une seule toile`);
    assert.equal(vu.touche, false, `${fond} : ne prend pas la souris`);
    await jusqua(async () => (await etat(page)).somme !== vu.somme, `${fond} bouge`);
  }
  await stockage.regler("sync", { fx: {} });
  await toile(page).waitFor({ state: "detached" });
});

essai("mouvement réduit, en clair et sur téléphone : une image fixe, déjà complète", { sync: { theme: "light" } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize(ETROIT);
  for (const fond of FONDS) {
    await stockage.regler("sync", { fx: { bg: fond } });
    const avant = await dessine(page, fond);
    await page.waitForTimeout(120);
    const apres = await etat(page);
    assert.equal(apres.somme, avant.somme, `${fond} ne bouge pas`);
    assert.equal(apres.glisse, false, `${fond} : pas de défilement horizontal`);
  }
});
