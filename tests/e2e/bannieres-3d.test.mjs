// Bannières en 3D : dessinées dans la vraie bannière, sans prendre la souris, endormies une fois figées, et retirées sans rien laisser.
import assert from "node:assert/strict";
import { MOI } from "../fixtures/monde.mjs";
import { ETROIT, PROFIL, carteGraphique, debord, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const BANNIERES = ["papier", "kintsugi", "papillons", "dragon", "eclats", "deferlante", "armure", "kitsune", "anime", "manga", "baleine", "phenix", "sakura", "koi", "oni"];
const MIEN = `${PROFIL}/users/${MOI.login}`;

essai("chaque bannière en 3D se dessine, laisse passer la souris et s'enlève", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(MIEN);
  const carte = await carteGraphique(page);
  for (const nom of BANNIERES) {
    await stockage.regler("sync", { fx: { cover: nom } });
    await page.locator(carte ? ".i42-cover-3d canvas.on" : ".i42-cover-art svg path").first().waitFor({ state: "attached" });
    const vu = await page.evaluate(() => {
      const { x, y, width, height } = document.querySelector(".profile-banner").getBoundingClientRect();
      return { toiles: document.querySelectorAll(".i42-cover-3d canvas").length, touche: document.elementsFromPoint(x + width * 0.7, y + height * 0.5).some((n) => n.closest(".i42-cover")) };
    });
    assert.deepEqual(vu, { toiles: carte ? 1 : 0, touche: false }, nom);
    assert.ok((await debord(page)) <= 0, `${nom} : pas de défilement horizontal`);
  }
  await stockage.regler("sync", { fx: {} });
  await jusqua(() => page.evaluate(() => !document.querySelector(".i42-cover, .i42-cover-3d")), "tout est retiré");
});

essai("elle bouge, se fige, change de couleur sur la même toile et suit la taille de la page", { sync: { fx: { cover: "papillons" } } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir();
  if (!(await carteGraphique(page))) return;
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(MIEN);
  const toile = page.locator(".i42-cover-3d canvas.on");
  await toile.waitFor({ state: "attached" });
  await toile.evaluate((node) => { node.dataset.essai = "la même"; });
  const avant = await toile.screenshot();
  await page.waitForTimeout(500);
  assert.notDeepEqual(await toile.screenshot(), avant, "elle bouge");
  await stockage.regler("sync", { fx: { cover: "papillons", coverStill: true } });
  await page.waitForTimeout(700);
  const figee = await toile.screenshot();
  await page.waitForTimeout(400);
  assert.deepEqual(await toile.screenshot(), figee, "figée");
  await stockage.regler("sync", { fx: { cover: "papillons", coverStill: true, coverColor: "#e0574f" } });
  await jusqua(async () => !(await toile.screenshot()).equals(figee), "la couleur change, même figée");
  assert.equal(await toile.getAttribute("data-essai"), "la même");
  await page.setViewportSize(ETROIT);
  await jusqua(() => toile.evaluate((node) => Math.abs(node.width / node.height - node.clientWidth / node.clientHeight) < 0.05), "la toile suit la bannière");
});

essai("si la carte graphique s'arrête, un dessin simple prend la place", { sync: { fx: { cover: "kintsugi" } } }, async ({ ouvrir, stockage }) => {
  for (const nom of BANNIERES) {
    await stockage.regler("sync", { fx: { cover: nom } });
    const page = await ouvrir(MIEN);
    if (!(await carteGraphique(page))) return;
    await page.locator(".i42-cover-3d canvas.on").waitFor({ state: "attached" });
    await page.evaluate(() => document.querySelector(".i42-cover-3d canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
    await page.locator(".i42-cover-art svg path").first().waitFor({ state: "attached" });
    assert.equal(await page.locator(".i42-cover-3d").count(), 0, nom);
    assert.doesNotMatch(await page.locator(".i42-cover-art").first().innerHTML(), /NaN|undefined/, nom);
    if (process.env.PHOTOS) await page.locator(".profile-banner").first().screenshot({ path: `${process.env.PHOTOS}/secours-${nom}.png` });
    await page.close();
  }
});
