// Barres, anneaux et formes de jours propres à une carte (bars-more.css, rings.css) et leurs vignettes.
import assert from "node:assert/strict";
import { PROFIL, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const BARRES = ["pixels", "sucre", "feu", "arcenciel", "neon", "eclair", "etoiles", "serpent", "fusee", "coeurs"];
const ANNEAUX = ["lueur", "degrade", "chaine", "tirets", "soleil", "engrenage", "comete", "cadran"];
const JOURS = ["fleur", "goutte", "lune", "bouclier", "pixel", "flamme", "patte", "nuage"];

const cartes = (o) => [
  ["banner", 0, 0, 24, 26], ["milestone", 0, 26, 24, 18], ["skills", 0, 44, 12, 26], ["logtime", 12, 44, 12, 34],
  ["countdown-a1", 0, 70, 6, 24, "ring"], ["countdown-a2", 6, 70, 6, 14, "bar"],
].map(([id, x, y, w, h, s]) => ({ id, x, y, w, h, ...(s ? { s } : {}), o: { round: 14, ...(s ? { label: "Exam", date: "2099-01-01", from: 1.6e12 } : {}), ...o } }));
const BARRE = ".i42-line, .i42-step > i, .i42-skills div, .v-bar";
const mesurer = (page) => page.evaluate((barre) => {
  const place = (node) => { const { x, y, width, height } = node.getBoundingClientRect(); return [x, y, width, height].map(Math.round).join(" "); };
  const parts = [...document.querySelectorAll(".i42-line, .i42-skills div, .v-bar")].map((node) => {
    const [tout, plein] = [node.getBoundingClientRect(), node.firstElementChild.getBoundingClientRect()];
    return [Math.round(plein.left - tout.left), Math.round((plein.width / tout.width) * 100)].join(" ");
  });
  return { places: [...document.querySelectorAll(`${barre}, .i42-ring, .v-ring, .i42-days span`)].map(place), parts, glisse: document.documentElement.scrollWidth > innerWidth };
}, BARRE);
const erreurs = (page) => { const vues = []; page.on("pageerror", (error) => vues.push(error.message)); return vues; };

essai("chaque barre, anneau et jour se pose sans rien déplacer, puis s'enlève", { sync: { "board-home": cartes() } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  const vues = erreurs(page);
  await page.locator(".i42-step.done").first().waitFor();
  await page.locator(".i42-skills li").first().waitFor();
  await page.locator(".i42-days .on").last().waitFor();
  await page.locator(".v-ring").waitFor();
  const avant = await mesurer(page);
  assert.ok(avant.places.length > 60 && avant.parts.length > 3);
  const dessin = () => page.evaluate(() => ["::before", "::after", ""].map((quoi) => [".v-ring", ".i42-days .on", ".v-bar i", ".v-ring .on"].map((s) => { const c = getComputedStyle(document.querySelector(s), quoi); return `${c.content} ${c.backgroundImage} ${c.maskImage} ${c.strokeWidth} ${c.height}`; }).join()).join());
  const nu = await dessin();
  const dessins = new Set([nu]);
  for (const o of [...BARRES.map((bar) => ({ bar })), ...ANNEAUX.map((ring) => ({ ring })), ...JOURS.map((cell) => ({ cell }))]) {
    const [[cle, nom]] = Object.entries(o);
    await stockage.regler("sync", { "board-home": cartes(o) });
    await page.locator(`[data-i42-card="skills"][data-i42-${cle === "cell" ? "days" : cle}="${nom}"]`).waitFor();
    await page.locator(".i42-step.done").first().waitFor();
    assert.deepEqual(await mesurer(page), avant, `${cle} ${nom}`);
    dessins.add(await dessin());
  }
  assert.equal(dessins.size, 27, "chaque choix a son dessin");
  await stockage.regler("sync", { "board-home": cartes() });
  await jusqua(async () => (await dessin()) === nu, "tout redevient comme avant");
  assert.deepEqual(vues, []);
});

essai("jours : l'étiquette sort de la case, le nombre d'heures se lit à la couleur", { sync: { "board-home": cartes({ cell: "patte" }) } }, async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await page.locator('[data-i42-days="patte"] .i42-days .on').last().waitFor();
  const jour = page.locator(".i42-days .on[data-tip]").last();
  await jour.hover();
  const vu = await jour.evaluate((node) => ({
    masque: getComputedStyle(node).maskImage + getComputedStyle(node).clipPath, etiquette: getComputedStyle(node, "::after").content,
    forme: getComputedStyle(node, "::before").backgroundColor, couleur: getComputedStyle(node).backgroundColor,
    teintes: new Set([...document.querySelectorAll(".i42-days .on")].map((n) => getComputedStyle(n, "::before").backgroundColor)).size,
  }));
  assert.equal(vu.masque, "nonenone");
  assert.notEqual(vu.etiquette, "none");
  assert.equal(vu.forme, vu.couleur);
  assert.ok(vu.teintes > 2);
});

essai("vignettes : anneaux et jours se choisissent en image", { sync: { "board-home": cartes() } }, async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".v-ring").waitFor();
  await page.locator(".i42-customize").click();
  for (const [carte, famille, nom, noms] of [["countdown-a1", "ring", "comete", ANNEAUX], ["logtime", "cell", "patte", JOURS], ["skills", "bar", "serpent", BARRES]]) {
    await page.locator(`[data-i42-card="${carte}"] .i42-grip`).evaluate((node) => node.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 })));
    const choix = page.locator(`[data-key="${famille}-${nom}"]`);
    await choix.waitFor();
    const images = await page.evaluate(([f, tous]) => ["", ...tous].map((n) => document.querySelector(`[data-key="${f}-${n}"] svg`).innerHTML), [famille, noms]);
    assert.equal(new Set(images).size, noms.length + 1, `${famille} : une vignette par choix`);
    await choix.click();
    await page.locator(`[data-i42-card="${carte}"][data-i42-${famille === "cell" ? "days" : famille}="${nom}"]`).waitFor();
    assert.equal(await page.locator(`[data-key="${famille}-${nom}"]`).getAttribute("aria-pressed"), "true");
  }
});
