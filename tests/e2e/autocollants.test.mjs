// Autocollants : chaque dessin se pose, chaque mouvement se choisit à la souris et au clavier, et rien ne reste une fois retirés.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MOI } from "../fixtures/monde.mjs";
import { PROFIL, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const MIEN = `${PROFIL}/users/${MOI.login}`;
const BARRE = { name: "Customize this page", exact: true };
const MOUVEMENTS = ["float", "swing", "spin", "pulse", "jump", "shake", "peel"];
const ANCIENS = "fortytwo segfault best coffee norm make leaks duck escape terminal bug headphones moon evaluation flag push blackhole noodles plant semicolon free heart star seat".split(" ");
const centre = (noeud) => noeud.evaluate((n) => { const b = n.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2 + scrollY]; });
const loin = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

async function regler(ouvrir) {
  const page = await ouvrir(MIEN);
  await page.locator(".i42-skills").waitFor();
  await page.getByRole("button", BARRE).click();
  await page.getByRole("toolbar", BARRE).getByRole("button", { name: "Stickers", exact: true }).click();
  await page.locator(".i42-sheet").waitFor();
  return page;
}

essai("72 dessins rangés par thème, tous posables, sans prendre la souris", async ({ ouvrir, stockage }) => {
  const page = await regler(ouvrir);
  const cles = await page.locator(".i42-sheet button").evaluateAll((noeuds) => noeuds.map((n) => n.dataset.key.slice(8)));
  assert.equal(cles.length, 72);
  assert.equal(new Set(cles).size, 72);
  assert.deepEqual(ANCIENS.filter((cle) => !cles.includes(cle)), [], "les noms déjà publiés restent");
  assert.ok(cles.every((cle) => /^[a-z\d]{1,16}$/.test(cle)), "acceptés par le filtre");
  assert.deepEqual(await page.locator(".i42-sheet h4").allTextContents(), ["Animals", "Code and 42", "Things", "Nature and sky", "Moods", "Food"]);
  await page.getByRole("toolbar", BARRE).getByRole("button", { name: "Cancel", exact: true }).click();
  for (const lot of [cles.slice(0, 36), cles.slice(36)]) {
    await stockage.regler("local", { deco: { stickers: lot.map((k, i) => ({ k, x: 60 + (i % 9) * 110, y: 80 + Math.floor(i / 9) * 110, m: MOUVEMENTS[i % 7] })) } });
    await jusqua(async () => (await page.locator(".i42-sticker").count()) === 36 && (await page.locator(".i42-sticker svg").first().isVisible()), "36 posés");
    const vu = await page.locator(".i42-stickers").evaluate((couche) => ({
      vides: [...couche.children].filter((n) => !n.querySelector("svg > :not(defs)")).length,
      pris: [...couche.children].some((n) => { const b = n.getBoundingClientRect(); return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.closest(".i42-stickers"); }),
      doubles: (() => { const ids = [...couche.querySelectorAll("[id]")].map((n) => n.id); return ids.length - new Set(ids).size; })(),
    }));
    assert.deepEqual(vu, { vides: 0, pris: false, doubles: 0 });
  }
  await stockage.regler("local", { deco: {} });
  await jusqua(async () => (await page.locator(".i42-stickers").count()) === 0, "rien ne reste");
});

essai("un mouvement : au panneau, au clavier, gardé quand on déplace, enregistré", async ({ ouvrir, stockage }) => {
  const page = await regler(ouvrir);
  assert.equal(await page.locator(".i42-moves").count(), 0, "rien à régler tant qu'aucun n'est choisi");
  const planche = page.locator(".i42-sheet");
  await page.getByRole("button", { name: "Add Donut" }).click(); // tout en bas de la planche
  const defile = await planche.evaluate((n) => n.scrollTop);
  assert.ok(defile > 200, "la planche garde son défilement");
  const donut = page.getByRole("button", { name: /^Donut sticker/ });
  await page.getByRole("button", { name: "Swing", exact: true }).click();
  assert.equal(await donut.getAttribute("data-m"), "swing");
  assert.equal(await planche.evaluate((n) => n.scrollTop), defile);
  await donut.press("m");
  assert.equal(await donut.getAttribute("data-m"), "spin");
  assert.equal(await page.getByRole("button", { name: "Spin", exact: true }).getAttribute("aria-pressed"), "true", "le panneau suit");
  await donut.press("Shift+M");
  assert.equal(await donut.getAttribute("data-m"), "swing");
  await page.getByRole("button", { name: "Peel", exact: true }).click();
  assert.equal(await donut.locator(".i42-peel svg").count(), 2, "le dessin et son dos");
  const [x, y] = await centre(donut);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 90, y + 40, { steps: 5 });
  await page.mouse.up();
  await page.getByRole("toolbar", BARRE).getByRole("button", { name: "Done", exact: true }).click();
  const [seul] = await jusqua(async () => (await stockage.lire("local")).deco?.stickers, "enregistré");
  assert.deepEqual([seul.k, seul.m], ["donut", "peel"]);
});

essai("les mouvements jouent, s'arrêtent pendant le geste, et pas du tout en mouvement réduit", { local: { deco: { stickers: MOUVEMENTS.map((m, i) => ({ k: "fox", x: 100 + i * 120, y: 200, m })) } } }, async ({ ouvrir }) => {
  const page = await regler(ouvrir);
  const joue = () => page.locator(".i42-sticker").evaluateAll((noeuds) => noeuds.map((n) => n.getAnimations({ subtree: true }).filter((a) => a.playState === "running" && a.animationName?.startsWith("i42-stk")).length));
  assert.deepEqual(await joue(), MOUVEMENTS.map(() => 0));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await jusqua(async () => (await joue()).join() === "1,1,1,1,1,1,3", "tous jouent");
  const saute = page.locator('.i42-sticker[data-m="jump"]');
  const place = await centre(saute);
  await page.waitForTimeout(300);
  assert.ok(loin(await centre(saute), place) < 0.5, "sa place ne bouge pas");
  await page.mouse.move(place[0], place[1] - (await page.evaluate(() => scrollY)));
  await page.mouse.down();
  await jusqua(async () => (await joue())[4] === 0, "arrêté tant qu'on le tient");
  await page.mouse.up();
  await jusqua(async () => (await joue())[4] === 1, "il repart");
});

// Le panneau et le filtre public doivent accepter les mêmes mouvements.
essai("le filtre public garde le mouvement", async () => {
  await import("../../src/shared/clean.js");
  const { cleanDeco } = globalThis.I42_CLEAN;
  for (const m of MOUVEMENTS) assert.equal(cleanDeco({ stickers: [{ k: "cat", x: 1, y: 1, m }] }).stickers[0].m, m);
  assert.match(readFileSync(new URL("../../src/styles/deco/deco.css", import.meta.url), "utf8"), /prefers-reduced-motion: no-preference/);
});
