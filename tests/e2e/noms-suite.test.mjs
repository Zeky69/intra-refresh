// Effets du nom, suite : chacun garde le même texte et la même place, laisse passer la souris et s'enlève sans rien laisser.
import assert from "node:assert/strict";
import { MOI } from "../fixtures/monde.mjs";
import { ETROIT, PROFIL, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const LE_MIEN = `${PROFIL}/users/${MOI.login}`;
const NOMS = ["or", "glace", "feu", "liquide", "craie", "arcenciel", "etincelles", "balayage", "vague", "glitch", "ombre", "tampon"];
const FILTRES = ["or", "glace", "feu", "liquide", "craie", "tampon"]; // ceux qui posent un filtre SVG
const REDESSINES = ["vague", "glitch", "tampon"];

// Ce qu'on voit du nom, et ce qui a été ajouté autour.
const etat = (page, ou = ".profile-name .name") => page.locator(ou).first().evaluate((nom) => {
  const { x, y, width, height } = nom.getBoundingClientRect();
  const dessous = document.elementFromPoint(x + width / 2, y + height / 2);
  return {
    texte: nom.textContent, place: [x, y, width, height].map((n) => Math.round(n * 4) / 4), page: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
    encre: nom.querySelectorAll(":scope > .i42-nameink").length, couches: nom.querySelectorAll(":scope > .i42-namedeck").length, dessin: nom.querySelectorAll(".i42-namedeck *").length,
    prise: Boolean(dessous?.closest(".i42-namedeck")), classes: nom.className, filtres: document.querySelectorAll(".i42-namefilter").length,
  };
});
const pose = (page, name) => jusqua(async () => (await etat(page)).couches === 2 && (await page.evaluate(() => document.documentElement.dataset.i42Fx)) === `name-${name}`, `${name} est posé`);

for (const mouvement of ["no-preference", "reduce"]) {
  essai(`les douze effets, l'un après l'autre (${mouvement})`, async ({ ouvrir, stockage }) => {
    const page = await ouvrir(LE_MIEN);
    await page.emulateMedia({ reducedMotion: mouvement });
    await page.locator(".i42-level").first().waitFor();
    const avant = await etat(page);
    for (const name of NOMS) {
      await stockage.regler("sync", { fx: { name } });
      await pose(page, name);
      const pendant = await etat(page);
      for (const cle of ["texte", "place", "page"]) assert.deepEqual(pendant[cle], avant[cle], `${name} : ${cle}`);
      assert.equal(pendant.prise, false, `${name} : la souris passe`);
      assert.equal(pendant.encre, REDESSINES.includes(name) ? 0 : 1, `${name} : le vrai nom`);
      assert.equal(pendant.filtres, FILTRES.includes(name) ? 1 : 0, `${name} : une seule matière`);
      if (!["liquide", "arcenciel", "ombre"].includes(name)) assert.ok(pendant.dessin > 0, `${name} : dessiné`);
    }
    await stockage.regler("sync", { fx: {} });
    await jusqua(async () => (await etat(page)).couches === 0, "le nom est remis comme avant");
    assert.deepEqual(await etat(page), avant);
  });
}

essai("téléphone et autre vue : les lettres redessinées ont la même casse, et suivent un changement de taille", { sync: { fx: { name: "vague" }, "board-profile": [{ id: "banner", x: 0, y: 0, w: 24, h: 28, s: "poster" }] } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(LE_MIEN);
  const ou = ".w-banner .v-name";
  await page.locator(`${ou} .i42-namedeck i`).first().waitFor();
  await page.addStyleTag({ content: ".v-name { text-transform: capitalize; }" });
  await page.setViewportSize(ETROIT);
  await stockage.regler("sync", { fx: { name: "vague", nameSize: 150 } });
  const lire = () => page.locator(ou).evaluate((nom) => ({
    lettres: [...nom.querySelectorAll(".i42-namedeck i")].map((i) => i.dataset.c).join(""), texte: nom.textContent.replace(/\s/g, ""),
    casse: getComputedStyle(nom.querySelector(".i42-namedeck i") ?? nom).textTransform, glisse: document.documentElement.scrollWidth > innerWidth,
  }));
  const vu = await jusqua(async () => { const e = await lire(); return e.lettres === e.texte && e; }, "les lettres sont celles du nom");
  assert.equal(vu.casse, "none");
  assert.equal(vu.glisse, false);
});
