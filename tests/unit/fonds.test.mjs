// Fonds vivants : contraste, ciel et jeu de la vie (src/effects/bg-math.js).
import assert from "node:assert/strict";
import { test } from "node:test";
import "../../src/effects/bg-math.js";

const { contrast, strongest, sky, shade, light, life, random } = globalThis.I42.bgMath;
const [NOIR, BLANC] = [[12, 12, 13], [244, 244, 245]];

test("un trait du fond laisse lisible le texte posé dessus", () => {
  for (const [texte, fond, trait] of [[[162, 162, 168], NOIR, [240, 240, 241]], [[95, 95, 102], BLANC, [24, 24, 26]], [[162, 162, 168], NOIR, [0, 186, 188]]]) {
    const force = strongest(texte, fond, trait);
    assert.ok(force > 0.05 && force <= 0.5, `opacité ${force}`);
    assert.ok(contrast(texte, fond.map((v, i) => v + (trait[i] - v) * force)) >= 4.5);
  }
  assert.ok(strongest([100, 100, 100], NOIR, [255, 255, 255]) < 0.01, "un texte déjà peu contrasté : aucun trait");
});

test("le ciel suit l'heure, sans saut à minuit, et prend la clarté voulue", () => {
  assert.deepEqual(sky(0), sky(24));
  assert.notDeepEqual(sky(12), sky(22));
  for (let heure = 0; heure <= 24; heure += 0.25) for (const teinte of sky(heure)) for (const clarte of [0.012, 0.82]) {
    assert.ok(teinte.every((v) => v >= 0 && v <= 255), `couleur à ${heure} h`);
    assert.ok(Math.abs(light(shade(teinte, clarte)) - clarte) < 0.006, `clarté à ${heure} h`);
  }
});

test("jeu de la vie : le clignotant tourne, le carré reste, une cellule seule meurt", () => {
  const grille = (...cases) => { const g = new Uint8Array(36); for (const c of cases) g[c] = 1; return g; };
  assert.deepEqual(life(grille(13, 14, 15), 6, 6), grille(8, 14, 20));
  assert.deepEqual(life(grille(7, 8, 13, 14), 6, 6), grille(7, 8, 13, 14));
  assert.deepEqual(life(grille(0), 6, 6), grille());
  assert.deepEqual(life(grille(0, 5, 30, 35), 6, 6), grille(0, 5, 30, 35), "les bords se rejoignent");
});

test("le hasard est toujours le même pour une même graine", () => {
  const [a, b] = [random(4), random(4)];
  for (let i = 0; i < 5; i++) assert.equal(a(), b());
});
