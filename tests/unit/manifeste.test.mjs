// Le manifeste cite des fichiers qui existent, et aucun fichier de src n'est oublié en route.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, posix, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import "../../src/shared/langs/index.js";

const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const lire = (nom) => readFileSync(join(RACINE, nom), "utf8");
const manifeste = JSON.parse(lire("manifest.json"));
const contenu = manifeste.content_scripts.flatMap(({ js = [], css = [] }) => [...js, ...css]);
const cites = [...new Set([
  ...contenu, manifeste.background.service_worker, manifeste.action.default_popup, ...Object.values(manifeste.icons),
  ...manifeste.declarative_net_request.rule_resources.map(({ path }) => path),
])];

// Ce qu'un fichier appelle : import des modules, balises du HTML, url() du CSS.
function appels(nom) {
  const source = lire(nom).replace(/\/\*[\s\S]*?\*\//g, "");
  const motifs = nom.endsWith(".js") ? [/^\s*import\s*["']([^"']+)["']/gm, /^\s*(?:import|export)\s[\w$*{},\s]*?\bfrom\s*["']([^"']+)["']/gm, /\bimport\(\s*["']([^"']+)["']/g]
    : nom.endsWith(".html") ? [/(?:src|href)="([^"#]+)"/g, /url\(["']?([^"')]+)/g] : nom.endsWith(".css") ? [/url\(["']?([^"')]+)/g, /@import\s+["']([^"']+)/g] : [];
  const parAdresse = nom.endsWith(".js") ? [...source.matchAll(/\bgetURL\(\s*["']([^"'?#]+)/g)].map(([, cible]) => cible) : [];
  if (nom === "src/core/late.js") parAdresse.push(...[...source.matchAll(/\["([a-z]+\/[\w-]+)", "/g)].map(([, feuille]) => `src/styles/${feuille}.css`), ...[...source.matchAll(/\["(\w+)", "\+[^"]*"\]/g)].map(([, paquet]) => `src/late/${paquet}.js`));
  return parAdresse.concat(motifs.flatMap((motif) => [...source.matchAll(motif)].map(([, cible]) => cible)).filter((cible) => !/^(https?|data|node|mailto):/.test(cible) && !/^(#|%23)/.test(cible)).map((cible) => {
    const interne = cible.replace(/^chrome-extension:\/\/__MSG_@@extension_id__/, "").split(/[?#]/)[0];
    return interne.startsWith("/") ? interne.slice(1) : posix.normalize(posix.join(posix.dirname(nom), interne));
  }));
}
const atteints = new Set();
const manquants = [];
(function suivre(noms, par) {
  for (const nom of noms) {
    if (atteints.has(nom)) continue;
    if (!existsSync(join(RACINE, nom))) { manquants.push(`${nom} (cité par ${par})`); continue; }
    atteints.add(nom);
    if (/\.(js|html|css)$/.test(nom)) suivre(appels(nom), nom);
  }
})(cites, "manifest.json");

test("tous les fichiers cités existent, de proche en proche", () => assert.deepEqual(manquants, []));

test("aucun fichier de src n'est oublié", () => {
  const presents = readdirSync(join(RACINE, "src"), { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && !e.name.startsWith(".")).map((e) => join(e.parentPath, e.name).slice(RACINE.length + 1).replaceAll("\\", "/"));
  assert.deepEqual(presents.filter((nom) => !atteints.has(nom)), []);
});

test("un fichier n'est pas chargé deux fois sur la même page", () => {
  const hote = (motif) => motif.replace("https://", "").split("/")[0];
  const commun = manifeste.content_scripts.find(({ matches }) => matches.some((motif) => hote(motif) === "*.intra.42.fr"));
  for (const groupe of manifeste.content_scripts) {
    const tout = [...(groupe.js ?? []), ...(groupe.css ?? [])];
    assert.equal(new Set(tout).size, tout.length, groupe.matches[0]);
    if (groupe === commun || !groupe.matches.some((motif) => motif.includes(".intra.42.fr")) || groupe.matches.some((motif) => commun.exclude_matches.includes(motif))) continue;
    assert.deepEqual(tout.filter((nom) => [...commun.js, ...commun.css].includes(nom)), [], groupe.matches[0]);
  }
});

test("les scripts de contenu sont des scripts classiques valides", () => {
  for (const nom of contenu.filter((n) => n.endsWith(".js"))) assert.doesNotThrow(() => new vm.Script(lire(nom), { filename: nom }), nom);
});

test("skins.css suit les styles : lancer « npm run styles » après en avoir changé un", async () => {
  const { build } = await import("../../scripts/cartes-stylees.mjs");
  assert.equal(readFileSync(new URL("../../src/styles/looks/skins.css", import.meta.url), "utf8"), build());
});

// Une carte gardée d'origine (i42-plain) échappe à nos styles : chaque feuille s'arrête à elle, sauf la grille et l'édition.
test("chaque feuille est dans un bloc « @scope »", () => {
  for (const nom of readdirSync(join(RACINE, "src/styles"), { recursive: true }).filter((n) => n.endsWith(".css") && !/(^|\/)(fonts|keyframes|mini|values)[-\da-z]*\.css$/.test(n))) {
    const css = lire(`src/styles/${nom}`).replace(/\/\*[\s\S]*?\*\//g, "");
    assert.match(css, nom === "looks/skins.css" ? /@scope \(:root\.i42-apart\) to \(\.i42-plain\) \{/ : /^board\/(grid|editor|plain)/.test(nom) ? /^\s*@scope \(:root\) \{/ : /^\s*@scope \(:root\) to \(\.i42-plain\) \{/, nom);
    // Dans skins.css, « :scope » est la carte stylée : la page s'y écrit html.i42, et chaque règle s'arrête à sa carte.
    if (nom === "looks/skins.css") for (const regle of css.split("\n").filter((ligne) => /html\.i42/.test(ligne))) assert.match(regle, /:scope/, regle.slice(0, 200));
    else assert.doesNotMatch(css, /html\.i42|html:not\(\.i42/, `${nom} : écrire html:where(:scope).i42`);
  }
});

// Ces « :has() » font recalculer toute la page au moindre ajout ou changement de classe : chaque clic se figeait.
test("aucun « :has() » sur la page entière, ni avec un bout de classe dedans", () => {
  for (const nom of readdirSync(join(RACINE, "src/styles"), { recursive: true }).filter((n) => n.endsWith(".css"))) {
    const css = lire(`src/styles/${nom}`).replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(css, /(?:^|[\s,{}])(?:&|html|body|:root)[^\s,{}>+~()]*:has\(/, `${nom} : poser une classe dans core/flags.js`);
    assert.doesNotMatch(css, /:has\((?:[^()]|\([^()]*\))*\[class[*^~$|]?=/, `${nom} : nommer la classe en entier`);
  }
});

test("les règles réseau sont du JSON valide", () => {
  for (const { path } of manifeste.declarative_net_request.rule_resources) assert.ok(JSON.parse(lire(path)).every(({ id, action, condition }) => id && action && condition));
});

test("présentation : complète dans chaque langue de l'extension", () => {
  const dossiers = readdirSync(join(RACINE, "_locales")).filter((nom) => !nom.startsWith("."));
  const messages = Object.fromEntries(dossiers.map((nom) => [nom, JSON.parse(lire(`_locales/${nom}/messages.json`))]));
  const demandes = [...lire("manifest.json").matchAll(/__MSG_(\w+)__/g)].map(([, cle]) => cle);
  assert.ok(messages[manifeste.default_locale], "langue par défaut");
  assert.ok(demandes.length);
  for (const [langue, textes] of Object.entries(messages)) {
    assert.deepEqual(Object.keys(textes).sort(), Object.keys(messages[manifeste.default_locale]).sort(), langue);
    for (const cle of demandes) assert.ok(textes[cle]?.message.trim(), `${langue} : ${cle}`);
    assert.ok(textes.description.message.length <= 132, `${langue} : le Chrome Web Store accepte 132 caractères au plus`);
  }
  const couvertes = new Set(dossiers.map((nom) => nom.split("_")[0]));
  assert.deepEqual([...couvertes].sort(), Object.keys(globalThis.I42_LANGS.NAMES).sort());
});

test("une feuille demandée par core/late.js n'est pas aussi donnée à toutes les pages, et chaque style a les siennes", () => {
  const liste = [...lire("src/core/late.js").matchAll(/\["([a-z]+\/[\w-]+)", "([^"]+)"\]/g)].map(([, feuille, pour]) => [feuille, pour.split(" ")]);
  const blocs = manifeste.content_scripts.filter(({ matches }) => matches.some((motif) => motif.includes(".intra.42.fr"))).flatMap(({ css = [] }) => css);
  assert.deepEqual(liste.filter(([feuille]) => blocs.includes(`src/styles/${feuille}.css`)), []);
  // Un style cité dans une feuille « values » ou « details » doit la demander : oubliée, il s'afficherait à moitié.
  for (const [feuille, pour] of liste.filter(([nom]) => /^looks\/(values|details)-/.test(nom))) {
    const cites = new Set([...lire(`src/styles/${feuille}.css`).matchAll(/data-i42-look="([a-z]+)"/g)].map(([, style]) => style));
    assert.deepEqual([...cites].filter((style) => !pour.includes(style)), [], feuille);
  }
});
