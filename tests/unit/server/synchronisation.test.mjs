import assert from "node:assert/strict";
import { copyFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { bench, browser } from "./banc.mjs";

test("les changements passent d'un navigateur à l'autre", async (t) => {
  const b = await bench(t);
  await b.start();
  const [home, school] = [browser(await b.signIn(7, "alice")), browser(await b.signIn(7, "alice"))];
  home.values = { theme: "light", friends: ["zoe"] };
  assert.equal((await home.sync()).rev, 1);
  await school.sync();
  assert.deepEqual(school.values, home.values);
  school.values.theme = "dark";
  await school.sync();
  const answer = await home.sync();
  assert.deepEqual(answer.values, { theme: "dark" });
  assert.equal(answer.again, false);
  assert.equal((await home.sync()).rev, 2, "rien de neuf, le numéro ne bouge pas");
});

test("les réglages inconnus, trop gros ou mal écrits sont refusés", async (t) => {
  const b = await bench(t);
  await b.start();
  const alice = await b.signIn(7, "alice");
  const status = async (body) => (await alice.ask("POST", "/api/sync", body)).status;
  assert.equal(await status({ since: 0, changes: { inconnu: 1 } }), 400);
  assert.equal(await status({ since: 0, changes: {}, copy: { inconnu: 1 } }), 400);
  assert.equal(await status({ since: -1, changes: {} }), 400);
  assert.equal(await status({ since: 0, changes: [] }), 400);
  assert.equal(await status({ since: 0, changes: { friends: "x".repeat(100001) } }), 413);
  assert.equal((await b.call("POST", "/api/sync", { body: { since: 0, changes: {} } })).status, 401);
});

// Une sauvegarde au numéro 1, puis deux changements : « late » a tout vu, « middle » seulement le premier. La sauvegarde est remise.
async function goneBack(t, { old = false, tool = true } = {}) {
  const b = await bench(t);
  await b.start();
  const [late, middle, never] = [
    browser(await b.signIn(7, "alice"), { old }), browser(await b.signIn(7, "alice")), browser(await b.signIn(7, "alice")),
  ];
  late.values = { theme: "gray", look: "suisse", radius: 4 };
  await late.sync();
  for (const name of b.backupNames()) rmSync(join(b.backups, name));
  b.tool("sauvegarder.mjs");
  late.values.look = "verre";
  await late.sync();
  await middle.sync();
  late.values.look = "plan";
  late.values.friends = ["zoe"];
  await late.sync();
  assert.deepEqual([late.rev, middle.rev, never.rev], [3, 2, 0]);
  await b.stop();
  if (tool) assert.equal(b.tool("restaurer.mjs", b.backupNames()[0]).status, 0);
  else {
    for (const end of ["", "-wal", "-shm"]) rmSync(b.data + end, { force: true });
    copyFileSync(join(b.backups, b.backupNames()[0]), b.data);
  }
  await b.start();
  return { late, middle, never };
}
const ALL = { theme: "gray", look: "plan", radius: 4, friends: ["zoe"] };

for (const [title, order] of [
  ["le plus à jour passe en premier", ["late", "middle", "never"]],
  ["le plus à jour passe en dernier", ["never", "middle", "late"]],
]) {
  test(`après une restauration, rien n'est perdu : ${title}`, async (t) => {
    const all = await goneBack(t);
    for (const name of order) await all[name].sync();
    assert.deepEqual(all.late.values, ALL, "ses réglages ne reculent pas");
    for (const name of order) await all[name].sync();
    assert.deepEqual(all.middle.values, ALL);
    assert.deepEqual(all.never.values, ALL);
    assert.equal((await all.late.sync()).again, false, "la copie n'est demandée qu'une fois");
  });
}

test("après une restauration, un changement récent l'emporte sur les copies", async (t) => {
  const { late, middle, never } = await goneBack(t);
  await never.sync();
  never.values.look = "billet"; // choisi depuis la restauration
  await never.sync();
  await middle.sync();
  await late.sync();
  for (const one of [never, middle, late]) { await one.sync(); assert.deepEqual(one.values, { ...ALL, look: "billet" }); }
});

test("après une restauration, une extension d'avant la 2.9 ne perd pas ses réglages", async (t) => {
  const { late, middle } = await goneBack(t, { old: true });
  await late.sync();
  assert.deepEqual(late.values, ALL);
  await middle.sync(); // en sait moins que « late » : sa copie n'est pas demandée
  await late.sync();
  assert.deepEqual(late.values, ALL);
  late.values.look = "encre"; // et ses changements suivants passent
  await late.sync();
  await middle.sync();
  assert.equal(middle.values.look, "encre");
});

test("une sauvegarde copiée à la main, sans l'outil, ne fait pas reculer les navigateurs non plus", async (t) => {
  const { late, middle } = await goneBack(t, { tool: false });
  await late.sync();
  await middle.sync();
  assert.deepEqual(late.values, ALL);
  assert.deepEqual(middle.values, ALL);
});
