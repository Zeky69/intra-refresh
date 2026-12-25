// Bannières « heure » et « saisons » : à quel moment on se trouve, et le mélange des couleurs. node --test tests/unit/paysages.test.mjs
import assert from "node:assert/strict";
import test from "node:test";

await import("../../src/effects/cover/data.js");
await import("../../src/effects/cover/lands-tools.js");
const L = globalThis.I42.lands;

test("chaque heure tombe entre deux moments, sans saut à minuit", () => {
  for (const [hour, name] of [[0, "nuit"], [3, "nuit"], [7, "aube"], [9, "jour"], [13, "jour"], [19.5, "soir"], [23, "nuit"], [24, "nuit"]]) {
    const { from, to, part } = L.momentOf(hour);
    assert.ok(part >= 0 && part <= 1, `${hour} h`);
    assert.equal(part < 0.5 ? from : to, name, `${hour} h`);
  }
  assert.deepEqual(L.momentOf(18.25), { from: "jour", to: "soir", part: 0.5 });
});

test("trois mois par saison", () => {
  const names = Array.from({ length: 12 }, (_, month) => L.seasonOf(month));
  assert.deepEqual([names[11], names[2], names[5], names[8]], ["hiver", "printemps", "ete", "automne"]);
  for (const name of new Set(names)) assert.equal(names.filter((one) => one === name).length, 3);
});

test("deux teintes se mélangent : les bouts sont exacts, le milieu reste entre les deux clartés", () => {
  const [a, b] = [[0.2, 0.1, 270], [0.8, 0.1, 60]];
  assert.deepEqual(L.between(a, b, 0).map((n) => +n.toFixed(6)), a);
  assert.deepEqual(L.between(a, b, 1).map((n) => +n.toFixed(6)), b);
  assert.equal(L.between(a, b, 0.5)[0], 0.5);
});
