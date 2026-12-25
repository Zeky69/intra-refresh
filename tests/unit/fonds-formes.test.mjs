// Fonds « formes » : couleurs cousines, contours et chute des briques (src/effects/bg-shapes-math.js).
import assert from "node:assert/strict";
import { test } from "node:test";
import "../../src/effects/bg-math.js";
import "../../src/effects/bg-shapes-math.js";

const { cousin, side, loops, heap, light } = globalThis.I42.bgMath;

test("une couleur cousine reste affichable, revient à elle-même et laisse un gris gris", () => {
  for (const rgb of [[0, 186, 188], [224, 87, 79], [230, 193, 47], [138, 138, 144]]) {
    cousin(rgb).forEach((v, i) => assert.ok(Math.abs(v - rgb[i]) <= 1, `${rgb} → ${cousin(rgb)}`));
    for (let turn = -120; turn <= 360; turn += 40) for (const v of cousin(rgb, turn, 0.1)) assert.ok(Number.isInteger(v) && v >= 0 && v <= 255);
    assert.ok(light(cousin(rgb, 0, 0.1)) > light(rgb), "éclaircie");
  }
  const gris = cousin([128, 128, 128], 90);
  assert.ok(Math.max(...gris) - Math.min(...gris) <= 1);
  assert.deepEqual([[0, 186, 188], [224, 87, 79], [230, 193, 47]].map(side), [1, -1, -1], "turquoise vers le bleu, rouge vers le rose, jaune vers l'orange");
});

test("les contours sont des boucles fermées autour de chaque boule", () => {
  const [nx, ny] = [40, 30];
  const boules = (...toutes) => Float32Array.from({ length: nx * ny }, (_, n) => toutes.reduce((somme, [x, y, r]) => somme + Math.max(0, 2 - Math.hypot((n % nx) - x, Math.floor(n / nx) - y) / r), 0));
  const seule = loops(boules([12, 12, 5]), nx, ny, 1);
  assert.equal(seule.length, 1);
  for (const [x, y] of seule[0]) assert.ok(Math.abs(Math.hypot(x - 12, y - 12) - 5) < 0.2);
  seule[0].forEach(([x, y], i) => { const [a, b] = seule[0][(i + 1) % seule[0].length]; assert.ok(Math.hypot(a - x, b - y) < 1.5, "les points se suivent"); });
  assert.equal(loops(boules([9, 12, 4], [30, 12, 4]), nx, ny, 1).length, 2);
  assert.equal(loops(boules([13, 12, 5], [21, 12, 5]), nx, ny, 1).length, 1, "deux boules proches fusionnent");
  assert.equal(loops(new Float32Array(nx * ny), nx, ny, 1).length, 0);
});

test("briques : jamais l'une dans l'autre ni hors de la grille, et le tas ne monte pas sans fin", () => {
  const tas = heap(48, 40);
  for (let n = 0; n < 4000; n++) {
    tas.turn(0.1);
    if (n % 50) continue;
    const prises = new Set();
    for (const { cells, x, y, still } of tas.pieces) if (still) for (const [i, j] of cells) {
      assert.ok(x + i >= 0 && x + i < 48 && y + j < 40, "dans la grille");
      const place = `${x + i},${y + j}`;
      assert.ok(!prises.has(place), `deux briques en ${place}`);
      prises.add(place);
    }
    assert.ok(tas.pieces.length < 150, `${tas.pieces.length} briques`);
  }
  assert.ok(tas.pieces.filter(({ still }) => still).length > 20, "un tas s'est formé");
  assert.ok(Math.min(...tas.pieces.filter(({ still }) => still).map(({ y }) => y)) > 8, "il laisse le haut libre");
});
