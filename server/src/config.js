// Les réglages du serveur, lus dans server/.env (modèle : .env.example). Les outils de sauvegarde s'en servent aussi.
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { REPO } from "./partage.js";

const SERVER = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const PUBLIC_DIR = resolve(SERVER, "public");

let version = "";
try { version = JSON.parse(readFileSync(resolve(SERVER, "../manifest.json"), "utf8")).version ?? ""; } catch {}
export const VERSION = version;

export const {
  PORT = "4242",
  PUBLIC_URL = "http://localhost:4242",
  CLIENT_ID,
  CLIENT_SECRET,
  API_42 = "https://api.intra.42.fr",
  GITHUB_REPO = REPO,
  GITHUB_TOKEN = "",
  GITHUB_API = "https://api.github.com",
  STORE_API = "https://clients2.google.com/service/update2/crx",
  SUPABASE_URL = "",
  SUPABASE_SECRET_KEY = "",
} = process.env;
export const DATA = resolve(process.env.DATA || resolve(SERVER, "data/42beauty.db"));
export const SECURE = PUBLIC_URL.startsWith("https:");
// Pour les tests, sur cette machine seulement : le port d'un faux site, à la place de ceux qu'ailleurs.js irait voir.
export const ELSEWHERE_TEST = /^http:\/\/localhost:/.test(PUBLIC_URL) ? Number(process.env.ELSEWHERE_TEST) || 0 : 0;

// Les extensions installées avant le changement de domaine passent encore par l'ancien : la connexion y commence et y finit.
const OLD_URL = "https://42beauty.codeky.fr";
export const isOld = (request) => PUBLIC_URL !== OLD_URL && request.headers.host === new URL(OLD_URL).host;
export const backTo = (request) => `${isOld(request) ? OLD_URL : PUBLIC_URL}/auth/callback`;
