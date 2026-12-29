// Phrases d'évaluation de l'accueil : la tienne ou non, et sur quel projet. node --test tests/unit/evaluations.test.mjs
import assert from "node:assert/strict";
import test from "node:test";

await import("../../src/cards/calc.js");
const { evalOf, dueText } = globalThis.I42.cardMath;

test("évaluation : le projet est retrouvé dans la phrase", () => {
  assert.deepEqual(evalOf("You will be evaluated on Pebble Sort"), { mine: true, project: "Pebble Sort" });
  assert.deepEqual(evalOf("You will be evaluated by pgalet on Pebble Sort"), { mine: true, project: "Pebble Sort" });
  assert.deepEqual(evalOf("You will evaluate pgalet on Walk on Water"), { mine: false, project: "Walk on Water" });
  assert.deepEqual(evalOf("You are ready to evaluate pgalet ( 26 minutes ago ) on Glass Harbor"), { mine: false, project: "Glass Harbor" });
});
test("évaluation : une autre phrase ne donne aucun projet", () => {
  assert.equal(evalOf("Your evaluation was cancelled"), null);
});
test("évaluation : le retard remplace « Now » une fois l'heure passée", () => {
  const dans = (minutes) => dueText(Date.now() + minutes * 6e4);
  assert.equal(dans(24), "In 24 min");
  assert.equal(dans(-0.5), "Now");
  assert.equal(dans(-5.2), "5 min late");
  assert.equal(dans(-125.2), "2 h 05 late");
  assert.equal(dans(-60 * 24 * 2 - 1), "2 days late");
});
