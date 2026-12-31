// Les vraies animations de l'extension, pour le site : le code de src/effects/signature/ tel quel, un paquet par thème.
//   /arrivees/moteur.js, /arrivees/<thème>.js, /arrivees/manga-planches.json ; le lecteur est public/arrivees.js, les images public/arrivees/*.webp.
// Chaque fichier ne passe qu'une fois, même s'il sert à deux thèmes (Baleine céleste reprend le ciel d'Anime).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const HERE = new URL("../../src/effects/signature/", import.meta.url);
const files = (theme, names) => names.split(" ").map((name) => (name ? `${theme}-${name}` : theme));
const PACKS = {
  moteur: ["engine", "common", "studio"],
  sakura: [...files("sakura", "matiere arbre decor moteur cadre banniere arrivee"), "sakura"],
  anime: [...files("anime", "matiere ciel decor ville energie scene arrivee banniere"), "anime"],
  baleine: ["anime-matiere", "anime-ciel", ...files("baleine", "matiere corps eau fille scene cadre banniere arrivee"), "baleine"],
  dragon: [...files("dragon", "matiere points corps oeil banniere"), "dragon"],
  kitsune: [...files("kitsune", "matiere renard nuit banniere"), "kitsune"],
  manga: [...files("manga", "matiere banniere arrivee"), "manga"],
};
export const PLACES = JSON.parse(readFileSync(new URL("./arrivees.json", import.meta.url), "utf8"));
export const OPENINGS = Object.keys(PLACES);

// Dans l'extension, le navigateur donne l'adresse des fichiers ; ici, c'est ce faux « chrome ».
const START = 'const chrome = { runtime: { getURL: (path) => `/arrivees/${path.split("/").pop()}` } }, I42 = globalThis.I42 ??= { dom: {} }, seen = I42.seen ??= new Set();\n';
const code = (name) => `if (!seen.has("${name}")) { seen.add("${name}");\n${readFileSync(new URL(`${name}.js`, HERE), "utf8")}\n}\n`;
const made = new Map();
function pack(path) {
  if (made.has(path)) return made.get(path);
  const [, name, kind] = path.match(/^\/arrivees\/([a-z-]+)\.(js|json)$/) ?? [];
  let text = null;
  if (kind === "js" && Object.hasOwn(PACKS, name)) text = `(() => {\n${START}${PACKS[name].map(code).join("")}})();\n`;
  if (kind === "json" && name === "manga-planches") text = readFileSync(new URL("manga-planches.json", HERE), "utf8");
  if (text === null) return null;
  const one = { plain: Buffer.from(text), small: gzipSync(text, { level: 9 }), type: kind === "js" ? "text/javascript" : "application/json", mark: createHash("sha256").update(text).digest("hex").slice(0, 8) };
  made.set(path, one);
  return one;
}
export const packMark = (name) => pack(`/arrivees/${name}.js`).mark;
export function openingAsset(path, accept = "") {
  const one = pack(path);
  if (!one) return null;
  const small = /\bgzip\b/.test(accept);
  return { status: 200, body: small ? one.small : one.plain, headers: { "content-type": `${one.type}; charset=utf-8`, "cache-control": "public, max-age=3600", vary: "Accept-Encoding", ...(small ? { "content-encoding": "gzip" } : {}) } };
}
