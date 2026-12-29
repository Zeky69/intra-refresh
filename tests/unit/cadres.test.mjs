// Cadres de photo : les calculs des dessins, et des cadres qui tiennent sans aucune donnée. node --test tests/unit/cadres.test.mjs
import assert from "node:assert/strict";
import test from "node:test";

globalThis.I42 = { dom: { svg: (tag, attributes = {}, children = []) => ({ tag, ...attributes, children }) } };
await import("../../src/effects/frame/shapes.js");
await import("../../src/effects/frame/moving.js");
await import("../../src/effects/signature/engine.js");
for (const nom of ["common", "singularite", "mercure", "brasier", "cristal-glace", "cristal", "reacteur", "feuille", "papier-banniere", "papier", "kintsugi-matiere", "kintsugi-banniere", "kintsugi", "papillons-aile", "papillons-banniere", "papillons",
  "dragon-matiere", "dragon-points", "dragon-corps", "dragon-oeil", "dragon-banniere", "dragon", "eclats-matiere", "eclats-banniere", "eclats", "deferlante-matiere", "deferlante-arrivee", "deferlante-banniere", "deferlante",
  "armure-matiere", "armure-banniere", "armure", "kitsune-matiere", "kitsune-renard", "kitsune-nuit", "kitsune-banniere", "kitsune",
  "anime-matiere", "anime-ciel", "anime-decor", "anime-ville", "anime-energie", "anime-scene", "anime-arrivee", "anime-banniere", "anime", "baleine-matiere", "baleine-corps", "baleine-eau", "baleine-fille", "baleine-scene", "baleine-cadre", "baleine-banniere", "baleine-arrivee", "baleine", "manga-matiere", "manga-banniere", "manga-arrivee", "manga",
  "phenix-matiere", "phenix-anatomie", "phenix-tete", "phenix-arrivee", "phenix-banniere", "phenix", "sakura-matiere", "sakura-arbre", "sakura-decor", "sakura-moteur", "sakura-cadre", "sakura-banniere", "sakura-arrivee", "sakura", "koi-matiere", "koi-arrivee", "koi-banniere", "koi", "oni-matiere", "oni-pile", "oni-crin", "oni-scene", "oni"]) await import(`../../src/effects/signature/${nom}.js`);
await import("../../src/shared/effects.js");
const { SHAPES, math } = globalThis.I42.frames;
const RIEN = { level: null, projects: null, done: null, total: null, login: "", campus: "", color: "" };
const PLEIN = { level: 7.21, projects: 3, done: 5, total: 7, login: "mlunaire", campus: "Mulhouse", color: "#20a39e" };
const tout = (dessin) => JSON.stringify([dessin.back, dessin.spin, dessin.front]);

test("chaque cadre proposé a son dessin", () => {
  const proposes = (famille) => globalThis.I42_FX.find(({ key }) => key === famille).options.map(([nom]) => nom).filter(Boolean).sort();
  const en3d = Object.keys(globalThis.I42.signature.all);
  assert.deepEqual([...Object.keys(SHAPES), ...en3d].sort(), proposes("frame"));
  assert.deepEqual(en3d.sort(), proposes("arrive"), "chaque design est aussi une arrivée");
  const bannieres = globalThis.I42_FX.find(({ key }) => key === "cover").options.filter(([, , groupe]) => groupe === "In 3D").map(([nom]) => nom);
  assert.deepEqual(en3d.filter((nom) => globalThis.I42.signature.all[nom].cover), [...bannieres].sort(), "chaque design qui a une bannière la propose");
});

test("sans donnée, aucun cadre n'écrit « null » ni un nombre impossible", () => {
  for (const [nom, dessiner] of Object.entries(SHAPES)) for (const donnees of [RIEN, PLEIN]) assert.doesNotMatch(tout(dessiner(donnees)), /NaN|undefined|Infinity|\["null"\]/, nom);
});

test("part du niveau en cours", () => {
  assert.deepEqual([7.21, 6, 0.99, null].map(math.partOf), [21, 0, 99, 0]);
});

test("orbite : un point par projet en cours, huit au plus", () => {
  assert.deepEqual([null, 0, 2, 30].map((projects) => SHAPES.orbite({ ...RIEN, projects }).spin.length), [0, 0, 2, 8]);
});

test("lauriers : une paire de feuilles pleines par milestone validé", () => {
  const feuilles = SHAPES.lauriers({ ...RIEN, done: 3, total: 7 }).back.flatMap(({ children }) => children).filter(({ fill }) => fill === "var(--i-accent)");
  assert.equal(feuilles.length, 14);
  assert.equal(feuilles.filter(({ opacity }) => opacity === 1).length, 6);
});
