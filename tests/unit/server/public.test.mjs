// Tout ce qui est posé sur le profil est public ; ce qui n'y est pas ne peut pas être demandé.
import assert from "node:assert/strict";
import { test } from "node:test";
import { bench } from "./banc.mjs";

const carte = (id, o) => ({ id, x: 0, y: 0, w: 6, h: 10, ...(o ? { o } : {}) });
const envoi = (...items) => ({ items, skin: {}, kept: { "notes-a1": "Ranger\nle phare", "notes-b2": "note de l'accueil", "todo-a1": [{ text: "Lire", done: true, at: 5, secret: 1 }] }, friends: ["zoe", "<b>"], boardNotes: { x: "privé" } });
const vu = async (b) => (await b.call("GET", "/api/profiles/alice")).body;

test("notes, tâches et amis : publics s'ils sont posés, introuvables sinon", async (t) => {
  const b = await bench(t);
  await b.start();
  const alice = await b.signIn(7, "alice");
  assert.deepEqual((await alice.ask("PUT", "/api/open")).body, { open: true });
  await alice.ask("PUT", "/api/profile", envoi(carte("notes-a1", { label: "Journal" }), carte("todo-a1"), carte("friends-a1"), carte("goal-a1", { hours: 30 })));
  const tout = await vu(b);
  assert.deepEqual(tout.items.map(({ id }) => id), ["notes-a1", "todo-a1", "friends-a1", "goal-a1"]);
  assert.deepEqual(tout.kept, { "notes-a1": "Ranger\nle phare", "todo-a1": [{ text: "Lire", done: true, at: 5 }] });
  assert.deepEqual(tout.friends, ["zoe"]);
  await alice.ask("PUT", "/api/profile", envoi(carte("notes-a1")));
  const moins = await vu(b);
  assert.deepEqual(Object.keys(moins).sort(), ["items", "kept", "rev", "skin"], "sans la carte, pas de liste d'amis");
  assert.doesNotMatch(JSON.stringify(moins), /zoe|accueil|privé|Lire/);
});

test("un compte pas encore prévenu : ces cartes ne sortent pas, même si l'extension les envoie", async (t) => {
  const b = await bench(t);
  await b.start();
  const alice = await b.signIn(7, "alice");
  assert.equal((await alice.ask("POST", "/api/sync", { since: 0, changes: { friends: ["zoe"] } })).body.open, false);
  await alice.ask("PUT", "/api/profile", envoi(carte("banner"), carte("notes-a1"), carte("friends-a1")));
  assert.deepEqual(await vu(b).then(({ rev, ...reste }) => Object.keys(reste).sort()), ["items", "skin"]);
  assert.doesNotMatch(JSON.stringify(await vu(b)), /notes|zoe|phare/);
  await alice.ask("PUT", "/api/open");
  const { body } = await alice.ask("POST", "/api/sync", { since: 0, changes: {} });
  assert.equal(body.open, true);
  assert.deepEqual(body.values, { friends: ["zoe"] }, "« open » n'est pas un réglage");
});

test("se déconnecter partout, et une adresse impossible", async (t) => {
  const b = await bench(t);
  await b.start();
  const [ici, ailleurs, bob] = [await b.signIn(7, "alice"), await b.signIn(7, "alice"), await b.signIn(8, "bob")];
  const etat = async (qui) => (await qui.ask("POST", "/api/sync", { since: 0, changes: {} })).status;
  assert.equal((await ici.ask("POST", "/api/logout/all")).status, 200);
  assert.deepEqual([await etat(ici), await etat(ailleurs), await etat(bob)], [401, 401, 200]);
  assert.equal((await b.call("GET", "//")).status, 400);
});
