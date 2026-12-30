// Une carte peut porter un autre style que la page (classe i42-skin). Ce script écrit styles/looks/skins.css à partir des feuilles details-*.css :
// chaque détail d'un style y est repris pour les seules cartes qui le portent. À relancer après une modification des styles (npm run styles).
//   html…[data-i42-look="topo"] { & .v-tiles > * { … } }   devient   @scope (.i42-skin[data-i42-look="topo"]) { … .v-tiles > *:where(:scope, :scope *) { … } }
// Un « @scope » par style : hors d'une carte qui le porte, le navigateur écarte ses règles aussitôt. Avec « :is(carte, carte *) » au bout de
// chaque règle, une seule carte stylée doublait le prix de chaque calcul de styles, sur toute la page.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const LOOKS = fileURLToPath(new URL("../src/styles/looks/", import.meta.url));
const OUT = `${LOOKS}skins.css`;
const ROOT = `html${".i42".repeat(14)}`; // devant la page, ses réglages et ses effets ; une classe de plus pour les règles propres au clair ou au sombre
export const OUTSIDE = ":not(.i42-skin, .i42-skin *)"; // la fin de chaque règle des details-*.css : le style de la page ne touche pas ces cartes
const PAGE_ONLY = /main-|i42-customize|i42-guest|help-btn|user-action|dropdown|i42-map|i42-plan-svg|profile-menu|search-input|\bbody\b|expertises.*none/;

const bare = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
// Coupe au premier niveau : ni dans une parenthèse, ni dans un crochet, ni dans un texte.
export function split(text, mark) {
  const parts = [""];
  let depth = 0, quote = "";
  for (const c of text) {
    if (quote) { if (c === quote) quote = ""; } else if (c === '"' || c === "'") quote = c;
    else if ("([".includes(c)) depth++;
    else if (")]".includes(c)) depth--;
    if (c === mark && !depth && !quote) parts.push(""); else parts[parts.length - 1] += c;
  }
  return parts.map((part) => part.trim()).filter(Boolean);
}
// Un bloc : ses déclarations, et les blocs qu'il contient [entête, contenu].
export function read(css) {
  const own = [], inner = [];
  let start = 0, depth = 0, open = 0, quote = "";
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (quote) { if (c === quote) quote = ""; continue; }
    if (c === '"' || c === "'") quote = c;
    else if (c === "(") { while (css[i] !== ")") { if (css[i] === '"') i = css.indexOf('"', i + 1); i++; if (css[i] === "(") { let n = 1; while (n) { i++; if (css[i] === '"') i = css.indexOf('"', i + 1); else if (css[i] === "(") n++; else if (css[i] === ")") n--; } i++; } } }
    else if (c === "{") { if (!depth++) open = i; }
    else if (c === "}") { if (!--depth) { inner.push([css.slice(start, open).trim(), css.slice(open + 1, i)]); start = i + 1; } }
    else if (c === ";" && !depth) { own.push(css.slice(start, i).trim()); start = i + 1; }
  }
  const last = css.slice(start).trim();
  if (last) own.push(last);
  return { own, inner };
}
const tight = (text) => text.replace(/\s+/g, " ").trim();

function rulesOf(look, body, light = "") {
  const card = `.i42-skin[data-i42-look="${look}"]`;
  const out = []; // [la carte, la règle]
  const inside = (lit, rule) => out.push([`${card}${light}${lit}`, rule]);
  const { own, inner } = read(body);
  if (own.length) inside("", `${ROOT}${light && ".i42"} :scope { ${tight(own.join("; "))}; }`);
  for (const [head, content] of inner) {
    if (/^@(media|container)/.test(head)) { for (const [root, rule] of rulesOf(look, content, light)) out.push([root, `${head} { ${rule} }`]); continue; }
    const byLight = new Map(); // « .i42-light » ou son contraire : une autre carte de départ
    for (const part of split(head, ",").filter((part) => !PAGE_ONLY.test(part) && !/^&[^ ]*tune~/.test(part))) {
      const [, own2, rest] = part.match(/^&(\S*)\s+([\s\S]+)$/) ?? [];
      if (!rest) throw new Error(`Règle non comprise : ${part}`);
      const lit = own2.includes(".i42-light") ? (own2.includes(":not(.i42-light)") ? ":not(.i42-light)" : ".i42-light") : "";
      const chosen = /\[data-i42-own\]/.test(own2) ? "[data-i42-own]" : ""; // une couleur vraiment choisie : elle se lit sur la page
      const [, main, pseudo] = tight(rest).replaceAll(OUTSIDE, "").match(/^(.*?)(::[a-z-]+)?$/);
      byLight.set(lit, [...(byLight.get(lit) ?? []), `${ROOT}${chosen}${(light || lit) && ".i42"} ${main || "*"}:where(:scope, :scope *)${pseudo ?? ""}`]);
    }
    for (const [lit, selectors] of byLight) inside(lit, `${selectors.join(", ")} { ${tight(content)} }`);
  }
  return out;
}

// Les règles d'une feuille, sorties de son bloc « @scope ».
const rules = (css) => read(css).inner.flatMap(([head, body]) => (head.startsWith("@scope") ? read(body).inner : [[head, body]]));

export function build() {
  const files = readdirSync(LOOKS).filter((name) => /^(values|details)-(\d|[a-z]+)\.css$/.test(name)).sort();
  const texts = Object.fromEntries(files.map((name) => [name, bare(readFileSync(LOOKS + name, "utf8"))]));
  const vars = [...new Set([...Object.values(texts).join("\n").matchAll(/(--l-[a-z\d-]+)\s*:/g)].map(([, name]) => name))].filter((name) => name !== "--l-turn").sort();
  const out = [
    "/* Écrit par scripts/cartes-stylees.mjs à partir des feuilles details-*.css : ne pas modifier à la main. */",
    // « i42-apart » est posée par core/theme.js quand une carte a son propre style : sans elle, le navigateur saute toute la feuille d'un coup.
    "@scope (:root.i42-apart) to (.i42-plain) {",
    `html:where(:scope).i42.i42.i42 .i42-skin { ${vars.map((name) => `${name}: initial;`).join(" ")} }`,
  ];
  let last = "";
  for (const name of files.filter((file) => file.startsWith("details"))) {
    for (const [head, body] of rules(texts[name])) {
      if (head.includes("data-i42-tune")) continue;
      for (const [, look] of head.matchAll(/data-i42-look="([a-z]+)"/g)) {
        const light = head.includes(".i42-light") ? ".i42-light" : "";
        // Une règle écrite pour un seul élément : html…[style] .x { … }
        const after = tight(head).match(/\] (.+)$|\]\) (.+)$/);
        for (const [root, rule] of rulesOf(look, after ? `& ${after[1] ?? after[2]} { ${body} }` : body, light)) {
          if (root !== last) out.push(...(last ? ["}"] : []), `@scope (${root}) {`);
          last = root;
          out.push(rule);
        }
      }
    }
  }
  return `${out.join("\n")}\n}\n}\n`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const css = build();
  writeFileSync(OUT, css);
  console.log(`skins.css écrit : ${css.split("\n").length} règles, ${Math.round(css.length / 1024)} Ko.`);
}
