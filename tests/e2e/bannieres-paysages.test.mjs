// Bannières animées, les paysages : chacune se pose, garde la place et la souris, reste la même et s'enlève sans rien laisser.
import assert from "node:assert/strict";
import { ETROIT, PROFIL, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const PAYSAGES = ["heure", "saisons", "montagnes", "ocean", "foret", "desert", "volcan", "pluie", "planetes"];
const ici = `${PROFIL}/users/mlunaire`;
const pose = (page, nom) => jusqua(() => page.evaluate((n) => document.documentElement.dataset.i42Fx === `cover-${n}` && document.querySelectorAll(".profile-banner > .i42-cover > .i42-cover-art").length === 1, nom), `${nom} est posé`);
const etat = (page) => page.evaluate(() => {
  const banner = document.querySelector(".profile-banner"), drawing = banner.querySelector(".i42-cover > .i42-cover-art"), box = banner.getBoundingClientRect();
  const ids = [...drawing.querySelectorAll("[id]")].map(({ id }) => id);
  const html = drawing.outerHTML;
  return {
    hauteur: banner.offsetHeight, html, ids, noeuds: drawing.querySelectorAll("*").length,
    perdus: [...html.matchAll(/url\((?:"|&quot;)?#([\w-]+)/g)].map((m) => m[1]).filter((id) => !ids.includes(id)),
    touche: [0.1, 0.5, 0.7, 0.95].some((x) => document.elementsFromPoint(box.left + box.width * x, box.top + box.height * 0.6).some((node) => node.closest(".i42-cover"))),
    cache: banner.querySelector(".i42-cover").getAttribute("aria-hidden"), depasse: document.documentElement.scrollWidth > innerWidth,
  };
});

essai("chaque paysage se pose, laisse passer la souris et s'enlève", { sync: { seeOthers: false } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(ici);
  await page.locator(".i42-logtime:not(.i42-asking)").waitFor();
  const avant = await page.evaluate(() => document.querySelector(".profile-banner").offsetHeight);
  const connus = new Map();
  for (const taille of [null, ETROIT]) {
    if (taille) { await stockage.regler("sync", { fx: {} }); await page.setViewportSize(taille); await page.waitForTimeout(300); }
    const vus = new Set();
    for (const nom of PAYSAGES) {
      await stockage.regler("sync", { fx: { cover: nom } });
      await pose(page, nom);
      const vu = await etat(page);
      assert.doesNotMatch(vu.html, /NaN|undefined|Infinity/, nom);
      assert.ok(vu.noeuds > 60 && vu.noeuds < 900, `${nom} : ${vu.noeuds} éléments`);
      assert.deepEqual(vu.perdus, [], `${nom} : tous ses dégradés existent`);
      assert.equal(new Set(vu.ids).size, vu.ids.length, `${nom} : identifiants uniques`);
      for (const id of vu.ids.filter((one) => !/^i42-cv-(halo|glow|spray)$/.test(one))) { assert.ok((connus.get(id) ?? nom) === nom, `${id} ne sert qu'à une bannière`); connus.set(id, nom); }
      assert.ok(!vu.touche && !vu.depasse && vu.cache === "true", `${nom} : ni souris, ni défilement`);
      if (!taille) assert.equal(vu.hauteur, avant, `${nom} : la bannière garde sa hauteur`);
      vus.add(vu.html);
    }
    assert.equal(vus.size, PAYSAGES.length, "neuf dessins différents");
  }
  await stockage.regler("sync", { fx: {} });
  await page.locator(".i42-cover").waitFor({ state: "detached" });
  assert.equal(await page.evaluate(() => document.documentElement.style.getPropertyValue("--cv-pace")), "", "rien ne reste");
});

essai("mouvement réduit : image fixe ; sinon la vitesse choisie s'applique, et la même personne revoit le même dessin", { sync: { seeOthers: false, fx: { cover: "volcan", coverSpeed: 200 } } }, async ({ ouvrir }) => {
  const page = await ouvrir(ici);
  await pose(page, "volcan");
  const animes = () => page.evaluate(() => [...document.querySelectorAll(".i42-cover [class^=cl-]")].map((node) => getComputedStyle(node)).filter(({ animationName }) => animationName !== "none").length);
  assert.equal(await animes(), 0);
  // La hauteur de la bannière se règle au pixel près une fois les polices là : on attend un dessin qui ne bouge plus.
  let html = "";
  await jusqua(async () => { const avant = html; await page.waitForTimeout(700); html = (await etat(page)).html; return html === avant; }, "le dessin est stable");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  assert.ok(await animes() > 50);
  const [duree, prevue] = await page.evaluate(() => { const node = document.querySelector(".i42-cover .cl-arc"); return [parseFloat(getComputedStyle(node).animationDuration), parseFloat(node.style.getPropertyValue("--t"))]; });
  assert.ok(Math.abs(duree - prevue / 2) < 0.01, "deux fois plus vite");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await pose(page, "volcan");
  await jusqua(async () => (await etat(page)).html === html, "le même dessin");
});
