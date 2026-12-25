// Dessin et autocollants : les calculs. node --test tests/unit/profil-extras.test.mjs
import assert from "node:assert/strict";
import test from "node:test";

await import("../../src/deco/strokes.js");
await import("../../src/shared/clean.js");
const { LIMITS, strokeOf, simplify, curve, touches, isFull, freeSpot } = globalThis.I42.profileMath;

test("dessin : un trait droit se réduit à deux points, un long gribouillis reste dans les limites du filtre", () => {
  assert.equal(simplify(Array.from({ length: 50 }, (_, i) => [i, i]), 0.8).length, 2);
  const long = Array.from({ length: 4000 }, (_, i) => [600 + Math.cos(i * 0.7) * (i / 8), 130 + Math.sin(i * 1.3) * 120]);
  const p = strokeOf(long, 1330, 260);
  assert.ok(p.length <= LIMITS.numbers && p.length > 40);
  assert.deepEqual(globalThis.I42_CLEAN.cleanDeco({ drawing: [{ c: "#ffffff", w: 5, p }] }).drawing[0].p, p);
});
test("dessin : un simple point est gardé, la gomme le trouve", () => {
  const p = strokeOf([[100, 50]], 1000, 200);
  assert.deepEqual(p, [100, 250, 101, 250]);
  assert.ok(touches({ p }, [104, 52], 1000, 200, 8));
  assert.ok(!touches({ p }, [150, 52], 1000, 200, 8));
  assert.match(curve([0, 0, 10, 10, 20, 0]), /^M0 0Q10 10 15 5L20 0$/);
});
test("dessin : plein après 80 traits, ou avant s'ils sont longs", () => {
  assert.ok(!isFull(Array(79).fill({ p: [0, 0, 1, 1] })));
  assert.ok(isFull(Array(80).fill({ p: [0, 0, 1, 1] })));
  assert.ok(isFull(Array(30).fill({ p: Array(400).fill(1) })));
});

test("place libre : au plus près, sans rien toucher, sinon rien", () => {
  const area = { w: 600, h: 200 };
  const name = { x: 40, y: 20, w: 200, h: 30 };
  const spot = freeSpot(area, [name], [120, 26], name);
  assert.ok(spot.x >= 252 || spot.y >= 56, JSON.stringify(spot));
  assert.ok(spot.x + spot.w <= 588 && spot.y + spot.h <= 188);
  assert.equal(freeSpot(area, [{ x: 0, y: 0, w: 600, h: 180 }], [120, 26], name), null);
  assert.equal(freeSpot({ w: 100, h: 200 }, [], [120, 26], name), null);
});

const jours = (...cles) => Object.fromEntries(cles.map((cle) => [cle, 90]));
// Vendredi 18 décembre 2026 ; la semaine commence le lundi 14.
const VENDREDI = new Date("2026-12-18T10:00");
