// Bannières animées, lumières et machines : chacune se dessine, laisse passer la souris et s'enlève sans trace.
import assert from "node:assert/strict";
import { MOI } from "../fixtures/monde.mjs";
import { ETROIT, PROFIL, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const TOUS = ["nebuleuse", "feux", "lave", "encre", "rubans", "circuit", "matrice", "egaliseur", "mosaique", "arcade", "drapeau"];
const poser = async (page, stockage, fx) => {
  await stockage.regler("sync", { fx });
  await page.waitForFunction((nom) => (document.documentElement.dataset.i42Fx ?? "").includes(`cover-${nom}`) && document.querySelectorAll(".i42-cover > .i42-cover-art").length === 1, fx.cover);
};

essai("chaque dessin se pose, reste léger, laisse passer la souris et s'enlève", { sync: { fx: { cover: TOUS[0] } } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(`${PROFIL}/users/${MOI.login}`);
  await page.locator(".i42-cover > .i42-cover-art").waitFor({ state: "attached" });
  const vus = new Set();
  for (const taille of [null, ETROIT]) {
    if (taille) await page.setViewportSize(taille);
    for (const cover of TOUS) {
      await poser(page, stockage, { cover });
      const vu = await page.evaluate(() => {
        const dessin = document.querySelector(".i42-cover > .i42-cover-art");
        const { left, top, width, height } = dessin.closest(".profile-banner").getBoundingClientRect();
        const ids = [...dessin.querySelectorAll("[id]")].map((node) => node.id);
        return {
          html: dessin.outerHTML, noeuds: dessin.querySelectorAll("*").length, bougent: dessin.querySelectorAll(".cv-m").length, ids,
          perdus: [...dessin.outerHTML.matchAll(/(?:url\(|href=")#([\w-]+)/g)].map(([, id]) => id).filter((id) => !dessin.querySelector(`#${id}`)),
          touche: [0.2, 0.5, 0.9].some((x) => document.elementsFromPoint(left + width * x, top + height / 2).some((node) => node.closest(".i42-cover"))),
          deborde: document.documentElement.scrollWidth > innerWidth,
        };
      });
      assert.doesNotMatch(vu.html, /NaN|undefined|Infinity/, cover);
      assert.ok(vu.bougent > 5 && vu.bougent <= 130, `${cover} : ${vu.bougent} éléments animés`);
      assert.ok(vu.noeuds < 900, `${cover} : ${vu.noeuds} nœuds`);
      assert.equal(new Set(vu.ids).size, vu.ids.length, `${cover} : pas deux fois le même identifiant`);
      assert.ok(vu.ids.every((id) => id.startsWith("i42-cv-")), cover);
      assert.deepEqual(vu.perdus, [], `${cover} : tout ce qui est appelé existe`);
      assert.ok(!vu.touche && !vu.deborde, `${cover} : la souris passe, rien ne dépasse`);
      vus.add(vu.html);
    }
  }
  assert.equal(vus.size, TOUS.length * 2);
  await stockage.regler("sync", { fx: {} });
  await page.locator(".i42-cover").waitFor({ state: "detached" });
});

essai("un dessin fait de lettres n'est pas refait sans fin", { sync: { fx: { cover: "matrice" } } }, async ({ ouvrir }) => {
  const page = await ouvrir(`${PROFIL}/users/${MOI.login}`);
  await page.locator(".i42-cover > .i42-cover-art").waitFor({ state: "attached" });
  await page.waitForTimeout(1500);
  await page.evaluate(() => { window.dessin = document.querySelector(".i42-cover > .i42-cover-art"); });
  await page.waitForTimeout(1200);
  assert.ok(await page.evaluate(() => window.dessin.isConnected && document.querySelectorAll(".i42-cover > .i42-cover-art").length === 1));
});

essai("le drapeau prend la couleur et l'écusson de la coalition, la couleur choisie passe devant", { sync: { fx: { cover: "aurore" } } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(`${PROFIL}/users/${MOI.login}`);
  await page.locator(".i42-cover > .i42-cover-art").waitFor({ state: "attached" });
  await poser(page, stockage, { cover: "drapeau" });
  const tissu = () => page.evaluate(() => document.querySelector("#i42-cv-cloth stop").getAttribute("stop-color"));
  assert.ok((await tissu()).includes(MOI.couleur));
  assert.equal(await page.locator("#i42-cv-emblem").count(), 0, "sans écusson : un drapeau uni");
  await poser(page, stockage, { cover: "aurore" });
  await page.evaluate(() => {
    const icon = Object.assign(document.createElement("div"), { className: "coalition-flag--icon" });
    icon.innerHTML = '<svg viewBox="0 0 10 10" width="20" height="20"><path id="site" d="M1 1h8v8z"/></svg>';
    document.querySelector(".profile-banner").append(icon);
  });
  await poser(page, stockage, { cover: "drapeau" });
  assert.equal(await page.locator("#i42-cv-emblem path").count(), 1);
  assert.equal(await page.locator("#site").count(), 1, "l'identifiant du site n'est pas doublé");
  await poser(page, stockage, { cover: "drapeau", coverColor: "#d1579b" });
  await page.waitForFunction(() => document.querySelector("#i42-cv-cloth stop")?.getAttribute("stop-color").includes("--cv-accent"));
});
