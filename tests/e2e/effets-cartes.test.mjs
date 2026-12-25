// Barres de chaque carte, et effets au survol.
import assert from "node:assert/strict";
import { PROFIL, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const MOUVEMENT = { reducedMotion: "no-preference" };
const carte = (page) => page.locator(".container-inner-item.boxed").first();
const traces = (page) => page.locator("[data-i42-hover], .i42-hover-layer.on").count();

// La place prise par chaque barre, et la part remplie du niveau.
const mesurer = (page) => page.evaluate(() => {
  const barres = [...document.querySelectorAll(".i42-line, .i42-step > i, .i42-skills div")];
  const ligne = document.querySelector(".i42-line");
  return {
    places: barres.map((barre) => { const { x, y, width, height } = barre.getBoundingClientRect(); return [x, y, width, height].map(Math.round).join(" "); }),
    part: Math.round((ligne.firstElementChild.getBoundingClientRect().width / ligne.getBoundingClientRect().width) * 100),
    voulu: parseInt(getComputedStyle(ligne).getPropertyValue("--i-part"), 10),
  };
});
const cartes = (bar) => [["banner", 0, 26], ["milestone", 26, 18], ["skills", 44, 36]].map(([id, y, h]) => ({ id, x: 0, y, w: 24, h, o: bar ? { round: 14, bar } : { round: 14 } }));
essai("barres : la page ne bouge pas et la part remplie reste exacte", { sync: { "board-home": cartes() } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-skills li").first().waitFor();
  await page.locator(".i42-step.done").first().waitFor();
  const avant = await mesurer(page);
  assert.ok(avant.places.length > 3);
  for (const bar of ["regle", "onde", "escalier", "liquide", "trame", "chevrons", "vu", "crayon"]) {
    await stockage.regler("sync", { "board-home": cartes(bar) });
    await page.locator(`[data-i42-card="skills"][data-i42-bar="${bar}"]`).waitFor();
    const apres = await mesurer(page);
    assert.deepEqual(apres.places, avant.places, bar);
    assert.ok(Math.abs(apres.part - apres.voulu) <= 1, `${bar} : ${apres.part} % au lieu de ${apres.voulu} %`);
  }
});

essai("survol : la carte se lève, puis plus aucune trace", { sync: { fx: { hover: "lever" } } }, async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await carte(page).waitFor();
  await carte(page).hover();
  await page.waitForTimeout(150);
  assert.equal(await traces(page), 0, "rien en mouvement réduit");
  await page.emulateMedia(MOUVEMENT);
  await page.reload();
  await carte(page).waitFor();
  const style = await carte(page).getAttribute("style");
  await carte(page).hover();
  await jusqua(() => carte(page).evaluate((n) => getComputedStyle(n).translate === "0px -4px"), "la carte est levée");
  await page.mouse.move(2, 2);
  await jusqua(async () => (await traces(page)) === 0, "la carte est rendue");
  assert.equal(await carte(page).getAttribute("style"), style);
});

essai("survol : les autres cartes s'effacent, jamais dans Customize", { sync: { fx: { hover: "estompe" } } }, async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-track").waitFor();
  const pale = () => page.locator(".i42-track").evaluate((n) => Number(getComputedStyle(n).opacity) < .9);
  await carte(page).hover();
  await jusqua(pale, "la frise s'efface");
  await page.mouse.move(2, 2);
  await jusqua(async () => !(await pale()), "la frise revient");
  await page.locator(".i42-customize").click();
  await page.locator("html.i42-editing").waitFor();
  await page.mouse.move(500, 500, { steps: 4 });
  await page.waitForTimeout(150);
  assert.equal(await page.locator("html[data-i42-dim=on]").count(), 0);
});
