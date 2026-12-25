import assert from "node:assert/strict";
import { test } from "node:test";
import { toKeep } from "../../../server/src/rotation.js";

const at = (text) => Date.parse(`${text}Z`);
const days = (times) => times.map((time) => new Date(time).toISOString().slice(0, 10));

test("une seule sauvegarde par jour, la dernière", () => {
  assert.deepEqual(toKeep([at("2026-03-01T03:00"), at("2026-03-01T20:00"), at("2026-02-28T03:00")]), [at("2026-03-01T20:00"), at("2026-02-28T03:00")]);
  assert.deepEqual(toKeep([]), []);
});

test("après deux mois de sauvegardes : 7 jours, puis 4 semaines", () => {
  // Jour après jour, comme le serveur : ce qui est retiré ne revient pas.
  let kept = [];
  for (let day = 0; day < 60; day++) kept = toKeep([...kept, at("2026-01-01T03:00") + day * 864e5]);
  // Le dernier jour est le dimanche 1er mars. Les semaines d'avant sont gardées par leur dimanche.
  assert.deepEqual(days(kept), [
    "2026-03-01", "2026-02-28", "2026-02-27", "2026-02-26", "2026-02-25", "2026-02-24", "2026-02-23",
    "2026-02-22", "2026-02-15", "2026-02-08", "2026-02-01",
  ]);
});

test("un serveur éteint longtemps garde ses anciennes sauvegardes", () => {
  assert.equal(toKeep([at("2025-01-01T03:00"), at("2026-03-01T03:00")]).length, 2);
});
