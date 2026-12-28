import assert from "node:assert/strict";
import { chmodSync, copyFileSync, existsSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { bench, loginsIn, nameAgo, query } from "./banc.mjs";

// Un serveur arrêté : alice est dans la base et dans la sauvegarde, bob seulement dans la base.
async function stopped(t) {
  const b = await bench(t);
  await b.start();
  const alice = await b.signIn(7, "alice");
  await alice.ask("POST", "/api/sync", { since: 0, changes: { theme: "light", friends: ["zoe"] } });
  await alice.ask("PUT", "/api/profile", { items: null, skin: { look: "suisse" } });
  for (const name of b.backupNames()) rmSync(join(b.backups, name));
  assert.equal(b.tool("sauvegarder.mjs").status, 0);
  await b.signIn(8, "bob");
  await b.stop();
  return { ...b, alice, saved: join(b.backups, b.backupNames()[0]), logOf: () => b.log };
}
const asideOf = (b) => { try { return readdirSync(b.aside).filter((name) => name.endsWith(".db")); } catch { return []; } };

test("base illisible : mise de côté telle quelle, la sauvegarde est remise", async (t) => {
  const b = await stopped(t);
  const broken = Buffer.from("n'importe quoi ".repeat(3000));
  writeFileSync(b.data, broken);
  assert.ok(await b.start());
  assert.match(b.logOf(), /BASE ABÎMÉE/);
  assert.deepEqual(readFileSync(join(b.aside, asideOf(b)[0])), broken);
  assert.equal((statSync(b.data).mode & 0o777).toString(8), "600");
  // Réglages, connexion et profil public sont revenus.
  const { body } = await b.alice.ask("POST", "/api/sync", { since: 0, changes: {} });
  assert.deepEqual(body.values, { theme: "light", friends: ["zoe"] });
  assert.equal((await b.call("GET", "/api/profiles/alice")).body.skin.look, "suisse");
});

test("base abîmée au milieu du fichier", async (t) => {
  const b = await stopped(t);
  const bytes = readFileSync(b.data);
  bytes.fill(0xff, 4096, 4096 * 6);
  writeFileSync(b.data, bytes);
  assert.ok(await b.start());
  assert.match(b.logOf(), /BASE ABÎMÉE/);
  assert.deepEqual(loginsIn(b.data), ["alice"]);
  assert.equal(asideOf(b).length, 1);
});

test("base absente ou vide : la sauvegarde est remise", async (t) => {
  const b = await stopped(t);
  rmSync(b.data);
  assert.ok(await b.start());
  assert.match(b.logOf(), /BASE ABSENTE/);
  assert.deepEqual(loginsIn(b.data), ["alice"]);
  await b.stop();
  writeFileSync(b.data, "");
  assert.ok(await b.start());
  assert.match(b.logOf(), /BASE VIDE/);
  assert.deepEqual(loginsIn(b.data), ["alice"]);
});

test("une base saine n'est jamais remplacée, même avec moins de comptes que la sauvegarde", async (t) => {
  const b = await stopped(t);
  query(b.data, "DELETE FROM users");
  assert.ok(await b.start());
  assert.deepEqual(loginsIn(b.data), []);
  assert.deepEqual(asideOf(b), []);
});

test("arrêt brutal : les dernières écritures sont là, rien n'est restauré", async (t) => {
  const b = await bench(t);
  await b.start();
  await b.signIn(7, "alice");
  await b.stop("SIGKILL");
  assert.ok(existsSync(`${b.data}-wal`));
  assert.ok(await b.start());
  assert.deepEqual(loginsIn(b.data), ["alice"]);
  assert.deepEqual(asideOf(b), []);
});

test("base inaccessible (droits) : le serveur s'arrête sans toucher à rien", { skip: process.getuid?.() === 0 }, async (t) => {
  const b = await stopped(t);
  chmodSync(b.data, 0);
  assert.equal(await b.start({ mayFail: true }), false);
  chmodSync(b.data, 0o600);
  assert.deepEqual(loginsIn(b.data), ["alice", "bob"]);
  assert.deepEqual(asideOf(b), []);
});

test("la dernière sauvegarde est abîmée aussi : la précédente sert", async (t) => {
  const b = await stopped(t);
  renameSync(b.saved, join(b.backups, nameAgo(2)));
  writeFileSync(join(b.backups, nameAgo(1)), "abîmée ".repeat(2000));
  writeFileSync(b.data, "abîmée ".repeat(2000));
  assert.ok(await b.start());
  assert.match(b.logOf(), /inutilisable/);
  assert.deepEqual(loginsIn(b.data), ["alice"]);
});

test("aucune sauvegarde valide : base mise de côté, le serveur repart à vide", async (t) => {
  const b = await stopped(t);
  rmSync(b.saved);
  writeFileSync(b.data, "abîmée ".repeat(2000));
  assert.ok(await b.start());
  assert.match(b.logOf(), /aucune sauvegarde valide/);
  assert.equal(asideOf(b).length, 1);
  await b.signIn(7, "alice");
});

test("restaurer.mjs : liste, refuse si le serveur tourne, remet et garde l'ancienne base", async (t) => {
  const b = await stopped(t);
  const name = b.backupNames()[0];
  const list = b.tool("restaurer.mjs");
  assert.equal(list.status, 0);
  assert.match(list.out, new RegExp(`${name}.*comptes : 1`));
  assert.deepEqual(loginsIn(b.data), ["alice", "bob"], "lister ne change rien");

  await b.start();
  const refused = b.tool("restaurer.mjs", name);
  assert.equal(refused.status, 1);
  assert.match(refused.out, /pm2 stop 42beauty/);
  await b.stop();

  const done = b.tool("restaurer.mjs", name);
  assert.equal(done.status, 0, done.out);
  assert.deepEqual(loginsIn(b.data), ["alice"]);
  assert.deepEqual(loginsIn(join(b.aside, asideOf(b)[0])), ["alice", "bob"]);
  assert.ok(await b.start());
  assert.equal((await b.alice.ask("POST", "/api/sync", { since: 0, changes: {} })).status, 200);
});

test("restaurer.mjs : fichier abîmé, inconnu ou venu d'ailleurs", async (t) => {
  const b = await stopped(t);
  const bad = nameAgo(3);
  writeFileSync(join(b.backups, bad), "abîmée ".repeat(2000));
  assert.match(b.tool("restaurer.mjs", bad).out, /inutilisable/);
  assert.match(b.tool("restaurer.mjs", "rien.db").out, /introuvable/);
  const elsewhere = join(b.folder, "ailleurs.db");
  copyFileSync(b.saved, elsewhere);
  assert.match(b.tool("restaurer.mjs", elsewhere).out, /--copie-exterieure/);
  assert.deepEqual(loginsIn(b.data), ["alice", "bob"]);
  assert.equal(b.tool("restaurer.mjs", elsewhere, "--copie-exterieure").status, 0);
  assert.deepEqual(loginsIn(b.data), ["alice"]);
});
