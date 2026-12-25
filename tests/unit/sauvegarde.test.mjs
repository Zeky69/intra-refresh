// Sauvegarde dans un fichier : tout revient, rien d'étranger n'entre.
import assert from "node:assert/strict";
import { test } from "node:test";
import "../../src/shared/clean.js";
import "../../src/shared/defaults.js";
import "../../src/shared/looks.js";
import "../../src/shared/stylecode.js";
import "../../src/shared/backup.js";

globalThis.chrome = { storage: {} }; // store.js le lit en se chargeant
const { KEYS: SYNCED } = await import("../../src/background/store.js");
const { KEYS, backupFile, cleanValues, read, styleFile } = globalThis.I42_FILES;
const card = (id, o) => ({ id, x: 0, y: 0, w: 12, h: 10, ...(o ? { o } : {}) });
const FULL = {
  on: true, theme: "gray", accent: "#123abc", radius: 9, density: "1.25", track: false, calendar: true, skills: false, look: "papier", shade: "dark",
  tunes: { base: { r: 3 }, papier: { cards: "line", tint: 40, hue: "#112233" } }, holy: { names: "out", tint: "#00babc" },
  fx: { frame: "neon", bg: "courants", bgSpeed: 150 },
  profileStyle: { look: "neon", shade: "", theme: "dark", accent: "auto", radius: 14, density: "1", tunes: {}, fx: { cursor: "epee" } },
  deco: { stickers: [{ k: "phare", x: 500, y: 40, s: 80, r: -12 }], drawing: [{ c: "#123abc", w: 4, p: [0, 0, 500, 1000] }], pictures: { photo: "a".repeat(32) } },
  pictureFiles: { ["a".repeat(32)]: "data:image/webp;base64,UklGRg==" },
  plain: { clusters: true, graph: true },
  friendsCard: true, seeOthers: false, palette: false, friends: ["abruine", "c-dune"],
  "board-home": [
    card("banner", { photo: "plain", dim: 40 }), card("notes-a1", { label: "Mon journal \u200e" }), card("goal-b2", { hours: 35, monthHours: 140, days: "work" }),
    card("links-c3", { links: [["Phare", "https://phare.invalid/a?b#c"], ["", ""]] }), card("avenir-d4", { choses: ["a", 2, true] }),
  ],
  "board-profile": [card("about-e5", { text: "Bonjour\nle phare" }), card("countdown-f6", { date: "2027-03-04", from: 17e11 })],
  boardNotes: { "notes-a1": "Ranger\nle phare", "todo-b2": [{ text: "Lire", done: true, at: 5 }], "timer-c3": { left: 900 }, "timer-d4": { end: 17e11 } },
};

test("la sauvegarde contient chaque réglage synchronisé, la recherche rapide et les images", () => {
  assert.deepEqual([...KEYS].sort(), [...SYNCED, "palette", "pictureFiles"].sort());
  for (const key of Object.keys(globalThis.I42_DEFAULTS)) assert.ok(KEYS.includes(key), key);
});

test("aller et retour : rien n'est perdu", () => {
  const found = read(backupFile(FULL, "2.9.0", 17e11));
  assert.deepEqual(found, { kind: "backup", at: 17e11, values: FULL, refused: [] });
  assert.deepEqual(cleanValues(globalThis.I42_DEFAULTS), { values: globalThis.I42_DEFAULTS, refused: [] });
});

test("ce qui n'était pas réglé est noté, pour revenir à la valeur par défaut", () => {
  const { values } = read(backupFile({ look: "encre" }, "2.9.0"));
  assert.equal(values.look, "encre");
  assert.equal(values["board-home"], null);
  assert.deepEqual(Object.keys(values).sort(), [...KEYS].sort());
});

test("jamais de compte ni de jeton, à l'écriture comme à la lecture", () => {
  const file = backupFile({ ...FULL, account: { token: "SECRET", login: "abruine" }, signing: { verifier: "SECRET" } }, "2.9.0");
  assert.doesNotMatch(file, /SECRET|token|account|signing/);
  const forged = JSON.parse(file);
  forged.values.account = { token: "SECRET" };
  assert.ok(!("account" in read(JSON.stringify(forged)).values));
});

test("un réglage illisible est laissé de côté, les autres passent", () => {
  const { values, refused } = cleanValues({
    look: "constructor", accent: "red;}", radius: "9", on: "oui", tunes: [], friends: "abruine", boardNotes: "x", theme: "light", inconnu: 1,
  });
  assert.deepEqual(values, { theme: "light" });
  assert.deepEqual(refused.sort(), ["accent", "boardNotes", "friends", "look", "on", "radius", "tunes"]);
  assert.deepEqual(cleanValues(null).values, {});
});

test("à l'intérieur aussi : cartes, liens, notes et amis de la mauvaise forme sont retirés", () => {
  const { values } = cleanValues({
    "board-home": [card("constructor"), card("<b>"), null, card("links-a", {
       links: [["a", "javascript:alert(1)"], ["b", "https://b.invalid"], "c"], color: "red", trop: { a: 1 },
    })],
    boardNotes: { "notes-a": "ok", "<b>": "non", "todo-a": [{ text: 4, at: 1 }, { text: "ok", at: 1 }], "timer-a": { end: "x" }, constructor: "non" },
    friends: ["abruine", "abruine", "../x", 4], holy: { names: "out", back: "url(x)" }, tunes: { base: { cards: "line", mal: 1 }, constructor: { r: 1 } },
  });
  assert.deepEqual(values["board-home"], [card("links-a", { links: [["b", "https://b.invalid"]] })]);
  assert.deepEqual(values.boardNotes, { "notes-a": "ok", "todo-a": [{ text: "ok", done: false, at: 1 }] });
  assert.deepEqual([values.friends, values.holy, values.tunes], [["abruine"], { names: "out" }, { base: { cards: "line" } }]);
});

test("trop gros : refusé", () => {
  const friends = Array.from({ length: 900 }, (_, i) => `personne${i}`);
  assert.deepEqual(cleanValues({ friends, boardNotes: { "notes-a": "a".repeat(3e6) } }), { values: {}, refused: ["friends", "boardNotes"] });
  assert.throws(() => read(" ".repeat(5e6)), /broken/);
});

test("les deux sortes de fichiers sont reconnues, le reste est refusé", () => {
  const style = { v: 1, skin: { look: "encre", shade: "", theme: "dark", accent: "", radius: 14, density: "1" }, home: [card("banner")] };
  assert.deepEqual(read(styleFile(style)), { kind: "style", style });
  const ours = (rest) => JSON.stringify({ app: "intra-refresh", ...rest });
  for (const bad of ["", "{", "null", "[]", "{}", '{"app":"autre","kind":"style"}', ours(), ours({ kind: "backup" }), ours({ kind: "style", v: 1 })]) {
    assert.throws(() => read(bad), /broken/, bad);
  }
  assert.throws(() => read('{"app":"intra-refresh","kind":"backup","v":2,"values":{"on":true}}'), /newer/);
});
