// Style à partager : ce que le lien contient, ce qu'il ne contient jamais, et ce qu'on fait d'un lien abîmé.
import assert from "node:assert/strict";
import { test } from "node:test";
import { deflateRawSync } from "node:zlib";
import "../../src/shared/clean.js";
import "../../src/shared/looks.js";
import "../../src/shared/stylecode.js";

const { PAGE, adopt, boardsOf, check, clean, decode, encode, settingsOf, styleOf } = globalThis.I42_STYLE;
const card = (id, o, more = {}) => ({ id, x: 0, y: 0, w: 12, h: 10, ...(o ? { o } : {}), ...more });
const pack = (value) => `z${deflateRawSync(Buffer.from(typeof value === "string" ? value : JSON.stringify(value))).toString("base64url")}`;
const skin = { look: "suisse", shade: "", theme: "dark", accent: "#123abc", radius: 14, density: "1", tune: { cards: "line", tint: 40 } };
const VALUES = {
  look: "suisse", accent: "#123abc", tunes: { suisse: { cards: "line", tint: 40 }, verre: { r: 3 } }, friends: ["abruine"],
  "board-home": [
    card("banner", { photo: "color", hide: ["wallet"] }), card("friends", { side: "left" }, { s: "corner" }),
    card("notes-m1abc", { label: "Mon journal", bg: "tint" }), card("goal-m2abc", { hours: 41, monthHours: 163, size: "l" }),
    card("countdown-m3abc", { label: "Permis", date: "2027-03-04", from: 17e11 }),
  ],
  "board-profile": [card("about-m4abc", { text: "Bonjour", label: "Moi" }), card("links-m5abc", { links: [["Phare", "https://phare.invalid/"]], color: "#aabbcc" })],
};
const broken = (code) => assert.rejects(decode(code), /^Error: broken$/, String(code).slice(0, 40));

test("aller et retour : le même style, dans une adresse courte", async () => {
  const style = styleOf(VALUES, "", true);
  const code = await encode(style);
  assert.match(code, /^[\w-]+$/, "rien à échapper dans une adresse");
  assert.ok(code.length < 700, `${code.length} caractères`);
  assert.deepEqual(await decode(code), style);
  assert.deepEqual(style.skin, skin);
  assert.equal(new URL(PAGE + code).pathname, "/style");
});

test("sans la disposition, il n'y a que le style", async () => {
  assert.deepEqual(await decode(await encode(styleOf(VALUES, "", false))), { v: 1, skin });
});

test("ce que la personne a écrit ne part jamais, ni la date de création des cartes", () => {
  const style = styleOf(VALUES, "", true);
  assert.doesNotMatch(JSON.stringify(style), /journal|Permis|2027|17e11|Bonjour|Moi|phare|41|163|abruine|m\dabc|"(label|text|links|date|from|hours|monthHours)"/i);
  assert.deepEqual(style.home, [
    card("banner", { photo: "color", hide: ["wallet"] }), card("friends", { side: "left" }, { s: "corner" }),
    card("notes-1", { bg: "tint" }), card("goal-2", { size: "l" }), card("countdown-3"),
  ]);
  assert.deepEqual(style.profile, [card("about-4"), card("links-5", { color: "#aabbcc" })]);
});

test("le profil garde la liste des profils publics, l'accueil a la sienne", () => {
  const all = "notes-1 todo-1 timer-1 goal-1 floors-1 next-1 agenda evals wins friends expertises marks clock-1 secret-1"
    .split(" ").map((id) => card(id));
  const { home, profile } = clean({ skin: {}, home: all, profile: all });
  assert.deepEqual(home.map(({ id }) => id), all.map(({ id }) => id).filter((id) => !["marks", "secret-1"].includes(id)));
  assert.deepEqual(profile.map(({ id }) => id), ["marks", "clock-1"]);
});

test("deux cartes d'amis : gardées à l'accueil, chacune la sienne", () => {
  const { home, profile } = clean({ skin: {}, home: [card("friends-1"), card("friends")], profile: [card("friends-1")] });
  assert.deepEqual(home.map(({ id }) => id), ["friends-1", "friends"]);
  assert.equal(profile, undefined);
  assert.deepEqual(adopt(home, [card("friends")], (type) => `${type}-neuf`).map(({ id }) => id), ["friends-neuf", "friends"]);
});

test("les étoiles masquées d'une carte suivent le style et le profil public", () => {
  const { profile } = clean({ skin: {}, profile: [card("marks", { stars: false }), card("done-1", { stars: "non" })] });
  assert.deepEqual(profile, [card("marks", { stars: false }), card("done-1")]);
});

test("la couleur « ma coalition » devient sa vraie couleur", () => {
  assert.equal(styleOf({}, "rgb(32, 163, 158)").skin.accent, "#20a39e");
  assert.equal(styleOf({ accent: "auto" }, "#20A39E").skin.accent, "#20A39E");
  assert.equal(settingsOf(styleOf({}, "")).accent, "auto", "inconnue : chacun garde la sienne");
});

test("porter un style garde les réglages des autres styles", () => {
  const next = settingsOf({ skin }, { tunes: { suisse: { r: 9 }, verre: { r: 3 } } });
  assert.deepEqual(next.tunes, { suisse: { cards: "line", tint: 40 }, verre: { r: 3 } });
  assert.deepEqual(settingsOf({ skin: { look: "" } }, { tunes: { base: { r: 9 } } }).tunes, {});
  assert.ok(!("tune" in next));
});

test("une disposition reçue garde tes textes et tes notes", () => {
  const mine = [card("todo-a"), card("notes-a", { label: "Courses", bg: "none" }), card("notes-b"), card("goal-a", { hours: 35, period: "both" })];
  const theirs = [card("banner"), card("notes-1", { bg: "tint" }), card("goal-2", { size: "s" }), card("clock-3")];
  assert.deepEqual(adopt(theirs, mine, (type) => `${type}-neuf`), [
    card("banner"), card("notes-a", { bg: "tint", label: "Courses" }), card("goal-a", { size: "s", hours: 35, period: "both" }), card("clock-neuf"),
  ]);
  const { "board-home": home } = boardsOf({ home: [card("clock-1"), card("clock-2")] });
  assert.equal(new Set(home.map(({ id }) => id)).size, 2);
  for (const { id } of home) assert.match(id, /^clock-[a-z\d]{1,16}$/);
});

test("un lien abîmé est refusé proprement", async () => {
  const code = await encode(styleOf(VALUES, "", true));
  for (const bad of ["", "z", "x123", code.slice(0, -9), code.replace("z", "j"), `${code}!`, "zAAAA", "j!!", null, undefined, 4, {}]) await broken(bad);
  for (const bad of ["pas du JSON", "null", "4", "[]", "{}", { v: 1 }, { v: 1, skin: "x" }, { v: 0, skin: {} }, { v: "1", skin: {} }]) await broken(pack(bad));
});

test("trop long : refusé, même s'il est petit une fois compressé", async () => {
  await broken(pack({ v: 1, skin: {}, pad: "a".repeat(5e6) }));
  await broken(`j${"A".repeat(20000)}`);
});

test("un style fait par une version plus récente le dit", async () => {
  await assert.rejects(decode(pack({ v: 2, skin: {} })), /newer/);
  await assert.rejects(decode(pack({ v: 1, skin: { look: "nouveau" } })), /newer/);
  assert.throws(() => check({ v: 1, skin: { look: "constructor" } }), /newer/);
});

test("un lien trafiqué ne fait passer que des valeurs prévues", async () => {
  const style = await decode(pack({
    v: 1, friends: ["x"], skin: { look: "papier", accent: "url(https://phare.invalid)", radius: 1e9, tune: { text: "Comic", hue: ["#aabbcc"] } },
    home: [card("banner", { color: "red;}", links: [["a", "javascript:alert(1)"]], hide: ["photo", ["x"], "<b>"] }), card("__proto__"), card("notes-<b>")],
  }));
  assert.deepEqual(style, {
    v: 1, skin: { look: "papier", shade: "", theme: "dark", accent: "", radius: 32, density: "1" }, home: [card("banner", { hide: ["photo"] })],
  });
});
