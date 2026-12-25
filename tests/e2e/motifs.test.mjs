// Motifs des cartes : chacun est dessiné derrière le contenu, laisse la souris et le texte tranquilles, et s'enlève sans rien laisser.
import assert from "node:assert/strict";
import { PROFIL, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const FIXES = ["points", "quadrillage", "rayures", "damier", "vagues", "triangles", "hexagones", "topo", "circuit", "memphis", "feuillage", "terrazzo"];
const ANIMES = ["aurore", "etoiles", "bulles", "neige", "pluie", "houle", "lave", "braises", "rayons", "lucioles"];
const PLACES = [["banner", 0, 26], ["milestone", 26, 14], ["projects", 40, 30], ["clock-a1", 70, 14]];
const cartes = (motif, plus = {}) => ({ "board-home": PLACES.map(([id, y, h]) => ({ id, x: 0, y, w: 24, h, o: motif ? { motif, ...plus } : {} })) });

const mesurer = (page) => page.evaluate(() => {
  const calques = [...document.querySelectorAll(".i42-motif")];
  const carte = document.querySelector('[data-i42-card="projects"]');
  const lien = carte.querySelector("a[href]"), r = lien.getBoundingClientRect();
  return {
    places: [...document.querySelectorAll("[data-i42-card]")].map((n) => { const b = n.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round).join(" "); }).join(" | "),
    dessins: calques.map((n) => ["::before", "::after"].filter((p) => { const s = getComputedStyle(n, p); return s.content === '""' && (s.maskImage !== "none" || s.backgroundImage !== "none"); }).length),
    souris: calques.every((n) => getComputedStyle(n).pointerEvents === "none") && lien.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)),
    taille: calques.every((n) => { const a = n.getBoundingClientRect(), b = n.parentElement.getBoundingClientRect(); return Math.abs(a.width - b.width) <= 2 && Math.abs(a.height - b.height) <= 2; }),
    glisse: document.documentElement.scrollWidth > innerWidth,
    bougent: document.getAnimations().filter((a) => a.effect.pseudoElement && a.effect.target.classList.contains("i42-motif")).length,
    banniere: document.querySelectorAll('[data-i42-card="banner"] .i42-motif').length,
  };
});

essai("chaque motif est dessiné derrière la carte et s'enlève", { sync: cartes() }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await page.locator('[data-i42-card="projects"] a[href]').first().waitFor();
  await page.locator('[data-i42-card="clock-a1"]').waitFor();
  const avant = await mesurer(page);
  assert.deepEqual(avant.dessins, []);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  for (const motif of [...FIXES, ...ANIMES]) {
    await stockage.regler("sync", cartes(motif));
    await jusqua(async () => (await page.locator(`.i42-motif.m-${motif}`).count()) === 3, `${motif} : posé sur trois cartes`);
    const vu = await mesurer(page);
    assert.ok(vu.dessins.every((n) => n > 0), `${motif} : un dessin`);
    assert.ok(vu.souris, `${motif} : le lien reste sous la souris`);
    assert.ok(vu.taille && !vu.glisse, `${motif} : la taille de la carte`);
    assert.equal(vu.places, avant.places, `${motif} : rien ne bouge`);
    assert.equal(vu.banniere, 0, "jamais sur la bannière");
    assert.equal(vu.bougent > 0, ANIMES.includes(motif), `${motif} : animé ou non`);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await jusqua(async () => (await mesurer(page)).bougent === 0, "mouvement réduit : une image fixe");
  await stockage.regler("sync", cartes());
  await jusqua(async () => (await page.locator(".i42-motif, [data-i42-motif], .i42-decorated").count()) === 0, "plus aucune trace");
  assert.equal((await mesurer(page)).places, avant.places);
});

essai("la couleur et la force choisies changent le calque", { sync: cartes("vagues") }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  const calque = page.locator('[data-i42-card="projects"] .i42-motif').first();
  await calque.waitFor();
  const lire = () => calque.evaluate((n) => [getComputedStyle(n).opacity, getComputedStyle(n, "::before").backgroundImage]);
  const [force, couleur] = await lire();
  await stockage.regler("sync", cartes("vagues", { motifForce: 50, motifColor: "#e0574f" }));
  await jusqua(async () => { const [f, c] = await lire(); return Number(f) < Number(force) && c !== couleur; }, "plus discret et d'une autre couleur");
});
