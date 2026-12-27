// La marque à côté du login : tous les comptes, mais personne avant d'en avoir été informé.
import assert from "node:assert/strict";
import { test } from "node:test";
import { bench } from "./banc.mjs";
import { fakeSupabase } from "./faux-supabase.mjs";

const lire = async (person) => (await person.ask("POST", "/api/sync", { since: 0, changes: {} })).body;
const liste = async (b) => (await b.call("GET", "/api/marks")).body;

test("un compte entre dans la liste une fois informé, et en sort quand il est effacé", async (t) => {
  const b = await bench(t);
  await b.start();
  const [alice, bob] = [await b.signIn(7, "alice"), await b.signIn(8, "bob")];
  await bob.ask("PUT", "/api/profile", { items: null, skin: {} });
  assert.deepEqual(await liste(b), [], "même en partageant son style");
  assert.equal((await lire(alice)).mark, false);
  assert.deepEqual((await alice.ask("PUT", "/api/mark")).body, { mark: true });
  assert.deepEqual(await liste(b), ["alice"]);
  const lu = await lire(alice);
  assert.equal(lu.mark, true);
  assert.deepEqual(lu.values, {}, "ce n'est pas un réglage synchronisé");
  assert.equal((await b.signIn(7, "alice")).saved, false, "la marque seule ne fait pas croire à une page enregistrée");
  await bob.ask("PUT", "/api/mark");
  await bob.ask("DELETE", "/api/account");
  assert.deepEqual(await liste(b), ["alice"]);
  await b.signIn(9, "alice"); // login repris par quelqu'un d'autre, pas encore informé
  assert.deepEqual(await liste(b), []);
});

test("il faut être connecté, et la synchronisation n'y touche pas", async (t) => {
  const b = await bench(t);
  await b.start();
  const alice = await b.signIn(7, "alice");
  assert.equal((await b.call("PUT", "/api/mark")).status, 401);
  assert.equal((await alice.ask("POST", "/api/sync", { since: 0, changes: { mark: true } })).status, 400);
  assert.deepEqual(await liste(b), []);
});

test("avec Supabase : noté là-bas avant la réponse, sans nouvelle table", async (t) => {
  const far = await fakeSupabase(t);
  far.tables.counts.set('["downloads"]', { name: "downloads", n: 4 });
  const b = await bench(t, far.env);
  await b.start();
  const alice = await b.signIn(7, "alice");
  await alice.ask("PUT", "/api/mark");
  assert.deepEqual(far.rows("saved").map(({ key, value }) => [key, value]), [["mark", "true"]]);
  await b.stop();
  await b.start();
  assert.deepEqual(await liste(b), ["alice"]);
});
