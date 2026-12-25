import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { bench } from "./banc.mjs";

test("le profil public ne laisse passer que ce qui est prévu", async (t) => {
  const b = await bench(t);
  await b.start();
  const alice = await b.signIn(7, "Alice");
  const banner = { id: "banner", x: 0, y: 0, w: 12, h: 9 };
  await alice.ask("PUT", "/api/profile", {
    items: [{ ...banner, secret: 1 }, { id: "notes-a", x: 0, y: 0, w: 4, h: 4 }, { id: "friends", x: 0, y: 0, w: 4, h: 4 }],
    skin: { look: "suisse", accent: "url(x)", theme: "light" }, friends: ["zoe"], boardNotes: { a: "privé" },
  });
  const { body } = await b.call("GET", "/api/profiles/ALICE");
  assert.deepEqual(body.items, [banner]);
  assert.deepEqual(body.skin, { look: "suisse", shade: "", theme: "light", accent: "", radius: 14, density: "1" });
  assert.deepEqual(Object.keys(body), ["rev", "items", "skin"]);
  assert.deepEqual((await b.call("GET", "/api/profiles")).body, { alice: body.rev });
  await alice.ask("DELETE", "/api/profile");
  assert.equal((await b.call("GET", "/api/profiles/alice")).status, 404);
});

test("un login repris par quelqu'un d'autre ne montre plus l'ancien profil", async (t) => {
  const b = await bench(t);
  await b.start();
  const first = await b.signIn(7, "alice");
  await first.ask("PUT", "/api/profile", { items: null, skin: {} });
  await b.signIn(9, "alice");
  assert.deepEqual((await b.call("GET", "/api/profiles")).body, {});
});

test("la connexion ne marche qu'avec le navigateur qui l'a commencée, et une seule fois", async (t) => {
  const b = await bench(t);
  await b.start();
  assert.equal((await b.call("GET", "/auth/start?c=court")).status, 400);
  const started = await b.call("GET", `/auth/start?c=${"a".repeat(43)}`);
  const state = new URL(started.headers.location).searchParams.get("state");
  assert.equal((await b.call("GET", `/auth/callback?state=${state}&code=7.alice`)).status, 400, "sans son cookie");
  const alice = await b.signIn(7, "alice");
  assert.equal((await alice.ask("POST", "/api/logout")).status, 200);
  assert.equal((await alice.ask("POST", "/api/sync", { since: 0, changes: {} })).status, 401);
});

test("limites : trop de demandes, corps trop gros, mauvais type", async (t) => {
  const b = await bench(t);
  await b.start();
  const [alice, bob] = [await b.signIn(7, "alice"), await b.signIn(8, "bob")];
  const sync = (person) => person.ask("POST", "/api/sync", { since: 0, changes: {} });
  for (let i = 0; i < 120; i++) assert.equal((await sync(alice)).status, 200);
  assert.equal((await sync(alice)).status, 429);
  assert.equal((await sync(bob)).status, 200, "les autres comptes continuent");
  assert.equal((await bob.ask("PUT", "/api/profile", { x: "x".repeat(100001) })).status, 413);
  assert.equal((await bob.ask("PUT", "/api/profile", "pas du JSON")).status, 400);
  const token = { authorization: "Bearer x", "content-type": "text/plain" };
  assert.equal((await b.call("PUT", "/api/profile", { headers: token, body: "{}" })).status, 401);
  for (let i = 0; i < 60; i++) await b.call("GET", "/auth/start");
  assert.equal((await b.call("GET", "/auth/start")).status, 429);
});

test("les fichiers du serveur ne sortent pas", async (t) => {
  const b = await bench(t);
  await b.start();
  for (const path of ["/server.js", "/.env", "/data/42beauty.db", "/fonts/../../server.js", "/img/..%2f..%2fserver.js", "/sauvegardes"]) {
    assert.equal((await b.call("GET", path)).status, 404, path);
  }
  const { status, headers } = await b.call("GET", "/site.css");
  assert.equal(status, 200);
  assert.equal(headers["content-type"], "text/css; charset=utf-8");
  assert.match(headers["content-security-policy"], /default-src 'none'/);
});

test("une erreur imprévue est écrite au journal et le serveur sort, pour que pm2 le relance", async (t) => {
  const b = await bench(t);
  const other = createServer();
  await new Promise((done) => { other.listen(b.port, "127.0.0.1", done); });
  t.after(() => other.close());
  assert.equal(await b.start(), false);
  assert.match(b.log, /Erreur imprévue \(uncaughtException\)[^]*EADDRINUSE/);
  assert.equal(await b.stop(), 1);
});

test("un arrêt demandé se termine proprement", async (t) => {
  const b = await bench(t);
  await b.start();
  assert.equal(await b.stop("SIGINT"), 0);
});
