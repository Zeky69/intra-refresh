// La bannière ne défile jamais : sa carte prend la hauteur de son contenu, et la molette fait défiler la page.
import assert from "node:assert/strict";
import { PROFIL, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const TAILLES = [{ width: 1440, height: 900 }, { width: 1100, height: 800 }];

// Ce que la molette ferait défiler dans la bannière, et ce qui y serait coupé.
const mesure = (page) => page.evaluate(() => {
  const banniere = document.querySelector(".profile-banner");
  const cadre = banniere.getBoundingClientRect();
  const defilent = [banniere, ...banniere.querySelectorAll("*")].filter((n) => n.scrollHeight > n.clientHeight && n.clientHeight && /auto|scroll/.test(getComputedStyle(n).overflowY));
  const coupes = [...banniere.querySelectorAll("*")].filter((n) => {
    const b = n.getBoundingClientRect();
    return b.width && b.height && !n.childElementCount && n.textContent.trim() && !n.closest("option, [hidden]") && (b.bottom > cadre.bottom + 1 || b.top < cadre.top - 1);
  });
  return { defilent: defilent.map((n) => `${n.className} ${n.scrollHeight}/${n.clientHeight}`), coupes: coupes.map((n) => n.textContent.trim()) };
});

for (const s of [undefined, "cover", "center", "poster", "slim"]) {
  essai(`bannière « ${s ?? "d'origine"} » trop basse : elle s'agrandit au lieu de défiler`, { sync: { "board-home": [{ id: "banner", x: 0, y: 0, w: 12, h: 9, ...(s && { s }) }, { id: "logtime", x: 0, y: 9, w: 12, h: 29 }, { id: "agenda", x: 12, y: 0, w: 12, h: 38 }] } }, async ({ ouvrir }) => {
    const page = await ouvrir(PROFIL);
    await page.locator('[data-i42-card="logtime"]').waitFor();
    for (const taille of TAILLES) {
      await page.setViewportSize(taille);
      await jusqua(async () => { const m = await mesure(page); return (!m.defilent.length && !m.coupes.length) || void (globalThis.vu = m); }, `rien ne défile ni n'est coupé à ${taille.width} px`, 3000)
        .catch((erreur) => assert.fail(`${erreur.message} ${JSON.stringify(globalThis.vu)}`));
    }
    await page.setViewportSize({ width: 1100, height: 420 }); // plus basse que la page : il y a de quoi défiler
    await page.evaluate(() => scrollTo(0, 0));
    const { x, y, width, height } = await page.locator(".profile-banner").boundingBox();
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.wheel(0, 120);
    await jusqua(() => page.evaluate(() => scrollY > 0), "la molette fait défiler la page");
  });
}
