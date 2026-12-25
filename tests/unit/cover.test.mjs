// Bannières dessinées : hasard stable, logtime, projets, trajet, code et place libre. node --test tests/unit/cover.test.mjs
import assert from "node:assert/strict";
import test from "node:test";

await import("../../src/core/format.js");
await import("../../src/effects/cover/data.js");
const M = globalThis.I42.coverMath;
const NOW = new Date(2026, 11, 23, 15); // un mercredi

test("le même login donne toujours la même suite, un autre login une autre", () => {
  const suite = (login) => { const random = M.randomOf(login); return [random(), random(), random()]; };
  assert.deepEqual(suite("mlunaire"), suite("mlunaire"));
  assert.notDeepEqual(suite("mlunaire"), suite("ocomete"));
  assert.ok(suite("").every((n) => n >= 0 && n < 1));
  assert.deepEqual(M.calmDays("mlunaire", 9), M.calmDays("mlunaire", 9));
});

test("logtime : les jours finissent aujourd'hui, les semaines commencent le lundi", () => {
  const stats = { "2026-12-23": 120, "2026-12-21": 60, "2026-12-20": 600 };
  assert.deepEqual(M.lastDays(stats, 4, NOW), [10, 1, 0, 2]);
  assert.deepEqual(M.lastWeeks(stats, 2, NOW), [[0, 0, 0, 0, 0, 0, 10], [1, 0, 2, 0, 0, 0, 0]]);
  assert.deepEqual(M.lastDays(null, 2, NOW), [0, 0]);
});

test("projets : validés seulement, du premier au dernier, même sans date", () => {
  const p = (name, at, good = true) => ({ name, at, good, mark: 100 });
  const names = (list) => M.inOrder(list).map((x) => x.name);
  assert.deepEqual(names([p("c", 30), p("a", 10), p("x", 20, false), p("b", 20)]), ["a", "b", "c"]);
  assert.deepEqual(names([p("dernier", 0), p("premier", 0)]), ["premier", "dernier"]);
});

test("trajet : milestone en cours, sinon la date du site, sinon le niveau, sinon rien d'inventé", () => {
  const track = { at: 1, due: 5, steps: [{ n: "0" }, { n: "1" }] };
  assert.deepEqual(M.tripOf({ track, level: 3 }), { code: "M1", name: "Milestone 1", date: 5 });
  assert.equal(M.tripOf({ track: { ...track, at: -1 } }).name, "Common Core done");
  assert.equal(M.tripOf({ track: null, due: 9, level: 3 }).date, 9);
  assert.equal(M.tripOf({ track: null, due: null, level: 3.4 }).code, "L4");
  assert.equal(M.tripOf({ track: null, due: null, level: null }).code, "42");
  assert.deepEqual(["Mulhouse", "Le Havre", "", undefined].map(M.campusCode), ["MUL", "LEH", "42", "42"]);
});

test("code : un nom de variable valable et des textes sans guillemet", () => {
  const trip = { code: "M2" };
  const text = (d) => M.sourceOf({ level: null, coalition: "", projects: [], trip, ...d }).map(([, line]) => line).join("\n");
  assert.match(text({ login: "4jean-luc" }), /t_student _4jean_luc;/);
  assert.match(text({ login: "a", projects: [{ name: 'x"y' }] }), /a\.last = "xy";/);
  assert.match(text({ login: "a" }), /while \(!a\.milestone_2\)/);
});

test("place : le vide trouvé ne touche aucun texte, et l'ombre couvre chaque texte", () => {
  const zones = [{ x: 0, y: 0, w: 400, h: 200 }, { x: 420, y: 150, w: 380, h: 30 }, { x: 40, y: 210, w: 90, h: 20, solid: true }];
  const room = M.roomFor(zones, 800, 270, { w: 300, h: 100 }, { gap: 10 });
  assert.ok(room.scale > 0.9);
  assert.equal(M.hits(zones, room.x, room.y, room.w, room.h), false);
  assert.equal(M.roomFor([{ x: 0, y: 0, w: 800, h: 270 }], 800, 270, { w: 300, h: 100 }).scale, 0);
  const blocks = M.blocksOf(zones, 20, 20);
  for (const z of zones.filter((one) => !one.solid)) assert.ok(blocks.some((b) => b.x <= z.x && b.y <= z.y && b.x + b.w >= z.x + z.w && b.y + b.h >= z.y + z.h));
});
