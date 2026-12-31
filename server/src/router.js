// Quelle adresse fait quoi.
import { openingAsset } from "./arrivees.js";
import { callback, claim, eraseAccount, signOut, signOutAll, start, userOf } from "./auth.js";
import { lastBackup } from "./backup.js";
import { isOld, PUBLIC_URL, VERSION } from "./config.js";
import { sql } from "./database.js";
import { downloads, people } from "./compteur.js";
import { findGuide } from "./guides/index.js";
import { bodyOf, json, limit, page, Refusal } from "./http.js";
import { LANGS, preferred } from "./langues/index.js";
import { informed, markList, opened } from "./marques.js";
import { isUp, writable } from "./miroir.js";
import { indexKey, KEY_PATH, robots, sitemap } from "./moteurs.js";
import { home } from "./pages/accueil.js";
import { guidePage } from "./pages/guide.js";
import { stylePage } from "./pages/style.js";
import { dropPicture, keepPicture, myPicture, PICTURES, publicPicture } from "./pictures.js";
import { profileList, profileOf, publish, unpublish } from "./profiles.js";
import { linkedIcon, linkedPicture } from "./relais.js";
import { downloadRedirect, firefoxDownload, knownVersion, latestRelease } from "./releases.js";
import { storeVersion } from "./store.js";
import { staticAsset } from "./static.js";
import { sync } from "./sync.js";

const homePage = (lang, headers = {}) =>
  page(200, home(lang, knownVersion() || VERSION, PUBLIC_URL, { people: people(), downloads: downloads() }, storeVersion()), { "cache-control": "public, max-age=60", ...headers });

// Un style partagé. Il est après « # » dans l'adresse : le navigateur ne l'envoie pas, le serveur ne sait donc pas quel style est ouvert.
const sharedStyle = (lang, headers = {}) =>
  page(200, stylePage(lang), { "cache-control": "public, max-age=60", "x-robots-tag": "noindex", ...headers });

function health() {
  sql("SELECT 1").get();
  let last = null;
  try { last = lastBackup(); } catch (error) { console.error(`Dossier des sauvegardes illisible : ${error.message}`); }
  return { ok: true, storage: isUp(), backup: last && new Date(last).toISOString() };
}

const ROUTES = {
  "GET /download": () => downloadRedirect("intra-refresh.zip"),
  "GET /download/crx": () => downloadRedirect("intra-refresh.crx"),
  "GET /download/firefox": () => firefoxDownload(),
  "GET /health": () => json(health()),
  "GET /robots.txt": robots,
  "GET /sitemap.xml": sitemap,
  [`GET ${KEY_PATH}`]: indexKey,
  "GET /api/update": async () => json({ ...(await latestRelease()), store: storeVersion() }, { "cache-control": "public, max-age=300" }),
  "GET /auth/start": (request, { url }) => start(request, url),
  "GET /auth/callback": (request, { url }) => callback(request, url),
  "POST /api/claim": async (request) => json(await claim(request)),
  "GET /api/profiles": () => json(profileList(), { "cache-control": "public, max-age=60" }),
  "GET /api/marks": () => json(markList(), { "cache-control": "public, max-age=60" }),
};
const SIGN_IN = new Set(["GET /auth/start", "GET /auth/callback", "POST /api/claim"]);
// Celles-ci demandent d'être connecté.
const MINE = {
  "POST /api/sync": async (user, request) => sync(user, await bodyOf(request, 1e6)),
  "PUT /api/profile": async (user, request) => publish(user, await bodyOf(request, 4e5)),
  "DELETE /api/profile": unpublish,
  "PUT /api/mark": informed,
  "PUT /api/open": opened,
  "POST /api/logout": signOut,
  "POST /api/logout/all": signOutAll,
  "DELETE /api/account": eraseAccount,
  ...Object.fromEntries(PICTURES.flatMap((kind) => [
    [`GET /api/pictures/${kind}`, (user) => myPicture(user, kind)],
    [`PUT /api/pictures/${kind}`, async (user, request) => keepPicture(user, kind, await bodyOf(request, 4.3e6))],
    [`DELETE /api/pictures/${kind}`, (user) => dropPicture(user, kind)],
  ])),
};

export async function answer(request) {
  if (!URL.canParse(request.url, "http://local")) throw new Refusal(400, "Invalid address.");
  const url = new URL(request.url, "http://local");
  // HEAD demande la même chose que GET, sans le contenu (Node ne l'envoie pas) : le Chrome Web Store et d'autres sites
  // vérifient ainsi qu'un lien existe. Pas pour la connexion ni l'API, qui n'en ont pas besoin.
  const method = request.method === "HEAD" && !/^\/(?:auth|api)\//.test(url.pathname) ? "GET" : request.method;
  const route = `${method} ${url.pathname}`;
  const get = method === "GET";
  const spoken = get && LANGS.find((lang) => url.pathname === `/${lang}`);
  // Le serveur n'écoute que la machine elle-même : cet en-tête vient forcément de Caddy.
  const ip = request.headers["x-real-ip"] ?? request.socket.remoteAddress;
  limit(ip, 1500); // tout un campus peut partager la même adresse
  if (isOld(request) && (route === "GET /" || spoken)) {
    return { status: 301, body: "", headers: { location: PUBLIC_URL + url.pathname, "cache-control": "public, max-age=3600" } };
  }
  // « / » suit la langue du navigateur ; chaque langue a aussi son adresse.
  if (route === "GET /") {
    const lang = preferred(request.headers["accept-language"]);
    if (lang === "fr") return homePage("fr", { vary: "Accept-Language" });
    return { status: 302, body: "", headers: { location: `/${lang}`, vary: "Accept-Language", "cache-control": "no-store" } };
  }
  if (spoken) return homePage(spoken);
  // « /fr/ » est la même page que « /fr » : une seule adresse compte pour les moteurs de recherche.
  const bare = get && url.pathname.replace(/\/+$/, "");
  if (bare && bare !== url.pathname && (LANGS.includes(bare.slice(1)) || findGuide(bare))) {
    return { status: 301, body: "", headers: { location: PUBLIC_URL + bare, "cache-control": "public, max-age=3600" } };
  }
  const guide = get && findGuide(url.pathname);
  if (guide) return page(200, guidePage(guide.lang, guide.id, PUBLIC_URL), { "cache-control": "public, max-age=300" });
  if (route === "GET /style") return sharedStyle(preferred(request.headers["accept-language"]), { vary: "Accept-Language" });
  const styled = get && LANGS.find((lang) => url.pathname === `/style/${lang}`);
  if (styled) return sharedStyle(styled);

  if (SIGN_IN.has(route)) limit(`auth ${ip}`, 60);
  if (Object.hasOwn(ROUTES, route)) return ROUTES[route](request, { url });
  if (Object.hasOwn(MINE, route)) {
    const user = userOf(request);
    if (!get) writable();
    return json(await MINE[route](user, request));
  }

  const asset = get && staticAsset(url.pathname, request.headers.range);
  if (asset) return asset;
  const opening = get && openingAsset(url.pathname, request.headers["accept-encoding"]);
  if (opening) return opening;
  const login = get && url.pathname.match(/^\/api\/profiles\/([\w-]{1,40})$/)?.[1];
  const profile = login && profileOf(login);
  if (profile) return json(profile);
  const [, owner, id] = (get && url.pathname.match(/^\/api\/profiles\/([\w-]{1,40})\/pictures\/([\da-f]{32})$/)) || [];
  const picture = owner && await publicPicture(owner, id);
  if (picture) return json(picture, { "cache-control": "public, max-age=3600" });
  const [, whose, kind, print] = (get && url.pathname.match(/^\/api\/profiles\/([\w-]{1,40})\/(linked|icons)\/([\da-f]{32})$/)) || [];
  if (whose) {
    limit(`linked ${ip}`, 600);
    return (kind === "icons" ? linkedIcon : linkedPicture)(whose.toLowerCase(), print);
  }
  throw new Refusal(404, "Not found.");
}
