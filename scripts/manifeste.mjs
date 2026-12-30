// Les scripts et les styles posés sur chaque page, dans l'ordre. C'est ici qu'on ajoute un fichier, jamais dans manifest.json.
//   node scripts/manifeste.mjs    réécrit la partie « content_scripts » de manifest.json
//
// Un seul bloc par site, qui contient tout ce dont il a besoin : Chrome ne garantit pas l'ordre entre deux blocs.
// Après une mise à jour de l'extension, un bloc « profil » séparé passait parfois avant le bloc commun dont il dépend.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const MANIFEST = fileURLToPath(new URL("../manifest.json", import.meta.url));

// Partout sur l'intra. js : chemins dans src/ ; css : chemins dans src/styles/.
const COMMON = {
  js: [
    "core/alone", "core/errors", "shared/looks", "shared/effects", "shared/langs/fr", "shared/langs/en", "shared/langs/es", "shared/langs/pt", "shared/langs/de",
    "shared/langs/it", "shared/langs/tr", "shared/langs", "shared/defaults", "core/dom", "core/late", "core/settings",
    "core/theme", "core/format", "core/page", "core/campuses", "core/loop", "core/live", "core/pace", "intra/agenda", "intra/icons", "intra/navigation", "intra/coalition",
    "intra/place", "intra/person", "intra/search", "intra/notifications", "intra/logtime-math", "intra/logtime", "intra/level", "intra/feedback", "intra/feedback-list",
    "intra/milestones-info", "intra/milestones", "intra/milestones-v3", "core/flags", "intra/skills", "intra/menus",
    "palette/match", "palette/people", "palette/sources", "palette/looks", "palette/window",
    "effects/bg-math", "effects/bg-lines", "effects/bg-points", "effects/bg-scenes", "effects/bg-nature-1", "effects/bg-nature-2", "effects/bg-nature-3",
    "effects/bg-shapes-math", "effects/bg-shapes-1", "effects/bg-shapes-2", "effects/bg-shapes-3", "effects/bars", "effects/hover", "effects/hover-more",
    "effects/mouse", "effects/mouse-more", "effects/mouse-ribbons", "effects/clicks", "effects/clicks-more", "effects/cursor", "effects/looks-live", "deco/pictures",
  ],
  css: [
    "base/fonts", "base/colors", "base/base", "base/improved-intra", "base/topbar", "base/notifications",
    "base/sidebar", "parts/cards", "parts/banner", "parts/level", "parts/milestones", "parts/friends",
    "parts/skills", "parts/loading", "parts/profile-grid", "parts/logtime", "parts/marks", "parts/achievements",
    "parts/agenda", "parts/projects", "parts/forms", "parts/event-window", "parts/lists", "parts/evaluation", "parts/feedback",
    "parts/feedback-list", "parts/calendars", "parts/slots", "parts/tables", "parts/home", "parts/home-blocks",
    "pages/cluster-map", "pages/seat-card", "pages/projects-list", "base/responsive", "pages/project",
    "pages/project-charts", "pages/project-team", "pages/project-small", "base/keyframes", "looks/values-1",
    "looks/values-2", "looks/values-3", "looks/values-4", "looks/values-5", "looks/values-6", "looks/values-7", "looks/values-8", "looks/values-dragon", "looks/values-eclats", "looks/values-deferlante", "looks/values-armure", "looks/values-kitsune", "looks/values-anime", "looks/values-baleine", "looks/values-manga", "looks/values-phenix", "looks/values-sakura", "looks/values-koi", "looks/values-oni", "looks/common", "looks/details-1", "looks/details-2",
    "looks/details-3", "looks/details-4", "looks/details-5", "looks/details-6", "looks/details-7", "looks/details-8", "looks/details-dragon", "looks/details-eclats", "looks/details-deferlante", "looks/details-armure", "looks/details-kitsune", "looks/details-anime", "looks/details-baleine", "looks/details-manga", "looks/details-phenix", "looks/details-sakura", "looks/details-koi", "looks/details-oni", "looks/tunes", "looks/mini", "looks/mini-3", "looks/mini-4", "looks/mini-5", "looks/mini-6", "looks/mini-7", "looks/mini-8", "looks/mini-9", "parts/menus", "parts/palette",
    "effects/backgrounds", "effects/bars", "effects/bars-more", "effects/hover", "effects/hover-more", "effects/mouse", "deco/pictures",
  ],
};

// En plus, sur un site précis (le nom est le début de l'adresse : profile.intra.42.fr).
const SITES = {
  profile: {
    js: [
      "coalitions/calc", "coalitions/read", "coalitions/parts", "coalitions/pages", "coalitions/chart", "coalitions/compare", "coalitions/start",
      "shared/clean", "shared/boards", "profile/badge", "profile/friends/texts", "profile/friends/data", "profile/friends/card",
      "profile/friends/button", "profile/friends/start", "cards/calc", "cards/goal-math", "cards/kit", "cards/rich", "cards/eval-line", "cards/marks",
      "cards/goal-view", "cards/kept", "cards/read/agenda", "cards/read/projects", "cards/read/done", "cards/read/stars",
      "cards/read/banner", "cards/read/live", "cards/photo", "cards/site/banner", "cards/site/milestone",
      "cards/site/agenda", "cards/site/evals", "cards/site/projects", "cards/site/friends", "cards/site/logtime",
      "cards/site/wins", "cards/site/skills", "cards/site/expertises", "cards/site/marks", "cards/widgets/clock",
      "cards/widgets/countdown", "cards/widgets/notes", "cards/widgets/todo", "cards/widgets/about",
      "cards/site-icons", "cards/widgets/links", "cards/widgets/floors", "cards/widgets/goal", "cards/widgets/level",
      "cards/widgets/stats", "cards/widgets/next", "cards/widgets/timer", "cards/widgets/done",
      "cards/widgets/space", "board/grid", "board/state", "board/card-decor", "board/card", "board/render", "board/storage", "board/ui",
      "board/gentle", "board/history", "board/editor", "board/default-view", "board/handles", "board/drag", "board/resize",
      "board/keyboard", "board/panel", "board/preview", "board/fields", "board/panel-card", "board/panel-add",
      "board/presets", "board/panel-looks", "board/art-scenes", "board/art-marks", "board/art-bg-1", "board/art-bg-2", "board/art-covers-1", "board/art-covers-2",
      "board/art-signatures", "board/art-names", "board/art-bars", "board/art-pointer",
      "board/panel-effects", "board/gif", "board/panel-pictures", "board/crop", "board/panel-photo", "board/panel-banner",
      "effects/cover/data", "effects/cover/landscapes", "effects/cover/prints", "effects/cover/moving",
      "effects/cover/lands-tools", "effects/cover/lands-1", "effects/cover/lands-2", "effects/cover/lands-3", "effects/cover/lights", "effects/cover/machines",
      "effects/signature/engine", "effects/signature/common", "effects/signature/studio", "effects/signature/singularite", "effects/signature/mercure",
      "effects/signature/brasier", "effects/signature/cristal-glace", "effects/signature/cristal", "effects/signature/reacteur",
      "effects/signature/feuille", "effects/signature/papier-banniere", "effects/signature/papier", "effects/signature/kintsugi-matiere", "effects/signature/kintsugi-banniere", "effects/signature/kintsugi",
      "effects/signature/papillons-aile", "effects/signature/papillons-banniere", "effects/signature/papillons",
      "effects/signature/dragon-matiere", "effects/signature/dragon-points", "effects/signature/dragon-corps", "effects/signature/dragon-oeil", "effects/signature/dragon-banniere", "effects/signature/dragon",
      "effects/signature/eclats-matiere", "effects/signature/eclats-banniere", "effects/signature/eclats",
      "effects/signature/deferlante-matiere", "effects/signature/deferlante-arrivee", "effects/signature/deferlante-banniere", "effects/signature/deferlante",
      "effects/signature/armure-matiere", "effects/signature/armure-banniere", "effects/signature/armure",
      "effects/signature/kitsune-matiere", "effects/signature/kitsune-renard", "effects/signature/kitsune-nuit", "effects/signature/kitsune-banniere", "effects/signature/kitsune",
      "effects/signature/anime-matiere", "effects/signature/anime-ciel", "effects/signature/anime-decor", "effects/signature/anime-ville", "effects/signature/anime-energie", "effects/signature/anime-scene", "effects/signature/anime-arrivee", "effects/signature/anime-banniere", "effects/signature/anime",
      "effects/signature/baleine-matiere", "effects/signature/baleine-corps", "effects/signature/baleine-eau", "effects/signature/baleine-fille", "effects/signature/baleine-scene", "effects/signature/baleine-cadre", "effects/signature/baleine-banniere", "effects/signature/baleine-arrivee", "effects/signature/baleine",
      "effects/signature/manga-matiere", "effects/signature/manga-banniere", "effects/signature/manga-arrivee", "effects/signature/manga",
      "effects/signature/phenix-matiere", "effects/signature/phenix-anatomie", "effects/signature/phenix-tete", "effects/signature/phenix-arrivee", "effects/signature/phenix-banniere", "effects/signature/phenix",
      "effects/signature/sakura-matiere", "effects/signature/sakura-arbre", "effects/signature/sakura-decor", "effects/signature/sakura-moteur", "effects/signature/sakura-cadre", "effects/signature/sakura-banniere", "effects/signature/sakura-arrivee", "effects/signature/sakura",
      "effects/signature/koi-matiere", "effects/signature/koi-arrivee", "effects/signature/koi-banniere", "effects/signature/koi",
      "effects/signature/oni-matiere", "effects/signature/oni-pile", "effects/signature/oni-crin", "effects/signature/oni-scene", "effects/signature/oni",
      "effects/arrive/stage", "effects/signature/start", "effects/arrive/start", "effects/cover/matters", "effects/cover/start",
      "effects/frame/shapes", "effects/frame/moving", "effects/frame/start",
      "effects/names", "effects/names-matter", "effects/names-more", "effects/name-look",
      "deco/strokes", "deco/banner", "deco/stickers-art", "deco/stickers-art-2", "deco/stickers-art-3", "deco/stickers", "deco/drawing", "deco/panel",
      "board/start", "profile/account", "profile/transcript", "tour/card", "tour/start", "tour/switch",
    ],
    css: [
      "board/grid", "board/cards", "board/view-base", "board/view-parts", "board/view-milestones",
      "board/view-agenda", "board/view-friends", "board/view-logtime", "board/view-skills", "board/view-widgets",
      "board/view-banner", "board/editor", "board/editor-panel", "board/editor-gallery", "board/photo", "board/photo-shape",
      "board/editor-effects", "effects/covers", "effects/covers-lands", "effects/covers-lights", "effects/frames",
      "effects/names", "effects/names-more", "effects/arrive",
      "deco/deco", "looks/skins", "board/card-look",
      "effects/edges-1", "effects/edges-2", "effects/motifs-1", "effects/motifs-2", "effects/rings", "effects/still",
      "board/view-goal", "board/plain", "pages/settings", "pages/settings-api", "pages/coalitions", "pages/coalitions-tables", "pages/points", "parts/transcript", "parts/tour",
    ],
  },
  meta: {
    js: [
      "clusters/state", "clusters/campuses", "clusters/data", "clusters/map", "clusters/zoom", "clusters/zones",
      "clusters/input", "clusters/campus-switch", "clusters/start",
    ],
    css: [
      "pages/clusters", "pages/articles",
    ],
  },
  shop: {
    css: [
      "pages/shop",
    ],
  },
  elearning: {
    css: [
      "pages/elearning",
    ],
  },
  companies: {
    css: [
      "pages/companies",
    ],
  },
  projects: {
    js: [
      "projects/list-sort", "projects/list-data", "projects/list-view", "projects/page/text", "projects/page/marks",
      "projects/page/campus", "projects/page/tip", "projects/page/charts", "projects/page/marks-chart",
      "projects/page/facts", "projects/page/layout", "projects/page/start", "projects/evaluation", "graph/state", "graph/data",
      "graph/trunks", "graph/geometry", "graph/arrange", "graph/layout", "graph/choices", "graph/text",
      "graph/labels", "graph/plan", "graph/draw", "graph/team", "graph/card", "graph/zoom", "graph/input", "graph/search",
      "graph/page", "graph/panel", "graph/build", "graph/start",
    ],
    css: [
      "pages/graph", "parts/evaluation-recap",
    ],
  },
};

// Le profil v3 : les cartes, « Customize » et les effets de l'ancien profil, sur une page faite autrement par le site.
// « v3/tag » passe avant tout le reste : il pose sur la page les repères que les autres fichiers cherchent. « v3/read » lit ce que la v3 écrit autrement.
const ONLY_OLD = /^(coalitions\/|profile\/transcript|tour\/)/;
SITES["profile-v3"] = {
  early: ["v3/tag"],
  without: ["parts/profile-grid", "parts/home", "parts/home-blocks"], // la mise en page de l'ancien profil : la v3 a la sienne
  js: SITES.profile.js.filter((name) => !ONLY_OLD.test(name)).flatMap((name) => (name === "cards/read/live" ? [name, "v3/read"] : name === "cards/site/marks" ? [name, "v3/cards"] : [name])).concat("tour/card", "tour/v3"),
  css: [...SITES.profile.css.filter((name) => !/^(pages|parts)\//.test(name)), "parts/tour", "pages/v3"],
};

// Pages à part : elles n'ont besoin de rien d'autre.
const ALONE = [
  {
    "matches": [
      "https://profile-v3.intra.42.fr/*"
    ],
    "js": [
      "src/core/errors.js",
      "src/profile/v3.js"
    ],
    "run_at": "document_idle",
    "all_frames": true
  },
  {
    "matches": [
      "https://42intra.codeky.fr/auth/callback*",
      "http://localhost:4242/auth/callback*"
    ],
    "js": [
      "src/core/errors.js",
      "src/site/connect.js"
    ],
    "run_at": "document_idle"
  },
  {
    "matches": [
      "https://42intra.codeky.fr/style*",
      "http://localhost:4242/style*"
    ],
    "js": [
      "src/core/errors.js",
      "src/shared/looks.js",
      "src/shared/effects.js",
      "src/shared/langs/fr.js",
      "src/shared/langs/en.js",
      "src/shared/langs/es.js",
      "src/shared/langs/pt.js",
      "src/shared/langs/de.js",
      "src/shared/langs/it.js",
      "src/shared/langs/tr.js",
      "src/shared/langs.js",
      "src/shared/styleview.js",
      "src/site/style.js"
    ],
    "css": [
      "src/styles/looks/values-1.css",
      "src/styles/looks/values-2.css",
      "src/styles/looks/values-3.css",
      "src/styles/looks/values-4.css",
      "src/styles/looks/values-5.css",
      "src/styles/looks/values-6.css",
      "src/styles/looks/values-7.css",
      "src/styles/looks/values-8.css",
      "src/styles/looks/values-dragon.css",
      "src/styles/looks/values-eclats.css",
      "src/styles/looks/values-deferlante.css",
      "src/styles/looks/values-armure.css",
      "src/styles/looks/values-kitsune.css",
      "src/styles/looks/values-anime.css",
      "src/styles/looks/values-baleine.css",
      "src/styles/looks/values-manga.css",
      "src/styles/looks/values-phenix.css",
      "src/styles/looks/values-sakura.css",
      "src/styles/looks/values-koi.css",
      "src/styles/looks/values-oni.css",
      "src/styles/looks/mini.css",
      "src/styles/looks/mini-3.css",
      "src/styles/looks/mini-4.css",
      "src/styles/looks/mini-5.css",
      "src/styles/looks/mini-6.css",
      "src/styles/looks/mini-7.css",
      "src/styles/looks/mini-8.css",
      "src/styles/looks/mini-9.css",
      "src/site/style.css"
    ],
    "run_at": "document_idle"
  }
];

const UNTOUCHED = ["signin", "admin"]; // pages de l'intra sans le bloc commun
const host = (name) => `https://${name}.intra.42.fr/*`;

// ---------- Ce qui attend qu'on en ait besoin ----------
// Une page ne porte que quelques effets, et l'éditeur ne sert que sur ses propres pages : les donner à toutes coûtait plus que le reste.
// src/core/late.js les demande. Ici, les scripts de chaque paquet, dans l'ordre des listes ci-dessus ; ses feuilles sont dans late.js.
const PACKS = {
  scene: /^effects\/(signature|cover|arrive|frame)\//,
  name: /^effects\/names/,
  bg: /^effects\/bg-/,
  mouse: /^effects\/(mouse|clicks|cursor)/,
  hover: /^effects\/hover/,
  deco: /^deco\/(stickers|strokes|drawing)/,
  editor: /^(board\/(art-|panel|gif|crop|fields|preview|presets)|deco\/panel)/,
};
const everyScript = [...new Set([...COMMON.js, ...Object.values(SITES).flatMap(({ js = [] }) => js)])];
const packed = new Set(Object.values(PACKS).flatMap((test) => everyScript.filter((name) => test.test(name))));
const lateSheets = new Set([...readFileSync(new URL("../src/core/late.js", import.meta.url), "utf8").matchAll(/\["([a-z]+\/[\w-]+)", "/g)].map(([, name]) => name));
// Un paquet est un module qui importe ses fichiers : le navigateur les lit ensemble et les lance dans l'ordre.
export const packs = () => Object.fromEntries(Object.entries(PACKS).map(([name, test]) => [`src/late/${name}.js`,
  `// Écrit par scripts/manifeste.mjs (npm run manifeste) : ne pas modifier à la main. Demandé par src/core/late.js.\n${everyScript.filter((file) => test.test(file)).map((file) => `import "../${file}.js";\n`).join("")}`]));

// whole : tout d'avance, pour Firefox (scripts/release.mjs), où ce chargement n'a pas été essayé. late.js n'y demande rien.
// early : passe juste après la boucle de rendu, avant tout ce qui lit la page.
const withEarly = (early) => COMMON.js.flatMap((name) => (name === "core/loop" ? [name, ...early] : [name]));
const block = ({ js = [], css = [], early = [], without = [] } = {}, whole = false) => ({
  css: [...COMMON.css, ...css].filter((name) => !without.includes(name)).filter((name) => whole || !lateSheets.has(name)).map((name) => `src/styles/${name}.css`),
  js: [...withEarly(early), ...js].filter((name) => whole || !packed.has(name)).map((name) => `src/${name}.js`),
  run_at: "document_start",
});

export const contentScripts = (whole = false) => [
  { matches: [host("*")], exclude_matches: [...UNTOUCHED, ...Object.keys(SITES)].map(host), ...block({}, whole) },
  ...Object.entries(SITES).map(([name, files]) => ({ matches: [host(name)], ...block(files, whole) })),
  ...ALONE,
];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
  manifest.content_scripts = contentScripts();
  writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  mkdirSync(fileURLToPath(new URL("../src/late/", import.meta.url)), { recursive: true });
  for (const [file, text] of Object.entries(packs())) writeFileSync(fileURLToPath(new URL(`../${file}`, import.meta.url)), text);
  console.log(`manifest.json à jour : ${manifest.content_scripts.length} blocs.`);
}
