// Les fichiers du site (server/public) : feuille de style, script, polices, images.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { extname, resolve } from "node:path";
import { PUBLIC_DIR } from "./config.js";

// Seules ces adresses existent : aucun autre fichier du disque ne peut sortir.
const ALLOWED = /^\/(?:(?:site|arrivees)\.(?:css|js)|style\.js|icon\.(?:png|svg)|partage(?:-[a-z]{2})?\.png|fonts\/[\w-]+\.woff2|(?:img|video|arrivees)\/[\w-]+\.webp|video\/[\w-]+\.mp4)$/;
const MIME = {
  ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2", ".mp4": "video/mp4",
};
// L'adresse d'un fichier avec l'empreinte de son contenu : après une mise en ligne, une page neuve ne reçoit jamais l'ancien style ou script gardé en mémoire.
const stamps = new Map();
export function stamped(path) {
  if (!stamps.has(path)) stamps.set(path, createHash("sha256").update(readFileSync(resolve(PUBLIC_DIR, path.slice(1)))).digest("hex").slice(0, 8));
  return `${path}?${stamps.get(path)}`;
}
// Safari ne lit une vidéo que par morceaux (« Range: bytes=0-1 ») : la réponse est alors 206, avec la partie demandée.
function part(body, headers, range) {
  const [, from, to] = /^bytes=(\d*)-(\d*)$/.exec(range ?? "") ?? [];
  if (!from && !to) return { status: 200, body, headers };
  const first = from ? Number(from) : Math.max(0, body.length - Number(to));
  const last = from && to ? Math.min(Number(to), body.length - 1) : body.length - 1;
  if (first > last) return { status: 416, body: "", headers: { ...headers, "content-range": `bytes */${body.length}` } };
  return { status: 206, body: body.subarray(first, last + 1), headers: { ...headers, "content-range": `bytes ${first}-${last}/${body.length}` } };
}
export function staticAsset(pathname, range) {
  if (!ALLOWED.test(pathname)) return null;
  try {
    const body = readFileSync(resolve(PUBLIC_DIR, pathname.slice(1)));
    const ext = extname(pathname);
    const age = ext === ".css" || ext === ".js" ? 300 : 86400;
    const headers = { "content-type": MIME[ext], "cache-control": `public, max-age=${age}` };
    return ext === ".mp4" ? part(body, { ...headers, "accept-ranges": "bytes" }, range) : { status: 200, body, headers };
  } catch { return null; }
}
