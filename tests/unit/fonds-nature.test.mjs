// Fonds « nature » : saison du jour, rythme des éclairs, teintes et nage des carpes (src/effects/bg-nature-1.js et -3.js).
import assert from "node:assert/strict";
import { test } from "node:test";
import "../../src/effects/bg-nature-1.js";
import "../../src/effects/bg-nature-3.js";

const { seasonOf, strike, turn, vivid, swim, bodyOf, BONES } = globalThis.I42.nature;

test("la saison change aux bonnes dates", () => {
  for (const [mois, jour, saison] of [[1, 1, "hiver"], [3, 19, "hiver"], [3, 20, "printemps"], [6, 20, "printemps"], [6, 21, "ete"], [9, 22, "ete"], [9, 23, "automne"], [12, 20, "automne"], [12, 21, "hiver"], [12, 31, "hiver"]]) {
    assert.equal(seasonOf(new Date(2026, mois - 1, jour, 12)), saison, `${jour}/${mois}`);
  }
});

test("jamais deux éclairs à moins de 8 secondes, et aucun ne claque d'un coup", () => {
  const debuts = [];
  let avant = 0, numero = null;
  for (let t = 0; t < 3600; t += 1 / 30) {
    const eclair = strike(t), force = eclair?.force ?? 0;
    if (eclair && eclair.n !== numero) { debuts.push(t); numero = eclair.n; }
    assert.ok(force <= 1 && force - avant < 0.15, `montée douce à ${t.toFixed(2)} s`);
    avant = force;
  }
  assert.ok(debuts.length > 200);
  debuts.slice(1).forEach((t, i) => assert.ok(t - debuts[i] > 8, `${t - debuts[i]} s`));
});

test("changer la teinte garde la clarté des couleurs, et un gris reste gris", () => {
  assert.deepEqual(turn([255, 0, 0], 120), [0, 255, 0]);
  assert.deepEqual(turn([0, 186, 188], 360), [0, 186, 188]);
  assert.deepEqual(turn([90, 90, 90], 50), [90, 90, 90]);
  assert.equal(new Set(vivid([120, 120, 120], 0.8).map(Math.round)).size, 1);
});

test("une carpe reste dans le bassin, ne se plie pas et fuit la souris", () => {
  const [w, h] = [1200, 800], dt = 1 / 30;
  const poisson = { x: 600, y: 400, dir: 0.3, long: 100, speed: 26, beat: 1, phase: 1, wave: 0, pace: 1, goal: [0.5, 0.5], spine: Array.from({ length: BONES }, (_, i) => [600 - i * 7, 400]) };
  const calme = { x: -1e4, y: -1e4, on: 0 };
  for (let i = 0; i < 30 * 300; i++) {
    swim(poisson, [poisson], { w, h, t: i * dt, dt, mouse: calme });
    assert.ok(poisson.x > -200 && poisson.x < w + 200 && poisson.y > -200 && poisson.y < h + 200, "elle revient");
    const corps = bodyOf(poisson), [tete, queue] = [corps[0], corps[BONES - 1]];
    assert.ok(Math.hypot(tete[0] - queue[0], tete[1] - queue[1]) > 60, "le corps reste allongé");
  }
  const souris = { x: poisson.x + 40, y: poisson.y + 10, on: 1 };
  for (let i = 0; i < 120; i++) swim(poisson, [poisson], { w, h, t: 300 + i * dt, dt, mouse: souris });
  assert.ok(Math.hypot(poisson.x - souris.x, poisson.y - souris.y) > 120, "elle s'écarte");
});
