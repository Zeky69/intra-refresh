// Fonds vivants « nature » : chacun se dessine et bouge, ne prend pas la souris, laisse le texte lisible et s'enlève sans laisser de toile.
import assert from "node:assert/strict";
import { PROFIL, PROJETS, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const FONDS = ["saisons", "averse", "orage", "brume", "aurore", "lucioles", "petales", "feuilles", "poissons"];
// La toile : points peints, empreinte, place ; et la plus petite clarté de contraste entre le texte discret et ce qui est peint (un point sur 97).
// Avec « carte » (0 à 1), on regarde à travers une carte transparente à ce point : c'est sa couleur, mêlée à la toile, qui est sous le texte.
const etat = (page, { limite = 4.3, carte = 0 } = {}) => page.evaluate(({ limite, carte }) => {
  const node = document.querySelector("canvas.i42-backdrop");
  if (!node) return null;
  const { data } = node.getContext("2d").getImageData(0, 0, node.width, node.height);
  const essai = document.createElement("canvas").getContext("2d");
  const rgb = (nom) => { const i = document.createElement("i"); i.style.color = `color-mix(in srgb, var(--i-${nom}) 100%, transparent)`; document.body.append(i); essai.fillStyle = getComputedStyle(i).color; i.remove(); essai.clearRect(0, 0, 1, 1); essai.fillRect(0, 0, 1, 1); return [...essai.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  const clarte = (c) => { const [r, g, b] = c.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const [fond, texte, face] = [rgb("bg"), clarte(rgb("soft")), rgb("card")];
  let peints = 0, somme = 0, vus = 0, genants = 0;
  for (let i = 0; i < data.length; i += 4 * 97) {
    vus++;
    if (!data[i + 3]) continue;
    peints++;
    somme = (somme * 31 + data[i] + data[i + 1] * 3 + i) % 1e9;
    const toile = fond.map((v, k) => v + ((data[i + k] - v) * data[i + 3]) / 255);
    const l = clarte(carte ? face.map((v, k) => v + (toile[k] - v) * carte) : toile), [haut, bas] = l > texte ? [l, texte] : [texte, l];
    if ((haut + 0.05) / (bas + 0.05) < limite) genants++;
  }
  const { width, height } = node.getBoundingClientRect();
  return { peints, somme, genants: genants / vus, toiles: document.querySelectorAll("canvas.i42-backdrop").length, pleine: Math.abs(width - innerWidth) < 1 && Math.abs(height - innerHeight) < 1,
    touche: [[5, 5], [innerWidth / 2, innerHeight / 2], [innerWidth - 5, innerHeight - 5]].some(([x, y]) => document.elementsFromPoint(x, y).includes(node)), glisse: document.documentElement.scrollWidth > innerWidth };
}, { limite, carte });

essai("chaque fond se pose, bouge, reste lisible et s'enlève", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-logtime").waitFor();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  for (const theme of ["dark", "light"]) for (const bg of FONDS) {
    await stockage.regler("sync", { theme, fx: { bg, seeCards: 50 } });
    const vu = await jusqua(async () => { const e = await etat(page, { limite: 4, carte: 0.5 }); return e?.peints > 20 && (await page.evaluate(() => document.documentElement.dataset.i42Fx)) === `bg-${bg}` && e; }, `${bg} est dessiné`);
    assert.ok(vu.toiles === 1 && vu.pleine && !vu.touche && !vu.glisse, `${bg} : une toile sur toute la fenêtre, sans prendre la souris`);
    assert.ok(vu.genants < 0.02, `${bg} ${theme} : ${(vu.genants * 100).toFixed(2)} % de points gênent la lecture à travers une carte`);
    if (theme === "dark") await jusqua(async () => (await etat(page)).somme !== vu.somme, `${bg} bouge`);
  }
  await stockage.regler("sync", { fx: {} });
  await page.locator("canvas.i42-backdrop").waitFor({ state: "detached" });
});

essai("ailleurs, le texte est posé sur la toile : elle s'efface davantage", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(`${PROJETS}/`);
  for (const theme of ["dark", "light"]) for (const bg of FONDS) {
    await stockage.regler("sync", { theme, fx: { bg } });
    const vu = await jusqua(async () => { const e = await etat(page); return e?.peints > 20 && (await page.evaluate(() => document.documentElement.dataset.i42Fx)) === `bg-${bg}` && e; }, `${bg} est dessiné`);
    assert.ok(vu.genants < 0.006, `${bg} ${theme} : ${(vu.genants * 100).toFixed(2)} % de points gênent la lecture`);
  }
});

essai("les cartes ne deviennent transparentes qu'avec un fond choisi", { sync: { fx: { bg: "neige", seeCards: 40 }, theme: "dark" } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  const fond = () => page.locator(".i42-logtime").evaluate((node) => getComputedStyle(node.closest(".boxed") ?? node).backgroundColor);
  await jusqua(async () => /0\.6\)?$/.test(await fond()), "on voit à travers la carte");
  await stockage.regler("sync", { fx: { seeCards: 40 } });
  await jusqua(async () => !/0\.6\)?$/.test(await fond()), "sans fond, la carte est pleine");
});
