// Avec Supabase : tout y est écrit avant la réponse, la copie locale répond aux lectures, et une panne ne perd rien.
import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { createServer } from "node:http";
import { test } from "node:test";
import { bench, query } from "./banc.mjs";
import { fakeSupabase } from "./faux-supabase.mjs";
import "../../../src/shared/clean.js";

const GIF = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const ID = await globalThis.I42_CLEAN.pictureId(GIF);
async function ready(t) {
  const far = await fakeSupabase(t);
  far.tables.counts.set('["downloads"]', { name: "downloads", n: 4 });
  const b = await bench(t, far.env);
  await b.start();
  return { far, b };
}
const until = async (ok) => { for (let i = 0; i < 300; i += 1) { if (await ok()) return true; await new Promise((done) => { setTimeout(done, 50); }); } return false; };

test("chaque écriture est sur Supabase avant la réponse, et un serveur neuf retrouve tout", async (t) => {
  const { far, b } = await ready(t);
  const alice = await b.signIn(7, "alice");
  assert.deepEqual(far.rows("users").map(({ login }) => login), ["alice"]);
  await alice.ask("POST", "/api/sync", { since: 0, changes: { theme: "dark", look: "verre" } });
  assert.deepEqual(far.rows("saved").map(({ key, value }) => [key, value]), [["theme", '"dark"'], ["look", '"verre"']]);
  await alice.ask("PUT", "/api/profile", { items: null, skin: {} });
  assert.equal(far.rows("profiles").length, 1);
  await b.stop();
  for (const end of ["", "-wal", "-shm"]) rmSync(b.data + end, { force: true });
  rmSync(b.backups, { recursive: true, force: true });
  await b.start();
  assert.deepEqual((await alice.ask("POST", "/api/sync", { since: 0, changes: {} })).body.values, { theme: "dark", look: "verre" });
  assert.deepEqual(Object.keys((await b.call("GET", "/api/profiles")).body), ["alice"]);
});

test("les lectures ne demandent rien à Supabase", async (t) => {
  const { far, b } = await ready(t);
  const alice = await b.signIn(7, "alice");
  await alice.ask("PUT", "/api/profile", { items: null, skin: {} });
  far.calls.length = 0;
  for (const path of ["/", "/fr", "/api/profiles", "/api/profiles/alice", "/health"]) await b.call("GET", path);
  await alice.ask("POST", "/api/sync", { since: 0, changes: {} });
  assert.deepEqual(far.calls, []);
});

test("une image va dans le stockage de fichiers, jamais dans la base, et son fichier part avec elle", async (t) => {
  const { far, b } = await ready(t);
  const alice = await b.signIn(7, "alice");
  assert.deepEqual((await alice.ask("PUT", "/api/pictures/banner", { data: GIF })).body, { id: ID });
  assert.deepEqual([...far.files.keys()], [`7/banner-${ID}`]);
  assert.deepEqual(far.rows("pictures"), [{ user: 7, kind: "banner", id: ID }]);
  assert.deepEqual(query(b.data, "SELECT data FROM pictures"), [{ data: "" }]);
  assert.deepEqual((await alice.ask("GET", "/api/pictures/banner")).body, { data: GIF });
  await alice.ask("PUT", "/api/profile", { items: null, skin: {}, more: { pictures: { banner: ID } } });
  assert.deepEqual((await b.call("GET", `/api/profiles/alice/pictures/${ID}`)).body, { data: GIF });
  far.calls.length = 0;
  await b.call("GET", `/api/profiles/alice/pictures/${ID}`);
  assert.deepEqual(far.calls, [], "gardée en mémoire");
  await alice.ask("DELETE", "/api/pictures/banner");
  assert.ok(await until(() => far.files.size === 0));
});

test("« Tout effacer » vide aussi Supabase et les fichiers", async (t) => {
  const { far, b } = await ready(t);
  const alice = await b.signIn(7, "alice");
  await alice.ask("POST", "/api/sync", { since: 0, changes: { theme: "dark" } });
  await alice.ask("PUT", "/api/pictures/photo", { data: GIF });
  assert.deepEqual((await alice.ask("DELETE", "/api/account")).body, { ok: true });
  for (const name of ["users", "sessions", "saved", "pictures"]) assert.deepEqual(far.rows(name), [], name);
  assert.ok(await until(() => far.files.size === 0));
});

test("Supabase en panne : on lit, on n'écrit pas, personne n'est déconnecté, et tout repart seul", async (t) => {
  const { far, b } = await ready(t);
  const alice = await b.signIn(7, "alice");
  await alice.ask("POST", "/api/sync", { since: 0, changes: { theme: "dark" } });
  far.down = true;
  assert.equal((await alice.ask("POST", "/api/sync", { since: 1, changes: { theme: "light" } })).status, 503);
  assert.equal((await b.call("GET", "/fr")).status, 200);
  assert.equal((await b.call("GET", "/health")).body.storage, false);
  await b.stop();
  await b.start(); // le site démarre même sans Supabase
  assert.equal((await b.call("GET", "/fr")).status, 200);
  assert.equal((await alice.ask("GET", "/api/pictures/photo")).status, 404, "toujours connectée");
  far.down = false;
  assert.ok(await until(async () => (await b.call("GET", "/health")).body.storage));
  assert.deepEqual((await alice.ask("POST", "/api/sync", { since: 0, changes: {} })).body.values, { theme: "dark" }, "l'écriture refusée n'est pas restée");
});

test("des écritures en même temps arrivent toutes", async (t) => {
  const { far, b } = await ready(t);
  const people = await Promise.all(Array.from({ length: 12 }, (_, i) => b.signIn(100 + i, `p${i}`)));
  far.slow = 30;
  const done = await Promise.all(people.map((one, i) => one.ask("POST", "/api/sync", { since: 0, changes: { accent: `n${i}` } })));
  assert.ok(done.every(({ status }) => status === 200));
  assert.deepEqual(far.rows("saved").map(({ value }) => value).sort(), people.map((_, i) => `"n${i}"`).sort());
});

test("un Supabase vide n'efface pas la base d'ici ; l'outil la copie, puis le serveur s'en sert", async (t) => {
  const far = await fakeSupabase(t);
  const old = await bench(t);
  await old.start();
  const alice = await old.signIn(7, "alice");
  await alice.ask("POST", "/api/sync", { since: 0, changes: { theme: "dark" } });
  await alice.ask("PUT", "/api/pictures/photo", { data: GIF });
  await old.stop();
  const b = await bench(t, { ...far.env, DATA: old.data });
  await b.start();
  assert.match(b.log, /Supabase est vide/);
  assert.equal(query(old.data, "SELECT login FROM users").length, 1);
  assert.match((await b.toolLater("vers-supabase.mjs")).out, /Le serveur tourne/);
  await b.stop();
  const copied = await b.toolLater("vers-supabase.mjs");
  assert.equal(copied.status, 0, copied.out);
  assert.match(copied.out, /users : 1.*fichiers envoyés : 1/);
  assert.equal((await b.toolLater("vers-supabase.mjs")).status, 1, "refuse une deuxième fois");
  await b.start();
  const headers = { authorization: `Bearer ${alice.token}` };
  assert.deepEqual((await b.call("GET", "/api/pictures/photo", { headers })).body, { data: GIF });
  assert.match((await b.call("GET", "/fr")).body, /1 personne utilise 42 Intra Refresh/);
});

test("le site dit combien de personnes ont un compte, et combien de téléchargements GitHub a comptés", async (t) => {
  const far = await fakeSupabase(t);
  far.tables.counts.set('["downloads"]', { name: "downloads", n: 0 });
  const asset = (name, n) => ({ name, download_count: n });
  const github = createServer((request, response) => {
    const first = request.url.endsWith("page=1");
    const filler = Array.from({ length: 98 }, () => ({ assets: [] }));
    response.end(JSON.stringify(first ? [{ assets: [asset("a.zip", 20), asset("a.crx", 5), asset("updates.xml", 900)] }, { assets: [asset("b.zip", 3)] }, ...filler] : [{ assets: [asset("c.zip", 2)] }]));
  });
  await new Promise((done) => { github.listen(0, "127.0.0.1", done); });
  t.after(() => github.close());
  const b = await bench(t, { ...far.env, GITHUB_REPO: "essai/essai", GITHUB_API: `http://127.0.0.1:${github.address().port}` });
  await b.start();
  const line = async (lang) => (await b.call("GET", `/${lang}`)).body.match(/fine count">([^<]*)/)?.[1];
  assert.ok(await until(async () => await line("fr") === "30 téléchargements"));
  const alice = await b.signIn(7, "alice");
  await b.signIn(7, "alice"); // un deuxième navigateur : toujours une personne
  assert.equal(await line("fr"), "1 personne utilise 42 Intra Refresh · 30 téléchargements");
  await b.signIn(8, "bob");
  assert.equal(await line("en"), "2 people use 42 Intra Refresh · 30 downloads");
  await alice.ask("DELETE", "/api/account");
  assert.equal(await line("fr"), "1 personne utilise 42 Intra Refresh · 30 téléchargements");
  assert.deepEqual(far.rows("counts"), [{ name: "downloads", n: 30 }]);
});
