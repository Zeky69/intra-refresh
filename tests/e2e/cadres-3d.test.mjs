// Cadres en 3D : posés sans déplacer la photo ni prendre la souris, dessinés pour de vrai quand il y a une carte graphique, et retirés sans rien laisser.
import assert from "node:assert/strict";
import { MOI } from "../fixtures/monde.mjs";
import { PROFIL, carteGraphique, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const DESIGNS = ["papier", "kintsugi", "papillons", "dragon", "eclats", "deferlante", "armure", "kitsune", "anime", "manga", "baleine", "phenix", "sakura", "koi", "oni", "singularite", "mercure", "brasier", "cristal", "reacteur"];

essai("chaque cadre en 3D se pose, laisse passer la souris et s'enlève", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(`${PROFIL}/users/${MOI.login}`);
  await page.locator(".user-image").waitFor();
  const carte = await carteGraphique(page);
  const place = () => page.locator(".user-image").evaluate((photo) => { const { x, y, width, height } = photo.getBoundingClientRect(); return [x, y, width, height, document.documentElement.scrollWidth <= innerWidth]; });
  const avant = await place();
  for (const nom of DESIGNS) {
    await stockage.regler("sync", { fx: { frame: nom, frameColor: "#7c5cff", frameSize: 140 } });
    const cadre = page.locator(`.profile-on-users .user-image > .i42-portrait.f-${nom}`);
    await cadre.locator(carte ? "canvas.f-3d.on" : ".f-flat").waitFor({ timeout: 8000 });
    const vu = await cadre.evaluate((node) => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return {
        toiles: document.querySelectorAll("canvas.f-3d").length, seul: document.querySelectorAll(".i42-portrait").length,
        touche: [[0.5, 0.05], [0.5, 0.5], [0.05, 0.5]].some(([a, b]) => document.elementsFromPoint(x + width * a, y + height * b).some((n) => node.contains(n))),
      };
    });
    assert.deepEqual(vu, { toiles: carte ? 1 : 0, seul: 1, touche: false }, nom);
    assert.deepEqual(await place(), avant, `${nom} : la photo garde sa place`);
  }
  await stockage.regler("sync", { fx: {} });
  await jusqua(() => page.evaluate(() => !document.querySelector(".i42-portrait, .i42-framed, canvas.f-3d")), "tout est retiré");
  assert.deepEqual(await place(), avant);
});
