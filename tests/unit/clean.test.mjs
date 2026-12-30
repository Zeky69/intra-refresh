// Filtre des profils publics : ce qui n'est pas permis est retiré, avant l'envoi comme avant l'affichage.
import assert from "node:assert/strict";
import { test } from "node:test";
import "../../src/shared/clean.js";
import "../../src/shared/looks.js";

const { cleanProfile } = globalThis.I42_CLEAN;
const carte = (id, plus = {}) => ({ id, x: 0, y: 0, w: 12, h: 10, ...plus });
const garder = (...items) => cleanProfile({ items })?.items ?? [];
const option = (cle, valeur) => garder(carte("about-a1", { o: { [cle]: valeur } }))[0].o?.[cle];

test("les cartes de l'accueil ne sortent jamais, et les cartes personnelles seulement si la personne le sait", () => {
  assert.deepEqual(garder(...["friends", "agenda", "evals", "event-a1"].map((id) => carte(id)), carte("banner")).map(({ id }) => id), ["banner"]);
  const perso = ["friends-a1", "notes-a1", "todo-a1", "goal-a1", "timer-a1"];
  const profil = { items: perso.map((id) => carte(id)), kept: { "notes-a1": "journal", "timer-a1": { left: 60 } }, friends: ["abruine"] };
  assert.deepEqual(cleanProfile(profil).items.map(({ id }) => id), perso);
  assert.deepEqual(cleanProfile(profil, { open: false }).items, null);
  assert.doesNotMatch(JSON.stringify(cleanProfile(profil, { open: false })), /journal|abruine/);
});

test("le contenu ne sort qu'avec sa carte, et bien rangé", () => {
  const kept = { "notes-a1": "ici", "notes-b2": "ailleurs", "todo-a1": [{ text: "Lire", done: 1, at: 5, secret: 1 }, { text: 4 }], "timer-a1": { end: "x" }, banner: "piège", constructor: "piège" };
  const avec = (...ids) => cleanProfile({ items: ids.map((id) => carte(id)), kept, friends: ["abruine", "<b>", 4, "abruine"] });
  assert.deepEqual(avec("notes-a1", "todo-a1", "timer-a1", "banner").kept, { "notes-a1": "ici", "todo-a1": [{ text: "Lire", done: true, at: 5 }] });
  assert.equal(avec("notes-a1").friends, undefined);
  assert.deepEqual(avec("friends-a1").friends, ["abruine"]);
  assert.equal(avec("banner").kept, undefined);
  const gros = cleanProfile({ items: Array.from({ length: 30 }, (_, i) => carte(`notes-${i}`)), kept: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`notes-${i}`, "a".repeat(5e4)])) });
  assert.ok(JSON.stringify(gros).length < 3e5, "le serveur l'accepte toujours");
});

test("ce qui n'est pas connu est retiré, à chaque étage", () => {
  const propre = cleanProfile({
    items: [carte("banner", { secret: 1, o: { hide: ["photo"], secret: 2 } })], skin: { look: "suisse", secret: 3, tune: { cards: "line", secret: 4 } },
    boardNotes: { a1: "journal" }, friends: ["abruine"], tasks: ["ranger"], goal: 35, email: "x@exemple.invalid",
  });
  assert.doesNotMatch(JSON.stringify(propre), /secret|journal|abruine|ranger|35|exemple/);
  assert.deepEqual(Object.keys(propre).sort(), ["items", "skin"]);
  assert.deepEqual(propre.items, [{ id: "banner", x: 0, y: 0, w: 12, h: 10, o: { hide: ["photo"] } }]);
  assert.deepEqual(propre.skin.tune, { cards: "line" });
});

test("une carte unique n'a pas de double, une carte ajoutée a un numéro", () => {
  assert.deepEqual(garder(carte("banner"), carte("banner"), carte("banner-2"), carte("about"), carte("about-a1"), carte("about-a1"), carte("about-<b>")).map(({ id }) => id), ["banner", "about-a1"]);
});

test("places et tailles restent dans la grille", () => {
  assert.deepEqual(garder(carte("banner", { x: 99, y: -5, w: 80, h: 9999 })), [{ id: "banner", x: 0, y: 0, w: 24, h: 200 }]);
  for (const faux of [Number.NaN, Infinity, "3", null, undefined]) assert.deepEqual(garder(carte("banner", { x: faux })), []);
  assert.equal(garder(...Array.from({ length: 90 }, (_, i) => carte(`about-${i}`))).length, 40);
});

test("liens : seulement http et https, sans identifiants cachés", () => {
  const liens = [["Phare", "https://phare.invalid/a"], ["Script", "javascript:alert(1)"], ["Donnée", "data:text/html,x"], ["Mot de passe", "https://qui:quoi@phare.invalid"], ["", "https://phare.invalid"], ["Cassé", "pas une adresse"], null];
  assert.deepEqual(option("links", liens), [["Phare", "https://phare.invalid/a"]]);
});

test("textes : sans caractères de contrôle ni sens de lecture retourné, et pas trop longs", () => {
  assert.equal(option("text", "Bon\u202ejour\u0007\nle phare"), "Bonjour\nle phare");
  assert.equal(option("label", "Deux\nlignes"), "Deuxlignes");
  assert.equal(option("label", ""), "", "un titre vidé est un choix");
  assert.equal(option("text", "a".repeat(5000)).length, 600);
  assert.equal(option("text", "   "), undefined);
  assert.equal(option("text", { toString: () => "piège" }), undefined);
});

test("couleurs et mots : rien d'autre que les valeurs prévues", () => {
  assert.equal(option("color", "#a1b2c3"), "#a1b2c3");
  for (const faux of ["red", "#fff", "url(https://phare.invalid)", 5]) assert.equal(option("color", faux), undefined);
  const { skin } = cleanProfile({ skin: { look: "X y", shade: "rose", theme: "nuit", accent: "red;}", radius: 900, density: "7" } });
  assert.deepEqual(skin, { look: "", shade: "", theme: "dark", accent: "", radius: 32, density: "1" });
});

test("n'importe quoi en entrée ne fait rien planter", () => {
  for (const rien of [null, undefined, "", 4, "texte"]) assert.equal(cleanProfile(rien), null);
  for (const etrange of [{}, [], { items: "x" }, { items: [null, 3, "banner", {}, []] }, { skin: "x" }]) assert.equal(cleanProfile(etrange).items, null);
  assert.equal(cleanProfile(JSON.parse('{"items":[{"id":"__proto__","x":0,"y":0,"w":1,"h":1}],"skin":{"tune":{"__proto__":{"cards":"line"}}}}')).skin.tune, undefined);
});

test("nettoyer deux fois ne change plus rien", () => {
  const une = cleanProfile({ items: [carte("links-a1", { s: "tiles", o: { links: [["Phare", "https://phare.invalid/"]], size: "l", grow: true } })], skin: { look: "papier", tune: { r: 12, tint: 30, hue: "#112233" } } });
  assert.deepEqual(cleanProfile(une), une);
});

test("chaque style et chaque réglage proposé passe le filtre", () => {
  for (const look of Object.keys(globalThis.I42_LOOKS)) assert.equal(cleanProfile({ skin: { look } }).skin.look, look);
  for (const { key, options } of globalThis.I42_TUNES) {
    for (const [valeur] of options.slice(1)) assert.deepEqual(cleanProfile({ skin: { tune: { [key]: valeur } } }).skin.tune, { [key]: valeur }, `${key} : ${valeur}`);
  }
});

test("décorations gardées : vrai, ou rien", () => {
  assert.deepEqual(cleanProfile({ skin: { look: "kitsune", tune: { cards: "clear", deco: true } } }).skin.tune, { cards: "clear", deco: true });
  assert.deepEqual(cleanProfile({ skin: { look: "kitsune", tune: { cards: "clear", deco: "oui" } } }).skin.tune, { cards: "clear" });
});

test("le texte de « About me » garde ses réglages, dans leurs limites", () => {
  for (const [cle, bon, trop, garde] of [["tsize", 32, 900, 80], ["tline", 120, 5, 90], ["tspace", -3, 99, 30]]) assert.deepEqual([option(cle, bon), option(cle, trop), option(cle, "12px")], [bon, garde, undefined], cle);
  for (const [cle, bon] of [["tweight", "black"], ["talign", "justify"], ["tplace", "bottom"], ["tcolor", "#aabbcc"]]) assert.deepEqual([option(cle, bon), option(cle, "url(x)")], [bon, undefined], cle);
});
