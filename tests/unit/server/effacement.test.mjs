import assert from "node:assert/strict";
import { chmodSync, existsSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { bench, loginsIn, nameAgo, query } from "./banc.mjs";

// Alice et bob partagent leur profil. Deux sauvegardes et une base mise de côté les contiennent.
async function shared(t) {
  const b = await bench(t);
  await b.start();
  const [alice, bob] = [await b.signIn(7, "alice"), await b.signIn(8, "bob")];
  for (const person of [alice, bob]) {
    await person.ask("POST", "/api/sync", { since: 0, changes: { boardNotes: { texte: `secret de ${person.login}` } } });
    await person.ask("PUT", "/api/profile", { items: null, skin: { look: "suisse" } });
  }
  for (const name of b.backupNames()) rmSync(join(b.backups, name));
  b.tool("sauvegarder.mjs");
  renameSync(join(b.backups, b.backupNames()[0]), join(b.backups, nameAgo(3)));
  b.tool("sauvegarder.mjs");
  await b.stop();
  assert.equal(b.tool("restaurer.mjs", b.backupNames()[0]).status, 0);
  await b.start();
  const copies = () => [b.backups, b.aside].flatMap((folder) => readdirSync(folder).map((name) => join(folder, name)));
  assert.equal(copies().length, 3);
  return { ...b, alice, bob, copies, logOf: () => b.log };
}

test("« Tout effacer » retire la personne de la base, des sauvegardes et des bases mises de côté", async (t) => {
  const b = await shared(t);
  assert.deepEqual((await b.alice.ask("DELETE", "/api/account")).body, { ok: true });
  for (const path of [b.data, ...b.copies()]) {
    assert.deepEqual(loginsIn(path), ["bob"], path);
    for (const table of ["sessions", "saved", "profiles"]) assert.deepEqual(query(path, `SELECT 1 FROM ${table} WHERE user = 7`), []);
  }
  // Rien ne traîne non plus dans les octets des fichiers.
  for (const path of [b.data, `${b.data}-wal`, ...b.copies()]) {
    if (existsSync(path)) assert.ok(!readFileSync(path).includes("secret de alice"), path);
  }
  assert.ok(b.copies().every((path) => path.endsWith(".db")), "pas de fichier temporaire");
  assert.ok(!existsSync(b.note), "la note ne garde aucune trace");
});

test("ne plus partager retire le profil des sauvegardes, et garde les réglages", async (t) => {
  const b = await shared(t);
  assert.deepEqual((await b.alice.ask("DELETE", "/api/profile")).body, { public: false });
  for (const path of [b.data, ...b.copies()]) {
    assert.deepEqual(query(path, "SELECT user FROM profiles"), [{ user: 8 }]);
    assert.deepEqual(loginsIn(path), ["alice", "bob"]);
    assert.equal(query(path, "SELECT 1 FROM saved WHERE user = 7").length, 1);
  }
});

test("une base abîmée remplacée par une sauvegarde ne ramène pas une personne effacée", async (t) => {
  const b = await shared(t);
  await b.alice.ask("DELETE", "/api/account");
  await b.stop();
  writeFileSync(b.data, "abîmée ".repeat(2000));
  await b.start();
  assert.deepEqual(loginsIn(b.data), ["bob"]);
  assert.deepEqual(Object.keys((await b.call("GET", "/api/profiles")).body), ["bob"]);
});

test("sauvegardes impossibles à réécrire : c'est noté, respecté par une restauration, puis fini plus tard", { skip: process.getuid?.() === 0 }, async (t) => {
  const b = await shared(t);
  chmodSync(b.backups, 0o500);
  t.after(() => { if (existsSync(b.backups)) chmodSync(b.backups, 0o700); });
  assert.equal((await b.alice.ask("DELETE", "/api/account")).status, 200, "la demande n'échoue pas");
  const newest = join(b.backups, b.backupNames().at(-1));
  assert.deepEqual(loginsIn(b.data), ["bob"]);
  assert.deepEqual(loginsIn(newest), ["alice", "bob"]);
  assert.deepEqual(JSON.parse(readFileSync(b.note, "utf8")).map(({ what, user }) => [what, user]), [["account", 7]]);
  await b.stop();

  assert.equal(b.tool("restaurer.mjs", newest).status, 0);
  assert.deepEqual(loginsIn(b.data), ["bob"], "la restauration ne la ramène pas");

  chmodSync(b.backups, 0o700);
  await b.start();
  for (const path of b.copies()) assert.deepEqual(loginsIn(path), ["bob"], path);
  assert.ok(!existsSync(b.note));
});

test("une base mise de côté abîmée n'est pas réécrite, et ne bloque pas les autres", async (t) => {
  const b = await shared(t);
  const broken = join(b.aside, nameAgo(5));
  writeFileSync(broken, "abîmée ".repeat(2000));
  await b.alice.ask("DELETE", "/api/account");
  assert.match(b.logOf(), /Effacement impossible dans mises-de-cote/);
  assert.equal(readFileSync(broken, "utf8"), "abîmée ".repeat(2000));
  for (const path of b.copies()) if (path !== broken) assert.deepEqual(loginsIn(path), ["bob"]);
  assert.deepEqual(JSON.parse(readFileSync(b.note, "utf8"))[0].files, [`mises-de-cote/${broken.split("/").at(-1)}`]);
  // Le fichier supprimé à la main, la note disparaît au prochain passage.
  rmSync(broken);
  await b.stop();
  await b.start();
  assert.ok(!existsSync(b.note));
});

test("revenir après avoir tout effacé : le nouveau compte n'est pas touché par une vieille note", async (t) => {
  const b = await shared(t);
  writeFileSync(join(b.aside, nameAgo(5)), "abîmée ".repeat(2000)); // garde la note en vie
  await b.alice.ask("DELETE", "/api/account");
  await b.signIn(7, "alice");
  await b.stop();
  for (const name of b.backupNames()) rmSync(join(b.backups, name));
  await b.start(); // nouvelle sauvegarde, avec le nouveau compte
  assert.deepEqual(loginsIn(b.data), ["alice", "bob"]);
  await b.stop();
  writeFileSync(b.data, "abîmée ".repeat(2000));
  await b.start();
  assert.deepEqual(loginsIn(b.data), ["alice", "bob"]);
});
