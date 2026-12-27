// Bannières dessinées (réglage fx.cover) : posées sous le contenu, stables, faites avec les données de la page, retirées sans trace.
import assert from "node:assert/strict";
import { MOI } from "../fixtures/monde.mjs";
import { ETROIT, PROFIL, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const TOUS = ["cretes", "signature", "ville", "astres", "billet", "spectre", "code", "trame", "pochoir"];
const dessin = (page) => page.locator(".profile-banner > .i42-cover > .i42-cover-art");
const trait = (page) => page.evaluate(() => {
  const copie = document.querySelector(".i42-cover > .i42-cover-art").cloneNode(true);
  copie.querySelector(".i42-cover-shade").remove();
  return copie.outerHTML;
});
const mesure = (page) => page.evaluate(() => {
  const b = document.querySelector(".profile-banner");
  return { h: b.offsetHeight, enfants: b.children.length, image: getComputedStyle(b).backgroundImage, fond: getComputedStyle(b).backgroundColor, voile: getComputedStyle(b, "::before").backgroundColor };
});

for (const [nom, adresse, taille] of [["accueil", PROFIL], ["profil de quelqu'un d'autre, sur téléphone", `${PROFIL}/users/ocomete`, ETROIT]]) {
  essai(`les neuf dessins : ${nom}`, { sync: { seeOthers: false, fx: { cover: "cretes" } } }, async ({ ouvrir, stockage }) => {
    const page = await ouvrir(adresse, taille ? { taille } : {});
    const vus = new Set();
    for (const cover of TOUS) {
      await stockage.regler("sync", { fx: { cover } });
      await page.waitForFunction((nom) => document.documentElement.dataset.i42Fx === `cover-${nom}`, cover);
      await dessin(page).waitFor({ state: "attached" });
      const html = await trait(page);
      assert.ok(html.length > 1500, `${cover} est dessiné`);
      assert.doesNotMatch(html, /NaN|undefined|Infinity/, cover);
      vus.add(html);
    }
    assert.equal(vus.size, TOUS.length);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "rien ne dépasse");
  });
}

essai("rien n'est posé sans choix, et tout redevient comme avant", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(`${PROFIL}/users/mlunaire`);
  await page.locator(".i42-logtime:not(.i42-asking)").waitFor();
  assert.equal(await page.locator(".i42-cover").count(), 0);
  const avant = await mesure(page);
  await stockage.regler("sync", { fx: { cover: "pochoir" } });
  await dessin(page).waitFor({ state: "attached" });
  assert.equal((await mesure(page)).h, avant.h, "la hauteur ne change pas");
  await stockage.regler("sync", { fx: {} });
  await page.locator(".i42-cover").waitFor({ state: "detached" });
  assert.deepEqual(await mesure(page), avant);
});

essai("la même personne a toujours le même dessin, et une vue redessinée le garde", { sync: { fx: { cover: "signature" }, "board-profile": [{ id: "banner", s: "cover", x: 0, y: 0, w: 24, h: 26 }] } }, async ({ ouvrir, stockage }) => {
  const adresse = `${PROFIL}/users/mlunaire`;
  const page = await ouvrir(adresse);
  await dessin(page).waitFor({ state: "attached" });
  await page.locator(".w-banner.s-cover").waitFor();
  await page.waitForTimeout(500);
  const premier = await trait(page);
  await page.reload();
  await page.locator(".w-banner.s-cover").waitFor();
  await jusqua(async () => (await dessin(page).count()) === 1 && (await trait(page)) === premier, "le même dessin revient");
  await stockage.regler("sync", { "board-profile": [{ id: "banner", s: "slim", x: 0, y: 0, w: 24, h: 12 }] });
  await page.reload();
  await page.locator(".w-banner.s-slim").waitFor();
  await jusqua(async () => (await dessin(page).count()) === 1, "le dessin est là aussi en vue fine");
});

essai("logtime en panne et aucun projet : un dessin quand même, après une courte attente", { sync: { seeOthers: false, fx: { cover: "cretes" } } }, async ({ ouvrir, intra, stockage }) => {
  intra.repondre("locations_stats", { status: 500 });
  const page = await ouvrir(`${PROFIL}/users/ocomete`);
  await dessin(page).waitFor({ state: "attached" });
  assert.doesNotMatch(await trait(page), /NaN/);
  await page.evaluate(() => document.querySelector("#marks")?.replaceChildren());
  for (const cover of ["ville", "astres", "code"]) {
    await stockage.regler("sync", { fx: { cover } });
    await page.waitForFunction((nom) => document.documentElement.dataset.i42Fx === `cover-${nom}`, cover);
    await dessin(page).waitFor({ state: "attached" });
    assert.doesNotMatch(await trait(page), /NaN|undefined/, cover);
  }
});

// Improved Intra 42 met tous les éléments de la bannière sur la même couche, en !important : le dessin doit rester derrière le texte.
essai("avec les règles d'Improved Intra 42 : la bannière et le dessin restent derrière le texte", { sync: { fx: { cover: "cretes" }, extras: { drawing: true } }, local: { deco: { drawing: [{ w: 6, p: [50, 500, 900, 200] }] } } }, async ({ ouvrir }) => {
  const page = await ouvrir(`${PROFIL}/users/${MOI.login}`);
  await page.locator(".profile-banner > .i42-cover").waitFor({ state: "attached" });
  await page.locator(".profile-banner > .i42-ink").waitFor({ state: "attached" });
  const couches = () => page.evaluate(() => [".i42-cover", ".i42-ink"].map((nom) => Number(getComputedStyle(document.querySelector(`.profile-banner > ${nom}`)).zIndex)));
  await page.addStyleTag({ content: ".container-inner-item.profile-item-top.profile-banner > *:not(.improved-intra-banner) { z-index: 1 !important; }" });
  assert.deepEqual(await couches(), [-2, -1]);
  await page.evaluate(() => { const photo = document.createElement("div"); photo.className = "improved-intra-banner customized"; document.querySelector(".profile-banner").prepend(photo); });
  assert.deepEqual(await couches(), [-2, 0], "au-dessus de sa photo, sous le texte");
});
