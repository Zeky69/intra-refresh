// Taille d'une équipe, lue dans le résumé d'un projet. node --test tests/unit/equipe.test.mjs
import assert from "node:assert/strict";
import test from "node:test";

await import("../../src/projects/page/text.js");
const { teamSize } = globalThis.I42.projectPage.text;

test("équipe : un minimum et un maximum, ou un seul nombre", () => {
  assert.deepEqual(teamSize(["\nGroup\n– about 175 hours\n– 21630 XP\n", "\nYour team must contain between 2 and 3 students\n"]), [2, 3]);
  assert.deepEqual(teamSize(["Your team must contain between 2 and 2 students"]), [2, 2]);
  assert.deepEqual(teamSize(["Your team must contain exactly 4 students"]), [4, 4]);
});
test("équipe : un projet seul, et une page qui n'en dit rien", () => {
  assert.deepEqual(teamSize(["Solo – about 70 hours – 462 XP"]), [1, 1]);
  assert.equal(teamSize(["Group – about 70 hours", undefined]), null);
});
