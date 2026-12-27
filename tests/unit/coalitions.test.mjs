// Pages de coalition : adresses, nombres, classement, jours et historique. node --test tests/unit/coalitions.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import "../../src/core/format.js";
import "../../src/coalitions/calc.js";

const C = globalThis.I42.coalitions;
const JOUR = 864e5;

test("les quatre adresses, et rien d'autre", () => {
  assert.deepEqual(C.where("/blocs/66/coalitions"), { page: "list", bloc: "66" });
  assert.deepEqual(C.where("/blocs/66/coalitions/335/"), { page: "one", bloc: "66", coalition: "335" });
  assert.deepEqual(C.where("/blocs/66/coalitions/les-voiles/scores"), { page: "scores", bloc: "66", coalition: "les-voiles" });
  assert.deepEqual(C.where("/blocs/66/scores"), { page: "compare", bloc: "66" });
  for (const chemin of ["/", "/blocs/66", "/blocs/66/coalitions/335/edit", "/blocs/66/stats", "/users/coalitions"]) assert.equal(C.where(chemin), null, chemin);
});

test("nombres : lus comme le site les écrit, refusés sinon", () => {
  assert.deepEqual(["433232", " -250 ", "1 200", "1,200", "#9", "", undefined, "12 points"].map(C.amount), [433232, -250, 1200, 1200, null, null, null, null]);
  assert.deepEqual([C.signed(3664), C.signed(-250), C.signed(0)], ["+3,664", "−250", "+0"]);
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22].map(C.place), ["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd"]);
});

test("classement : la plus haute d'abord, écarts en toutes lettres, égalités comprises", () => {
  const lire = (...scores) => C.ranking(scores.map((score, i) => ({ name: "ABC"[i], score }))).map(({ name, rank, gap }) => `${rank} ${name} ${gap}`.trim());
  assert.deepEqual(lire(100, 3000, 1500), ["1 B 1,500 ahead of C", "2 C 1,500 behind B", "3 A 2,900 behind B"]);
  assert.deepEqual(lire(50, 50, 20), ["1 A Level with B", "1 B Level with A", "3 C 30 behind A"]);
  assert.deepEqual(lire(7), ["1 A"]);
  assert.deepEqual(C.ranking([{ name: "A", score: 0 }, { name: "B", score: -5 }]).map(({ share }) => share), [0, 0], "jamais de barre impossible");
});

test("jours : l'heure du site n'est pas convertie, un seul titre par jour", () => {
  assert.deepEqual(C.stamp("2026-12-26 17:14:22 +0100"), { day: "2026-12-26", time: "17:14" });
  assert.equal(C.stamp("19 hours ago"), null);
  const jour = new Date(2026, 11, 27, 9);
  assert.deepEqual(["2026-12-27", "2026-12-26", "2026-12-25", "2025-12-25"].map((d) => C.dayName(d, jour)), ["Today", "Yesterday", "Friday 25 December", "Thursday 25 December 2025"]);
  assert.deepEqual(C.byDay([{ day: "b" }, { day: "b" }, { day: "a" }]).map(({ day, rows }) => [day, rows.length]), [["b", 2], ["a", 1]]);
  assert.deepEqual(["2027-10-31", "2027-01-10", "2026-12-28", "2026-12-27", "2026-12-01"].map((d) => C.ending(d, jour)), ["Ends in 10 months", "Ends in 14 days", "Ends tomorrow", "Ends today", "Ended"]);
});

test("historique : allégé sans perdre la fin, refusé s'il n'a pas la forme attendue", () => {
  const fin = Date.UTC(2026, 11, 27);
  const heures = 300 * 24;
  const data = Array.from({ length: heures + 1 }, (_, i) => [fin - (heures - i) * 36e5, i * 10]);
  const [seule] = C.history([{ name: " Les Voiles ", color: "#EF5B5B", data }]);
  assert.equal(seule.name, "Les Voiles");
  assert.equal(seule.score, heures * 10);
  assert.equal(seule.week, 7 * 24 * 10);
  assert.ok(seule.data.length <= 300, `${seule.data.length} points`);
  assert.deepEqual([seule.data[0], seule.data.at(-1)], [data[0], data.at(-1)]);
  assert.ok(C.history([seule]), "ce qui est gardé se relit");
  for (const faux of [null, {}, [], [{}], [{ name: "A", color: "red;x", data }], [{ name: "A", color: "#123456", data: [] }]]) assert.equal(C.history(faux), null);
  assert.deepEqual([data[0][0] - 1, data[0][0], data[5][0] + 1].map((t) => C.valueAt(data, t)), [0, 0, 50]);
});

test("graduations rondes, et des dates qui ont la place de s'écrire", () => {
  assert.deepEqual(C.ticks(459385), [0, 1e5, 2e5, 3e5, 4e5, 5e5]);
  for (const max of [0, 1, 7, 99, 12345, 9999999]) { const t = C.ticks(max); assert.ok(t.length >= 1 && t.length <= 7 && t.at(-1) >= max, `${max} : ${t}`); }
  assert.deepEqual([0, 500, 2500, 1e5, 2.5e6].map(C.short), ["0", "500", "2.5k", "100k", "2.5M"]);
  const debut = new Date(2026, 11, 1).getTime();
  for (const jours of [2, 26, 90, 330]) { const d = C.dates(debut, debut + jours * JOUR, 9); assert.ok(d.length >= 1 && d.length <= 10, `${jours} jours : ${d.length}`); }
});
