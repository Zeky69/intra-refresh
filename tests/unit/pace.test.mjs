// Pace : déduit de la deadline et de la fin du tronc commun. node --test tests/unit/pace.test.mjs
import assert from "node:assert/strict";
import test from "node:test";

process.env.TZ = "Europe/Paris";
await import("../../src/core/format.js");
await import("../../src/intra/milestones-info.js");
const { paceOf, trackInfo } = globalThis.I42.milestones;
const { parseDate } = globalThis.I42.format;
const pace = (at, due, eta) => paceOf(at, parseDate(due), parseDate(eta));

test("pace : retrouvé au jour près, freeze et jours bonus compris", () => {
  assert.equal(pace(5, "14/01/2027", "14/03/2027"), "15");
  assert.equal(pace(4, "03/01/2027", "13/10/2027"), "22");
});

test("pace : rien plutôt qu'un faux", () => {
  assert.equal(pace(6, "14/03/2027", "14/03/2027"), "", "dernier milestone : rien à comparer");
  assert.equal(pace(4, "03/01/2027", "13/09/2027"), "", "aucun pace ne correspond");
  assert.equal(pace(-1, "03/01/2027", "13/10/2027"), "");
  assert.equal(pace(4, "", "13/10/2027"), "");
  assert.equal(pace(4, "03/01/2027", ""), "");
});

test("frise : le freeze garde ses jours, et sa fin est calculée si le site ne la donne pas", () => {
  const steps = [{ label: "M.0", w: 100, done: false }];
  const t = { at: Date.now(), eta: "", pace: "", elapsed: 1, total: 9, steps, months: [{ label: "Jan", w: 6 }], now: 50 };
  const until = parseDate("09/02/2027");
  assert.equal(trackInfo(t).frozen, null);
  assert.deepEqual(trackInfo(t, null, false, { days: 43, until }).frozen, { days: 43, until, after: 8 });
  const apres = (left, jours) => trackInfo(t, new Date().setHours(0, 0, 0, 0) + left * 864e5, false, { days: jours, until }).frozen.after;
  assert.equal(apres(46, 43), 3, "la deadline compte déjà le freeze");
  assert.equal(apres(43, 43), 0);
  assert.equal(apres(24, 43), 24, "deadline avant la fin du freeze : pas encore repoussée");
  assert.equal(apres(-2, 43), -2);
  const { days, until: fin } = trackInfo(t, null, false, { days: 43, until: null }).frozen;
  assert.equal(days, 43);
  assert.equal(Math.round((fin - new Date().setHours(0, 0, 0, 0)) / 864e5), 43);
});

test("frise : le pace de la V3 d'abord, puis le dernier pace, puis le calcul", () => {
  const steps = Array.from({ length: 7 }, (_, i) => ({ label: `M.${i}`, w: 14, done: i < 4 }));
  const t = { at: Date.now(), eta: "13/10/2027", pace: "", elapsed: 1, total: 9, steps, months: [{ label: "Jan", w: 6 }], now: 50 };
  const due = parseDate("03/01/2027");
  const of = (plus, last) => { const { pace: p, critical } = trackInfo({ ...t, ...plus }, due, last); return [p, critical]; };
  assert.deepEqual(of({}, false), ["22", false]);
  assert.deepEqual(of({}, true), ["24", true]);
  assert.deepEqual(of({ pace: "15" }, false), ["15", false]);
  assert.deepEqual(of({ steps: steps.map((s) => ({ ...s, done: true })) }, true), ["", false], "tronc commun fini");
});
