// Images de bannière et de profil : gardées pour leur propriétaire, montrées seulement si son profil partagé les porte.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { bench, query } from "./banc.mjs";
import "../../../src/shared/clean.js";

const { pictureId, cleanProfile } = globalThis.I42_CLEAN;
const GIF = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const ID = await pictureId(GIF);

test("une image n'est publique que si le profil partagé la porte", async (t) => {
  const b = await bench(t);
  await b.start();
  const [alice, bob] = [await b.signIn(7, "alice"), await b.signIn(8, "bob")];
  const vue = async () => (await b.call("GET", `/api/profiles/alice/pictures/${ID}`)).status;
  assert.deepEqual((await alice.ask("PUT", "/api/pictures/banner", { data: GIF })).body, { id: ID });
  assert.deepEqual((await alice.ask("POST", "/api/sync", { since: 0, changes: {} })).body.pictures, { banner: ID });
  assert.deepEqual((await alice.ask("GET", "/api/pictures/banner")).body, { data: GIF });
  assert.equal((await bob.ask("GET", "/api/pictures/banner")).status, 404);
  assert.equal((await b.call("GET", "/api/pictures/banner")).status, 401);
  assert.equal(await vue(), 404, "pas partagée");
  await alice.ask("PUT", "/api/profile", { items: null, skin: {} });
  assert.equal(await vue(), 404, "profil partagé sans image");
  await alice.ask("PUT", "/api/profile", { items: null, skin: {}, more: { pictures: { photo: ID } } });
  assert.equal(await vue(), 404, "annoncée à une autre place");
  await alice.ask("PUT", "/api/profile", { items: null, skin: {}, more: { pictures: { banner: ID } } });
  assert.deepEqual((await b.call("GET", `/api/profiles/alice/pictures/${ID}`)).body, { data: GIF });
  await alice.ask("DELETE", "/api/profile");
  assert.equal(await vue(), 404, "plus partagée");
  assert.deepEqual((await alice.ask("DELETE", "/api/pictures/banner")).body, { ok: true });
  assert.deepEqual((await alice.ask("POST", "/api/sync", { since: 0, changes: {} })).body.pictures, {});
});

test("seules de vraies images, pas trop grosses, sont gardées", async (t) => {
  const b = await bench(t);
  await b.start();
  const alice = await b.signIn(7, "alice");
  for (const data of [undefined, 4, "", "data:image/svg+xml;base64,PHN2Zz4=", "data:text/html;base64,PGI+", `${GIF}"><b>`, `data:image/png;base64,${"A".repeat(4.22e6)}`]) {
    assert.equal((await alice.ask("PUT", "/api/pictures/photo", { data })).status, 400, String(data).slice(0, 40));
  }
  assert.equal((await alice.ask("PUT", "/api/pictures/fond", { data: GIF })).status, 404);
});

test("un GIF de 3 Mo passe, aller et retour", async (t) => {
  const b = await bench(t);
  await b.start();
  const alice = await b.signIn(7, "alice");
  const data = `data:image/gif;base64,${Buffer.alloc(3 * 1024 * 1024, 71).toString("base64")}`;
  assert.equal((await alice.ask("PUT", "/api/pictures/banner", { data })).status, 200);
  assert.equal((await alice.ask("GET", "/api/pictures/banner")).body.data, data);
});

test("« Tout effacer » emporte aussi les images, dans la base et les sauvegardes", async (t) => {
  const b = await bench(t);
  await b.start();
  const alice = await b.signIn(7, "alice");
  await alice.ask("PUT", "/api/pictures/photo", { data: GIF });
  b.tool("sauvegarder.mjs");
  await alice.ask("DELETE", "/api/account");
  for (const path of [b.data, ...b.backupNames().map((name) => join(b.backups, name))]) {
    assert.deepEqual(query(path, "SELECT 1 FROM pictures"), []);
    assert.ok(!existsSync(path) || !readFileSync(path).includes(GIF.slice(30)));
  }
});

test("dans un profil, seules des empreintes et des liens directs en https passent", () => {
  assert.deepEqual(cleanProfile({ skin: {}, more: { pictures: { banner: ID, photo: "https://x.invalid/a.png", fond: ID } } }).more, { pictures: { banner: ID, photo: "https://x.invalid/a.png" } });
  assert.deepEqual(cleanProfile({ skin: {}, more: { pictures: { banner: ID, photo: "http://x.invalid/a.png" } } }).more, { pictures: { banner: ID } });
  assert.equal(cleanProfile({ skin: {}, more: { pictures: { banner: "url(x)" } } }).more, undefined);
});
