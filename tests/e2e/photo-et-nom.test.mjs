// Cadres de photo, police et effets du nom.
import assert from "node:assert/strict";
import { AUTRE, MOI, PARTAGE } from "../fixtures/monde.mjs";
import { PROFIL, jusqua, navigateur, texte } from "./lib/index.mjs";

const { essai } = navigateur();
const LE_MIEN = `${PROFIL}/users/${MOI.login}`;
const SIEN = `${PROFIL}/users/${AUTRE.login}`;
const place = (page) => page.locator(".user-image").evaluate((photo) => { const { x, y, width, height } = photo.getBoundingClientRect(); return [x, y, width, height]; });
const cadre = (page) => page.locator(".profile-on-users .user-image > .i42-portrait");

essai("cadre : posé sur la photo sans la déplacer, avec le niveau de la page", { sync: { fx: { frame: "niveau" } } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(LE_MIEN);
  await cadre(page).waitFor();
  assert.match(await texte(cadre(page)), /^\d+\.\d\d$/);
  const avec = await place(page);
  await stockage.regler("sync", { fx: {} });
  await cadre(page).waitFor({ state: "detached" });
  assert.deepEqual(await place(page), avec, "la photo garde sa place et sa taille");
  assert.equal(await page.locator(".i42-framed").count(), 0);
});

essai("cadre : rien sans choix, et rien sur l'accueil d'origine", { sync: { fx: { frame: "disque" } } }, async ({ ouvrir }) => {
  const accueil = await ouvrir(PROFIL);
  await accueil.locator(".i42-logtime").waitFor();
  assert.equal(await accueil.locator(".i42-portrait").count(), 0);
});

essai("cadre : présent dans une autre vue de la bannière, même redessinée", { sync: { fx: { frame: "timbre" }, "board-profile": [{ id: "banner", x: 0, y: 0, w: 24, h: 28, s: "poster" }] } }, async ({ ouvrir }) => {
  const page = await ouvrir(LE_MIEN);
  const dedans = page.locator(".w-banner .v-photo > .i42-portrait");
  await dedans.waitFor();
  await page.evaluate(() => { document.querySelector(".profile-banner .on-progress").textContent = "level 9 - 12%"; document.body.append(document.createElement("i")); });
  await jusqua(async () => /9\.12/.test(await texte(dedans)), "le timbre suit le niveau");
});

essai("cadre : couleur et épaisseur, et les cadres animés ne tournent pas en mouvement réduit", { sync: { fx: { frame: "neon", frameColor: "#e0574f", frameSize: 200 } } }, async ({ ouvrir }) => {
  const page = await ouvrir(LE_MIEN);
  await cadre(page).waitFor();
  const cercle = page.locator(".f-neon .f-front circle").first();
  // Le cadre peut être redessiné pendant la lecture : un cercle déjà retiré n'a plus de couleur, on relit.
  const lire = () => cercle.evaluate((n) => [getComputedStyle(n).stroke, n.getAttribute("stroke-width")]);
  await jusqua(async () => (await lire())[0], "le cadre est posé");
  assert.deepEqual(await lire(), ["rgb(224, 87, 79)", "6.80"]);
  assert.equal(await page.locator(".f-neon .f-tube").evaluate((n) => getComputedStyle(n).animationName), "none");
});

essai("nom : police, couleur et taille, sans aucun effet", { sync: { fx: { nameFont: "mono", nameColor: "#e08a2e", nameSize: 150 } } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(LE_MIEN);
  const nom = page.locator(".profile-name .name").first();
  const lire = () => nom.evaluate((n) => { const s = getComputedStyle(n); return { mono: /monospace/.test(s.fontFamily), haut: n.getBoundingClientRect().height, couleur: s.color }; });
  await jusqua(async () => (await lire()).mono, "la police est posée");
  const avec = await lire();
  await stockage.regler("sync", { fx: {} });
  await jusqua(async () => !(await lire()).mono, "la police d'origine revient");
  const sans = await lire();
  assert.ok(avec.haut > sans.haut * 1.3, `${avec.haut} contre ${sans.haut}`);
  assert.notEqual(avec.couleur, sans.couleur);
});

essai("chez quelqu'un qui partage : son cadre et son effet de nom, pas les tiens", { sync: { fx: { frame: "pixel", name: "chrome" } } }, async ({ ouvrir, serveur }) => {
  serveur.partager(AUTRE.login, { skin: { ...PARTAGE.skin, fx: { frame: "polaroid", name: "marqueur" } }, items: null });
  const page = await ouvrir(SIEN);
  await page.locator(".i42-portrait.f-polaroid").waitFor();
  assert.equal(await page.locator(".f-pixel").count(), 0);
  assert.match(await page.evaluate(() => document.documentElement.dataset.i42Fx), /name-marqueur/);
});

for (const name of ["graisse", "frappe", "volets", "marqueur", "evide", "decode", "chrome", "decale", "neon", "degrade"]) {
  for (const mouvement of ["reduce", "no-preference"]) {
    essai(`nom « ${name} » (${mouvement}) : même texte et même largeur, avant, pendant et après`, async ({ ouvrir, stockage }) => {
      const page = await ouvrir(LE_MIEN);
      await page.emulateMedia({ reducedMotion: mouvement });
      const nom = page.locator(".profile-name .name").first();
      await nom.waitFor();
      const lire = () => nom.evaluate((noeud) => [noeud.textContent, Math.round(noeud.getBoundingClientRect().width * 4) / 4]);
      const avant = await lire();
      await stockage.regler("sync", { fx: { name } });
      await jusqua(() => page.evaluate(() => (document.documentElement.dataset.i42Fx ?? "").includes("name-")), "l'effet est en place");
      for (const attente of [60, 300, 600]) { await page.waitForTimeout(attente); assert.deepEqual(await lire(), avant); }
      await stockage.regler("sync", { fx: {} });
      await jusqua(async () => (await nom.locator("> *").count()) === 0, "le nom est remis comme avant");
      assert.deepEqual(await lire(), avant);
    });
  }
}
