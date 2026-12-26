import assert from "node:assert/strict";
import { mkdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { bench, DAY, loginsIn, nameAgo } from "./banc.mjs";

const mode = (path) => (statSync(path).mode & 0o777).toString(8);

test("une sauvegarde au premier démarrage, privée, et sa date dans /health", async (t) => {
  const b = await bench(t);
  assert.ok(await b.start());
  const [name, ...others] = b.backupNames();
  assert.match(name, /^42beauty-\d{4}-\d\d-\d\d_\d\d-\d\d-\d\d-\d{3}\.db$/);
  assert.deepEqual(others, [], "ni deuxième sauvegarde, ni fichier temporaire");
  assert.equal(mode(b.backups), "700");
  assert.equal(mode(join(b.backups, name)), "600");
  const { body } = await b.call("GET", "/health");
  assert.deepEqual(Object.keys(body), ["ok", "storage", "backup"]);
  assert.ok(Math.abs(Date.now() - Date.parse(body.backup)) < 60000);
});

test("au redémarrage : rien si la dernière a moins de 24 h, une nouvelle sinon", async (t) => {
  const b = await bench(t);
  await b.start();
  await b.signIn(7, "alice");
  await b.stop();
  await b.start();
  assert.equal(b.backupNames().length, 1);
  await b.stop();
  renameSync(join(b.backups, b.backupNames()[0]), join(b.backups, nameAgo(1.1)));
  await b.start();
  const names = b.backupNames();
  assert.equal(names.length, 2);
  assert.deepEqual(names.map((name) => loginsIn(join(b.backups, name))), [[], ["alice"]]);
});

test("une date dans le futur n'arrête pas les sauvegardes", async (t) => {
  const b = await bench(t);
  await b.start();
  await b.stop();
  renameSync(join(b.backups, b.backupNames()[0]), join(b.backups, nameAgo(-400)));
  await b.start();
  assert.equal(b.backupNames().length, 2);
  assert.ok(Date.parse((await b.call("GET", "/health")).body.backup) < Date.now() + DAY);
});

test("une sauvegarde impossible ne fait pas tomber le serveur", async (t) => {
  const b = await bench(t);
  await b.start();
  await b.stop();
  rmSync(b.backups, { recursive: true });
  writeFileSync(b.backups, "un fichier à la place du dossier");
  assert.ok(await b.start());
  assert.match(b.log, /Sauvegarde ratée/);
  const { status, body } = await b.call("GET", "/health");
  assert.equal(status, 200);
  assert.deepEqual(body, { ok: true, storage: true, backup: null });
  await b.signIn(7, "alice");
});

test("l'outil sauvegarde pendant que le serveur tourne, et la rotation passe", async (t) => {
  const b = await bench(t);
  await b.start();
  const alice = await b.signIn(7, "alice");
  await alice.ask("POST", "/api/sync", { since: 0, changes: { theme: "light" } });
  mkdirSync(b.backups, { recursive: true });
  for (let day = 1; day <= 60; day++) writeFileSync(join(b.backups, nameAgo(day)), "");
  writeFileSync(join(b.backups, "à moi.txt"), "");
  const { status, out } = b.tool("sauvegarder.mjs");
  assert.equal(status, 0, out);
  assert.match(out, /comptes : 1/);
  const names = b.backupNames().filter((name) => name.endsWith(".db"));
  assert.equal(names.length, 11);
  assert.deepEqual(loginsIn(join(b.backups, names.at(-1))), ["alice"]);
  assert.ok(b.backupNames().includes("à moi.txt"), "un fichier inconnu n'est pas touché");
});
