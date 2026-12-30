// Logtime : teintes, semaines, et ce qui tient dans une carte. node --test tests/unit/logtime.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
await import("../../src/intra/logtime-math.js");
const { stepOf, shortHours, weeksOf, span, fitMonths, fitHeat, heightOf } = globalThis.I42.logtimeMath;

test("cinq teintes, aux heures annoncées", () => {
  assert.deepEqual([0, 1, 119, 120, 240, 419, 420, 600, 1440].map(stepOf), [-1, 0, 0, 1, 2, 2, 3, 4, 4]);
});
test("les heures dans une petite case", () => {
  assert.deepEqual([0, 25, 60, 90, 435, 465, 600].map(shortHours), ["", "25m", "1h", "1½", "7½", "8h", "10h"]);
});
test("une semaine va du lundi au dimanche, même à cheval sur deux mois", () => {
  const weeks = weeksOf({ "2026-11-30": 60, "2026-12-01": 90, "2026-12-06": 30, "2026-12-07": 5 }, new Date(2026, 11, 1), new Date(2026, 11, 9, 15));
  assert.deepEqual(weeks.map((w) => [span(w), w.minutes, w.now]), [["Nov 30 to Dec 6", 180, false], ["Dec 7 to 13", 5, true]]);
  assert.deepEqual(weeks[1].days.map((d) => d.next), [false, false, false, true, true, true, true]);
});
test("les mois se rangent selon la place", () => {
  const places = (w, h, weeks = true) => { const { count, columns } = fitMonths(w, h, weeks); return [count, columns]; };
  assert.deepEqual(places(1300, 240), [4, 4], "large et basse : côte à côte");
  assert.deepEqual(places(620, 480), [4, 2], "carrée : deux par deux");
  assert.deepEqual(places(280, 820), [4, 1], "étroite et haute : l'un sous l'autre");
  assert.deepEqual(places(280, 240), [1, 1], "petite : le mois en cours");
  assert.deepEqual(places(620, null), [3, 3], "hauteur libre : une ligne");
});
test("ce qui est annoncé tient vraiment", () => {
  for (const weeks of [true, false]) for (let w = 200; w <= 1400; w += 60) for (let h = 230; h <= 1000; h += 70) {
    const { count, columns, width } = fitMonths(w, h, weeks);
    const rows = count / columns;
    if (rows === 1 && count === (w >= 900 ? 4 : w >= 541 ? 3 : w >= 300 ? 2 : 1)) continue; // repli : la carte défile
    assert.ok(rows * heightOf(width, weeks) + 20 * (rows - 1) <= h + 1 && columns * width + 20 * (columns - 1) <= w, `${w} x ${h}`);
  }
  for (const o of [{}, { weeks: true }, { hours: true, weeks: true }]) for (let w = 240; w <= 1400; w += 60) for (let h = 150; h <= 900; h += 50) {
    const fit = fitHeat(w, h, 18, o);
    const wide = fit.upright ? 52 + 7 * (fit.w + 3) + (o.weeks ? 47 : 0) : 33 + fit.count * (fit.w + 3);
    assert.ok(wide <= w + 1, `largeur, ${w} x ${h} : ${JSON.stringify(fit)}`);
    assert.ok(!fit.upright || 16 + fit.count * (fit.h + 3) <= h, `hauteur, ${w} x ${h}`);
  }
});
