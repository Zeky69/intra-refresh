// Les fichiers du site (server/public) : feuille de style, script, polices, images.
import { readFileSync } from "node:fs";
import { extname, resolve } from "node:path";
import { PUBLIC_DIR } from "./config.js";

// Seules ces adresses existent : aucun autre fichier du disque ne peut sortir.
const ALLOWED = /^\/(?:site\.(?:css|js)|style\.js|icon\.(?:png|svg)|partage(?:-[a-z]{2})?\.png|fonts\/[\w-]+\.woff2|img\/[\w-]+\.webp)$/;
const MIME = {
  ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2",
};
export function staticAsset(pathname) {
  if (!ALLOWED.test(pathname)) return null;
  try {
    const body = readFileSync(resolve(PUBLIC_DIR, pathname.slice(1)));
    const ext = extname(pathname);
    const age = ext === ".css" || ext === ".js" ? 300 : 86400;
    return { status: 200, body, headers: { "content-type": MIME[ext], "cache-control": `public, max-age=${age}` } };
  } catch { return null; }
}
