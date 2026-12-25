// Souris, suite : pointeurs, traînées, clics et survols. Chacun se pose, laisse passer la souris et s'enlève sans rien laisser.
import assert from "node:assert/strict";
import { PROFIL, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const POINTEURS = ["fleche", "pointe", "pixel", "rond", "croix", "main", "crayon", "epee", "baguette", "fusee", "plume", "manette", "diamant", "eclair", "coeur", "etoile", "lune", "flamme", "patte", "fantome", "canard"];
const TRAINEES = ["ruban", "arcenciel", "feu", "fumee", "etoiles", "flocons", "bulles", "petales"];
const CLICS = ["confettis", "coeurs", "eclairs"];
const SURVOLS = ["rebond", "coin", "projecteur", "neon", "ondes", "scanner"];
const pose = (page, mot) => jusqua(() => page.evaluate((m) => document.documentElement.dataset.i42Fx === m, mot), `${mot} est posé`);
// Combien de points sont peints sur les toiles de la souris, et si l'une d'elles prend la souris.
const toiles = (page) => page.evaluate(() => {
  const nodes = [...document.querySelectorAll("canvas.i42-mouse")];
  const peints = nodes.reduce((n, node) => { const { data } = node.getContext("2d").getImageData(0, 0, node.width, node.height); for (let i = 3; i < data.length; i += 4) if (data[i]) n++; return n; }, 0);
  return { n: nodes.length, peints, touche: document.elementsFromPoint(500, 400).some((node) => nodes.includes(node)) };
});

essai("les pointeurs : une image valable, le point qui clique dedans, puis plus rien", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-logtime").waitFor();
  const vus = new Set();
  for (const nom of POINTEURS) {
    await stockage.regler("sync", { fx: { cursor: nom, cursorColor: "#e0574f", cursorSize: "l" } });
    await pose(page, `cursor-${nom}`);
    const { taille, x, y, image, lien } = await page.evaluate(async () => {
      const style = document.documentElement.style;
      const [, src, x, y] = style.getPropertyValue("--cur").match(/url\("(.*)"\) (\d+) (\d+)/);
      const img = Object.assign(new Image(), { src });
      await img.decode();
      return { taille: img.naturalWidth, x: Number(x), y: Number(y), image: src, lien: style.getPropertyValue("--cur-on") };
    });
    assert.equal(taille, 40, `${nom} : un dessin de 40 px au plus`);
    assert.ok(x < taille && y < taille, `${nom} : le point est dans l'image`);
    assert.ok(!lien.includes(image), `${nom} : autre dessin sur un lien`);
    vus.add(image);
  }
  assert.equal(vus.size, POINTEURS.length, "tous différents");
  await stockage.regler("sync", { fx: {} });
  await jusqua(() => page.evaluate(() => !document.documentElement.style.getPropertyValue("--cur")), "la flèche normale revient");
});

essai("traînées et clics : dessinés, traversés par la souris, puis la toile se vide", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.locator(".i42-logtime").waitFor();
  for (const nom of [...TRAINEES, ...CLICS]) {
    await page.mouse.move(20, 400);
    await stockage.regler("sync", { fx: { mouse: nom } });
    await pose(page, `mouse-${nom}`);
    assert.equal((await toiles(page)).n, 0, `${nom} : rien avant de bouger`);
    if (CLICS.includes(nom)) { await page.mouse.move(6, 500); await page.mouse.down(); await page.mouse.up(); } else await page.mouse.move(500, 400, { steps: 25 });
    const vu = await jusqua(async () => { const t = await toiles(page); return t.peints > 100 && t; }, `${nom} est dessiné`);
    assert.equal(vu.touche, false, `${nom} ne prend pas la souris`);
    if (["ruban", "arcenciel", "feu", "eclairs"].includes(nom)) await jusqua(async () => (await toiles(page)).peints === 0, `${nom} s'efface`);
  }
  await stockage.regler("sync", { fx: {} });
  await jusqua(async () => (await toiles(page)).n === 0, "plus de toile");
});

essai("survols : la carte reste à sa place et cliquable, puis plus aucune trace", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const carte = page.locator(".i42-logtime").first();
  await carte.waitFor();
// Les autres cartes, la taille de celle-ci et la largeur de la page : rien de tout ça ne doit changer.
  const place = () => carte.evaluate((node) => JSON.stringify([node.offsetWidth, node.offsetHeight, document.documentElement.scrollWidth, document.documentElement.scrollHeight,
    ...[...document.querySelectorAll(".i42-track, .container-inner-item.boxed")].filter((card) => !card.contains(node)).map((card) => { const { x, y } = card.getBoundingClientRect(); return [x, y + scrollY].map(Math.round); })]));
  for (const nom of SURVOLS) {
    await page.mouse.move(2, 2);
    await stockage.regler("sync", { fx: { hover: nom } });
    await pose(page, `hover-${nom}`);
    const avant = await place();
    await carte.hover();
    await page.locator(nom === "rebond" ? '[data-i42-hover="on"]' : ".i42-hover-layer.on").waitFor();
    assert.equal(await place(), avant, `${nom} : rien ne bouge dans la grille`);
    assert.ok(await carte.evaluate((node) => { const { left, top, width, height } = node.getBoundingClientRect(); return Boolean(document.elementFromPoint(left + width / 2, top + height / 2)?.closest(".i42-logtime")); }), `${nom} : la carte reçoit la souris`);
    await page.mouse.move(2, 2);
    await jusqua(async () => (await page.locator("[data-i42-hover], .i42-hover-layer.on").count()) === 0, `${nom} s'en va`);
  }
  await stockage.regler("sync", { fx: {} });
  await jusqua(async () => (await page.locator(".i42-hover-layer").count()) === 0, "plus de calque");
});
