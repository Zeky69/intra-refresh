// Bords des cartes : chacun se pose, laisse passer la souris, ne change aucune taille et s'enlève sans rien laisser.
import assert from "node:assert/strict";
import { PROFIL, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const FIXES = ["coins", "degrade", "couture", "pixel", "esquisse", "vague", "ruban", "crans", "deco"];
const ANIMES = ["tournant", "arcenciel", "pulse", "fourmis", "neon", "electrique", "ampoules", "feu", "givre", "scanner", "lierre", "etoiles"];
const cartes = (o) => ["milestone", "projects", "clock-a1", "agenda"].map((id, i) => ({ id, x: i % 2 ? 0 : 12 * (i > 0), y: [0, 9, 9, 30][i], w: i ? 12 : 24, h: i ? 14 : 9, ...(o ? { o } : {}) }));

const etat = (page) => page.evaluate(() => {
  const calques = [...document.querySelectorAll(".i42-board .i42-edge")];
  return {
    noms: calques.map((n) => n.className.replace("i42-edge e-", "")),
    // Chaque calque dessine quelque chose : une image, une couleur, une ombre ou un trait sur un de ses morceaux.
    dessines: calques.every((n) => [...n.children].some((i) => [i, ...["::before", "::after"].map((p) => [i, p])].some((x) => {
      const s = Array.isArray(x) ? getComputedStyle(...x) : getComputedStyle(x);
      return s.content !== "none" && (s.backgroundImage !== "none" || s.boxShadow !== "none" || s.maskImage !== "none" || s.borderTopStyle === "solid");
    }))),
    souris: calques.some((n) => { const b = n.getBoundingClientRect(); return [[4, 4], [b.width / 2, 3], [b.width / 2, b.height / 2]].some(([x, y]) => n.contains(document.elementFromPoint(b.x + x, b.y + y))); }),
    places: [...document.querySelectorAll(".i42-board [data-i42-card]")].map((n) => { const { x, y, width, height } = n.getBoundingClientRect(); return [n.dataset.i42Card, x, y + scrollY, width, height].map((v) => (typeof v === "number" ? Math.round(v) : v)).join(" "); }),
    animations: document.getAnimations().filter((a) => a.animationName?.startsWith("i42-e-")).length,
    restes: document.querySelectorAll("[data-i42-edge], .i42-decorated").length,
    deborde: document.documentElement.scrollWidth > innerWidth,
  };
});

essai("chaque bord se pose, laisse passer la souris et s'enlève", { sync: { "board-home": cartes() } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await page.locator('[data-i42-card="clock-a1"]').waitFor();
  await page.locator(".i42-step").first().waitFor();
  // Les étapes sont écrites avant que leur carte soit posée : tant qu'elle manque, les trois autres ne sont pas à leur place.
  const avant = await jusqua(async () => { const e = await etat(page); return e.places.length === 4 && e; }, "les quatre cartes sont posées");
  assert.deepEqual([avant.noms.length, avant.restes], [0, 0]);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  for (const bord of [...FIXES, ...ANIMES]) {
    await stockage.regler("sync", { "board-home": cartes({ edge: bord, edgeSize: 150 }) });
    const vu = await jusqua(async () => { const e = await etat(page); return e.noms.length === 4 && e.noms.every((n) => n === bord) && e; }, `${bord} est posé sur les quatre cartes`);
    assert.ok(vu.dessines, `${bord} : dessiné`);
    assert.ok(!vu.souris, `${bord} : ne prend pas la souris`);
    assert.deepEqual(vu.places, avant.places, `${bord} : aucune carte ne bouge`);
    assert.equal(vu.deborde, false, bord);
    assert.equal(vu.animations > 0, ANIMES.includes(bord), `${bord} : animé seulement s'il doit l'être`);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal((await etat(page)).animations, 0, "rien ne bouge en mouvement réduit");
  await stockage.regler("sync", { "board-home": cartes() });
  await jusqua(async () => { const e = await etat(page); return e.noms.length + e.restes === 0; }, "plus aucune trace");
});
