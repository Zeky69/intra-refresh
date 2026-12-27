// Recherche rapide : les personnes proposées par le site. node --test tests/unit/personnes.test.mjs
import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import "../../src/palette/match.js";

const NOMS = { marivage: "Marius Rivage", mcorail: "Marine Corail", tmarelle: "Théo Marelle", marin: "Zoé Dune" };
const reponse = (corps, status = 200) => ({ ok: status < 300, status, json: async () => corps });
let demandes, repondre, P, montre;

mock.timers.enable({ apis: ["setTimeout", "Date"] });
const suite = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
const attendre = async (ms) => { mock.timers.tick(ms); await suite(); };
const taper = (texte) => { P.search(texte, () => montre.push(texte)); };
const logins = (texte) => P.list(texte).map(({ login }) => login);
const recherches = () => demandes.filter((url) => url.includes("/searches/")).map((url) => decodeURIComponent(url.split("query=")[1]));

beforeEach(async () => {
  demandes = [];
  montre = [];
  repondre = (mot) => reponse(Object.keys(NOMS).filter((login) => login.includes(mot) || NOMS[login].toLowerCase().includes(mot)).map((login) => ({ login, cdn_uri: null })));
  globalThis.fetch = async (url) => {
    demandes.push(url);
    const { pathname, searchParams } = new URL(url);
    return pathname === "/searches/search.json" ? repondre(searchParams.get("query")) : reponse({ usual_full_name: NOMS[pathname.split("/")[2]] });
  };
  await import(`../../src/palette/people.js?${Math.random()}`); // chaque test part sans rien savoir
  P = globalThis.I42.palette.people;
});

test("une seule demande après la pause, à partir de trois lettres", async () => {
  taper("ma");
  await attendre(1000);
  for (const texte of ["mar", "mari", "mariv"]) { taper(texte); await attendre(100); }
  assert.deepEqual(recherches(), []);
  await attendre(300);
  assert.deepEqual(recherches(), ["mariv"]);
  assert.deepEqual(P.list("mariv"), [{ login: "marivage", photo: "", name: "Marius Rivage" }]);
});

test("rien n'est redemandé : ni un texte déjà cherché, ni la suite d'un texte sans personne", async () => {
  for (const texte of ["mar", "marx", "marxi", "mar"]) { taper(texte); await attendre(400); }
  assert.deepEqual(recherches(), ["mar", "marx"]);
  assert.deepEqual(logins("marxi"), []);
  assert.equal(demandes.length, 2 + 4, "chaque nom n'est lu qu'une fois");
});

test("une réponse dépassée n'est pas montrée", async () => {
  let finir;
  repondre = (mot) => (mot === "mar" ? new Promise((fin) => { finir = () => fin(reponse([{ login: "tmarelle", cdn_uri: null }])); }) : reponse([{ login: "mcorail", cdn_uri: null }]));
  taper("mar");
  await attendre(300);
  taper("corail");
  await attendre(300);
  montre = [];
  finir();
  await suite();
  assert.deepEqual(montre, []);
  assert.deepEqual(logins("corail"), ["mcorail"]);
});

test("en attendant la réponse, les personnes déjà vues restent proposées", async () => {
  taper("mar");
  await attendre(300);
  assert.deepEqual(logins("mariu"), ["marivage"]);
  assert.deepEqual(logins("marin"), ["marin", "mcorail"], "le login exact d'abord");
});

test("un nom complet, des accents : le mot le plus long part, les autres trient", async () => {
  taper("Théo MARELLE");
  await attendre(300);
  assert.deepEqual(recherches(), ["marelle"]);
  assert.deepEqual(logins("Théo MARELLE"), ["tmarelle"]);
  assert.deepEqual(logins("zoe marelle"), []);
});

test("trop de demandes : on attend le temps voulu par le site, puis on reprend", async () => {
  const bonne = repondre;
  repondre = () => reponse({ error: "Too many requests", retry_after: 18 }, 429);
  taper("mar");
  await attendre(300);
  repondre = bonne;
  taper("mari");
  await attendre(17000);
  assert.deepEqual(recherches(), ["mar"]);
  await attendre(1500);
  assert.deepEqual(recherches(), ["mar", "mari"]);
  assert.deepEqual(logins("mari"), ["marivage", "marin", "mcorail"]);
});

test("site en panne, ou fenêtre fermée : aucune erreur, aucune demande de plus", async () => {
  for (const panne of [() => { throw new TypeError("Failed to fetch"); }, () => reponse(null), () => reponse({}, 500), () => reponse([{ login: 3 }, null])]) {
    repondre = panne;
    taper("mar");
    await attendre(300);
    assert.deepEqual(P.list("mar"), []);
  }
  const avant = demandes.length;
  taper("marelle");
  P.search("");
  await attendre(60000);
  assert.equal(demandes.length, avant);
});
