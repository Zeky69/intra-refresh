// Objectif de logtime : heures par jour à faire, à chaque moment de la semaine et du mois. node --test tests/unit/goal.test.mjs
import assert from "node:assert/strict";
import test from "node:test";

process.env.TZ = "Europe/Paris"; // les changements d'heure sont ceux de Paris
await import("../../src/cards/goal-math.js");
await import("../../src/shared/clean.js");

const { goalOf, goalWords, leadWords, span } = globalThis.I42.goalMath;
const week = (stats, now, plus = {}) => goalOf(stats, { hours: 35, period: "week", ...plus }, new Date(now));
const month = (stats, now, plus = {}) => goalOf(stats, { hours: 140, period: "month", ...plus }, new Date(now));
// Semaine du lundi 14 au dimanche 20 décembre 2026.
const WORK = { on: [0, 1, 2, 3, 4] };

test("lundi matin : tout reste à faire, réparti sur la semaine", () => {
  const g = week({}, "2026-12-14T00:00");
  assert.deepEqual([g.done, g.left, g.daysLeft, g.perDay, g.todayLeft, g.lead], [0, 2100, 7, 300, 300, 0]);
  assert.deepEqual(goalWords(g), { value: "5h", unit: "a day", rest: "35h left, 7 days", now: "5h to do today" });
  assert.equal(week({}, "2026-12-14T09:00", WORK).perDay, 420);
});

test("le temps déjà fait aujourd'hui compte, sans faire baisser la part du jour", () => {
  const stats = { "2026-12-14": 600, "2026-12-15": 600, "2026-12-16": 90 };
  const g = week(stats, "2026-12-16T11:00", WORK); // reste 900 ce matin pour 3 jours : 300 par jour
  assert.deepEqual([g.left, g.daysLeft, g.todayLeft, g.pace, g.perDay], [810, 3, 210, 300, 300]);
  assert.equal(goalWords(g).now, "3h30 more today");
  assert.equal(g.todayLeft + g.pace * g.nextDays, g.left);
});

test("journée faite, ou dépassée : le surplus allège les jours suivants", () => {
  const g = week({ "2026-12-14": 600 }, "2026-12-14T20:00");
  assert.deepEqual([g.todayLeft, g.pace, g.nextDays], [0, 250, 6]);
  assert.deepEqual(goalWords(g), { value: "4h10", unit: "a day", rest: "25h left, 6 more days", now: "Done for today" });
});

test("dernier jour, puis fin de journée trop courte", () => {
  const stats = { "2026-12-14": 1800, "2026-12-20": 60 };
  const g = week(stats, "2026-12-20T10:00");
  assert.deepEqual([g.daysLeft, g.nextDays, g.todayLeft, g.perDay, g.impossible], [1, 0, 240, 240, false]);
  assert.deepEqual(goalWords(g), { value: "4h", unit: "today", rest: "31h of 35h", now: "Last day of the week" });
  const late = week(stats, "2026-12-20T22:00");
  assert.equal(late.impossible, true);
  assert.deepEqual(goalWords(late), { value: "4h", unit: "left", rest: "31h of 35h", now: "Not enough time left" });
});

test("le soir, ce qui ne tient plus dans la journée passe aux jours suivants", () => {
  const g = week({}, "2026-12-14T22:00");
  assert.deepEqual([g.todayLeft, g.pace, g.impossible], [120, 330, false]);
});

test("week-end quand seuls les jours ouvrés comptent", () => {
  const short = week({ "2026-12-14": 1800 }, "2026-12-19T12:00", WORK);
  assert.deepEqual([short.over, short.daysLeft, short.impossible, short.lead], [true, 0, false, -300]);
  assert.deepEqual(goalWords(short), { value: "5h", unit: "short", rest: "30h of 35h", now: "No weekday left" });
  // Le travail du samedi compte quand même dans le total.
  assert.equal(week({ "2026-12-14": 1800, "2026-12-19": 300 }, "2026-12-19T18:00", WORK).reached, true);
  // Dans le mois, il reste des jours après le week-end : du lundi 21 au jeudi 31, neuf jours.
  const g = month({}, "2026-12-19T12:00", WORK);
  assert.deepEqual([g.daysLeft, g.todayLeft, g.counted], [9, 0, false]);
  assert.equal(goalWords(g).now, "Off until Monday");
  assert.equal(goalWords(month({}, "2026-12-20T12:00", WORK)).now, "Off until tomorrow");
});

test("jours choisis : seuls le lundi et le mardi portent l'objectif", () => {
  const g = week({}, "2026-12-14T09:00", { hours: 14, on: [0, 1] });
  assert.deepEqual([g.daysLeft, g.todayLeft, g.pace, g.nextDays], [2, 420, 420, 1]);
  const last = week({ "2026-12-14": 420 }, "2026-12-15T09:00", { hours: 14, on: [0, 1] });
  assert.deepEqual(goalWords(last), { value: "7h", unit: "today", rest: "7h of 14h", now: "Last planned day of the week" });
  // Mercredi : plus de jour prévu cette semaine, mais une heure faite un autre jour compte quand même.
  const over = week({ "2026-12-14": 420, "2026-12-16": 60 }, "2026-12-16T12:00", { hours: 14, on: [0, 1] });
  assert.deepEqual([over.over, over.done, goalWords(over).now], [true, 480, "No planned day left"]);
  // Dans le mois : du mercredi 16 au 31, il reste les 21, 22, 28 et 29.
  const m = month({}, "2026-12-16T12:00", { hours: 28, on: [0, 1] });
  assert.deepEqual([m.daysLeft, m.perDay, goalWords(m).now], [4, 420, "Off until Monday"]);
});

test("un seul jour après aujourd'hui : il est nommé", () => {
  const g = week({ "2026-12-14": 1500, "2026-12-17": 300 }, "2026-12-17T20:00", WORK);
  assert.deepEqual(goalWords(g), { value: "5h", unit: "tomorrow", rest: "5h left, 1 more day", now: "Done for today" });
  // Samedi 29 mai 2027 : il ne reste que le lundi 31.
  assert.equal(goalWords(month({ "2027-05-03": 8100 }, "2027-05-29T12:00", WORK)).unit, "on Monday");
});

test("objectif impossible : plus d'heures qu'il n'en reste", () => {
  assert.equal(week({}, "2026-12-20T00:00", { hours: 25 }).impossible, true);
  assert.equal(week({}, "2026-12-19T00:00", { hours: 47 }).impossible, false);
  assert.equal(month({}, "2026-12-30T12:00").impossible, true);
});

test("objectif atteint", () => {
  assert.deepEqual(goalWords(week({ "2026-12-14": 2100 }, "2026-12-15T09:00")), { value: "35h", unit: "done", rest: "35h of 35h", now: "Goal reached" });
  const g = week({ "2026-12-14": 2180 }, "2026-12-15T09:00");
  assert.deepEqual([g.reached, g.left, g.perDay, g.todayLeft], [true, 0, 0, 0]);
  assert.equal(goalWords(g).rest, "1h20 over 35h");
});

test("changement d'heure : sept jours, le bon lundi, et des journées de 23 ou 25 heures", () => {
  for (const [now, first, last, hours] of [["2027-03-28T00:00", 22, 28, 23], ["2026-10-25T00:00", 19, 25, 25]]) {
    const g = week({}, now, { hours });
    assert.deepEqual([g.days.length, g.days[0].date.getDate(), g.days[6].date.getDate(), g.daysLeft, g.impossible], [7, first, last, 1, false], now);
    assert.equal(week({}, now, { hours: hours + 1 }).impossible, true, now);
  }
});

test("semaine à cheval sur deux mois : la semaine compte les deux, le mois seulement le sien", () => {
  const stats = { "2026-12-31": 240, "2027-01-01": 120 };
  assert.equal(week(stats, "2027-01-01T18:00").done, 360);
  const g = month(stats, "2027-01-01T18:00");
  assert.deepEqual([g.done, g.days.length, g.daysLeft], [120, 31, 31]);
  assert.equal(month({}, "2028-02-10T09:00").days.length, 29);
});

test("avance et retard : la journée en cours ne met pas en retard", () => {
  assert.deepEqual(leadWords(week({ "2026-12-14": 300 }, "2026-12-15T09:00")), ["Pace", "On time"]);
  assert.deepEqual(leadWords(week({ "2026-12-14": 200 }, "2026-12-15T09:00")), ["Behind", "1h40"]);
  assert.deepEqual(leadWords(week({ "2026-12-14": 660 }, "2026-12-15T09:00")), ["Ahead", "1h"]);
});

test("logtime absent ou abîmé : rien ne casse", () => {
  for (const stats of [null, undefined, {}, { "2026-12-14": NaN, "2026-12-15": "x", "2026-12-16": -5 }]) {
    const g = week(stats, "2026-12-16T09:00");
    assert.deepEqual([g.done, g.daysLeft, g.perDay], [0, 5, 420]);
  }
});

test("les durées se lisent d'un coup d'œil", () => {
  assert.deepEqual([0, 45, 60, 200, 840, 605].map(span), ["0h", "45\u00a0min", "1h", "3h20", "14h", "10h05"]);
});

test("l'objectif ne sort que si la personne sait que son profil est public", () => {
  const { cleanProfile } = globalThis.I42_CLEAN;
  const place = { x: 0, y: 0, w: 12, h: 20 };
  const o = { goal: "both", hours: 41, monthHours: 163, days: "work", period: "both" };
  const profil = { items: [
    { id: "goal-a1", ...place, s: "number", o }, { id: "logtime", ...place, s: "classic", o: { ...o, bg: "tint" } }, { id: "logtime-a1", ...place, o },
  ] };
  assert.deepEqual(cleanProfile(profil, { open: false }).items, [{ id: "logtime", ...place, s: "classic", o: { bg: "tint" } }]);
  assert.deepEqual(cleanProfile(profil).items.map((item) => [item.id, item.o]), [["goal-a1", o], ["logtime", { ...o, bg: "tint" }]]);
});
