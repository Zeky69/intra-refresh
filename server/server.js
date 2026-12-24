// 42beauty : connexion avec 42, synchronisation des réglages, profils publics. Aucune dépendance (Node 22.13 ou plus).
import { createServer } from "node:http";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdirSync, chmodSync, readFileSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import "../clean.js";
import "../config.js";
import { home, signedIn, problem } from "./pages.js";
import { LANGS, preferred } from "./langues.js";
import { withClientSecret } from "./client-secrets.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = resolve(here, "public");
let VERSION = "";
try { VERSION = JSON.parse(readFileSync(resolve(here, "../manifest.json"), "utf8")).version ?? ""; } catch {}
const { PORT = "4242", PUBLIC_URL = "http://localhost:4242", CLIENT_ID, CLIENT_SECRET, DATA = resolve(here, "data/42beauty.db"), API_42 = "https://api.intra.42.fr", GITHUB_REPO = globalThis.I42_REPO ?? "", GITHUB_TOKEN = "" } = process.env;
if (!CLIENT_ID || !CLIENT_SECRET) { console.error("CLIENT_ID et CLIENT_SECRET manquent : remplis server/.env (modèle : server/.env.example)."); process.exit(1); }
const SECURE = PUBLIC_URL.startsWith("https:");
// Les extensions installées avant le changement de domaine passent encore par l'ancien : la connexion y commence et y finit.
const OLD_URL = "https://42beauty.codeky.fr";
const isOld = (request) => PUBLIC_URL !== OLD_URL && request.headers.host === new URL(OLD_URL).host;
const backTo = (request) => `${isOld(request) ? OLD_URL : PUBLIC_URL}/auth/callback`;
const { cleanProfile } = globalThis.I42_CLEAN;

// ---------- Données ----------
mkdirSync(dirname(DATA), { recursive: true, mode: 0o700 });
const db = new DatabaseSync(DATA);
chmodSync(DATA, 0o600);
db.exec(`PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON; PRAGMA busy_timeout = 3000;
  CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, login TEXT NOT NULL UNIQUE, rev INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, seen INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS saved (user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, key TEXT NOT NULL, value TEXT NOT NULL, rev INTEGER NOT NULL, PRIMARY KEY (user, key));
  CREATE TABLE IF NOT EXISTS profiles (user INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, body TEXT NOT NULL, rev INTEGER NOT NULL);`);
const cache = new Map();
const sql = (text) => { if (!cache.has(text)) cache.set(text, db.prepare(text)); return cache.get(text); };
function together(work) {
  db.exec("BEGIN IMMEDIATE");
  try { const result = work(); db.exec("COMMIT"); return result; } catch (error) { db.exec("ROLLBACK"); throw error; }
}

// ---------- Outils ----------
class Refusal extends Error { constructor(status, message) { super(message); this.status = status; } }
const hash = (text) => createHash("sha256").update(text).digest("base64url");
const secret = () => randomBytes(32).toString("base64url");
const same = (a, b) => { const [x, y] = [Buffer.from(String(a)), Buffer.from(String(b))]; return x.length === y.length && timingSafeEqual(x, y); };
const isKey = (text) => typeof text === "string" && /^[\w-]{43}$/.test(text);
const DAY = 864e5;
const SESSION = 180 * DAY;

// Valeurs courtes gardées en mémoire, avec une fin de vie et une taille limitée.
class Brief {
  constructor(life, max = 5000) { Object.assign(this, { life, max, map: new Map() }); }
  set(key, value) { if (this.map.size >= this.max) this.map.delete(this.map.keys().next().value); this.map.set(key, { value, end: Date.now() + this.life }); }
  take(key) { const found = this.map.get(key); this.map.delete(key); return found && found.end > Date.now() ? found.value : undefined; }
  sweep() { for (const [key, { end }] of this.map) if (end <= Date.now()) this.map.delete(key); }
}
const states = new Brief(10 * 6e4);
const codes = new Brief(5 * 6e4);

// Nombre de demandes par minute et par adresse (ou par compte).
let counts = new Map();
function limit(who, max) {
  const count = (counts.get(who) ?? 0) + 1;
  counts.set(who, count);
  if (count > max) throw new Refusal(429, "Too many requests. Try again in a minute.");
}
setInterval(() => { counts = new Map(); states.sweep(); codes.sweep(); }, 6e4).unref();
const tidy = () => sql("DELETE FROM sessions WHERE seen < ?").run(Date.now() - SESSION);
tidy();
setInterval(tidy, DAY).unref();

async function bodyOf(request, max) {
  if (!/^application\/json\b/.test(request.headers["content-type"] ?? "")) throw new Refusal(415, "JSON expected.");
  let size = 0;
  const parts = [];
  for await (const part of request) { size += part.length; if (size > max) throw new Refusal(413, "Too large."); parts.push(part); }
  try { const body = JSON.parse(Buffer.concat(parts).toString("utf8")); if (body && typeof body === "object") return body; } catch {}
  throw new Refusal(400, "Invalid JSON.");
}
function userOf(request) {
  const token = request.headers.authorization?.match(/^Bearer ([\w-]{43})$/)?.[1];
  const found = token && sql("SELECT s.hash, s.seen, u.id, u.login, u.rev FROM sessions s JOIN users u ON u.id = s.user WHERE s.hash = ?").get(hash(token));
  if (!found || found.seen < Date.now() - SESSION) throw new Refusal(401, "Signed out.");
  if (found.seen < Date.now() - DAY) sql("UPDATE sessions SET seen = ? WHERE hash = ?").run(Date.now(), found.hash);
  limit(`user ${found.id}`, 120);
  return found;
}

// ---------- Connexion avec 42 ----------
// L'extension garde une clé secrète et n'envoie que son empreinte : seul le navigateur qui a commencé peut terminer.
function start(request, url) {
  const challenge = url.searchParams.get("c");
  if (!isKey(challenge)) throw new Refusal(400, "Start from the extension.");
  const state = secret();
  const back = backTo(request);
  states.set(state, { challenge, back });
  const to = new URL("/oauth/authorize", API_42);
  to.search = new URLSearchParams({ client_id: CLIENT_ID, redirect_uri: back, response_type: "code", scope: "public", state });
  return { status: 302, headers: { location: to.href, "set-cookie": `state=${state}; Path=/auth; HttpOnly; SameSite=Lax; Max-Age=600${SECURE ? "; Secure" : ""}` } };
}
// Le secret vient de 42-secrets. Si 42 le refuse, il est renouvelé puis la demande est réessayée.
async function tokenFor(code, back) {
  const { access_token: token, error } = await withClientSecret(async (key) => {
    const answer = await fetch(new URL("/oauth/token", API_42), { method: "POST", signal: AbortSignal.timeout(15000), body: new URLSearchParams({ grant_type: "authorization_code", client_id: CLIENT_ID, client_secret: key, code, redirect_uri: back }) });
    const body = await answer.json().catch(() => ({}));
    return body.access_token || body.error ? body : { error: String(answer.status) };
  });
  if (!token) throw new Error(`token ${error}`);
  return token;
}
async function callback(request, url) {
  const forget = { "set-cookie": `state=; Path=/auth; HttpOnly; SameSite=Lax; Max-Age=0${SECURE ? "; Secure" : ""}` };
  const state = url.searchParams.get("state") ?? "";
  const cookie = request.headers.cookie?.match(/(?:^|; )state=([\w-]{43})(?:;|$)/)?.[1] ?? "";
  const { challenge, back } = states.take(state) ?? {};
  if (!challenge || !same(state, cookie)) return page(400, problem("This sign-in has expired."), forget);
  const code = url.searchParams.get("code");
  if (!code) return page(400, problem("You did not allow the sign-in."), forget);
  let me;
  try {
    // Le jeton de 42 sert une seule fois, pour lire le login. Il n'est jamais enregistré.
    const token = await tokenFor(code, back);
    const who = await fetch(new URL("/v2/me", API_42), { signal: AbortSignal.timeout(15000), headers: { authorization: `Bearer ${token}` } });
    if (!who.ok) throw new Error(`me ${who.status}`);
    me = await who.json();
    if (!Number.isInteger(me.id) || !/^[\w-]{1,40}$/.test(me.login)) throw new Error("me");
  } catch (error) {
    console.error("42 :", error.message);
    return page(502, problem("42 did not answer correctly."), forget);
  }
  const login = me.login.toLowerCase();
  together(() => {
    // Login repris par quelqu'un d'autre : l'ancien compte le libère, et son profil n'est plus public.
    const old = sql("SELECT id FROM users WHERE login = ? AND id <> ?").get(login, me.id);
    if (old) { sql("DELETE FROM profiles WHERE user = ?").run(old.id); sql("UPDATE users SET login = ? WHERE id = ?").run(`#${old.id}`, old.id); }
    sql("INSERT INTO users (id, login) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET login = excluded.login").run(me.id, login);
  });
  const pass = secret();
  codes.set(pass, { challenge, user: me.id, login });
  return page(200, signedIn(login, pass), forget);
}
async function claim(request) {
  const { code, verifier } = await bodyOf(request, 1000);
  if (!isKey(code) || !isKey(verifier)) throw new Refusal(400, "Invalid code.");
  const found = codes.take(code);
  if (!found || !same(hash(verifier), found.challenge)) throw new Refusal(400, "This sign-in has expired.");
  const token = secret();
  sql("INSERT INTO sessions (hash, user, seen) VALUES (?, ?, ?)").run(hash(token), found.user, Date.now());
  return { token, login: found.login, saved: Boolean(sql("SELECT 1 FROM saved WHERE user = ? LIMIT 1").get(found.user)) };
}

// ---------- Synchronisation ----------
const KEYS = new Set(["on", "theme", "accent", "radius", "density", "track", "calendar", "skills", "look", "shade", "tunes", "holy", "friendsCard", "seeOthers", "friends", "board-home", "board-profile", "boardNotes"]);
// Reçoit les changements d'un navigateur et rend ceux des autres depuis sa dernière visite.
function sync(user, { since, changes }) {
  if (!Number.isInteger(since) || since < 0 || !changes || typeof changes !== "object" || Array.isArray(changes)) throw new Refusal(400, "Invalid changes.");
  const list = Object.entries(changes);
  for (const [key, value] of list) {
    if (!KEYS.has(key)) throw new Refusal(400, "Unknown setting.");
    if (Buffer.byteLength(JSON.stringify(value)) > 1e5) throw new Refusal(413, "Too large.");
  }
  return together(() => {
    let { rev } = sql("SELECT rev FROM users WHERE id = ?").get(user.id);
    const others = sql("SELECT key, value FROM saved WHERE user = ? AND rev > ?").all(user.id, since > rev ? 0 : since).filter(({ key }) => !Object.hasOwn(changes, key));
    const before = rev;
    for (const [key, value] of list) {
      const text = JSON.stringify(value);
      if (sql("SELECT value FROM saved WHERE user = ? AND key = ?").get(user.id, key)?.value === text) continue;
      if (rev === before) rev += 1;
      sql("INSERT INTO saved (user, key, value, rev) VALUES (?, ?, ?, ?) ON CONFLICT (user, key) DO UPDATE SET value = excluded.value, rev = excluded.rev").run(user.id, key, text, rev);
    }
    if (rev !== before) sql("UPDATE users SET rev = ? WHERE id = ?").run(rev, user.id);
    return { login: user.login, rev, values: Object.fromEntries(others.map(({ key, value }) => [key, JSON.parse(value)])), public: Boolean(sql("SELECT 1 FROM profiles WHERE user = ?").get(user.id)) };
  });
}

// ---------- Profils publics ----------
function publish(user, body) {
  const profile = cleanProfile(body);
  if (!profile) throw new Refusal(400, "Invalid profile.");
  const text = JSON.stringify(profile);
  sql("INSERT INTO profiles (user, body, rev) VALUES (?, ?, ?) ON CONFLICT (user) DO UPDATE SET body = excluded.body, rev = excluded.rev WHERE body <> excluded.body").run(user.id, text, Date.now());
  return { public: true };
}

// ---------- Dernière release GitHub (mise en cache pour tout le campus) ----------
const RELEASE_TTL = 5 * 6e4;
const FIREFOX_ZIP = "intra-refresh-firefox.zip";
let releaseCache = { at: 0, etag: "", data: null };
let releasePending = null;
async function latestRelease() {
  if (!/^[\w.-]+\/[\w.-]+$/.test(GITHUB_REPO) || GITHUB_REPO === "OWNER/REPO") throw new Refusal(404, "Updates not configured.");
  if (releaseCache.data && Date.now() - releaseCache.at < RELEASE_TTL) return releaseCache.data;
  if (releasePending) return releasePending;
  releasePending = (async () => {
    try {
      const headers = { accept: "application/vnd.github+json", "user-agent": "42beauty" };
      if (GITHUB_TOKEN) headers.authorization = `Bearer ${GITHUB_TOKEN}`;
      if (releaseCache.etag) headers["if-none-match"] = releaseCache.etag;
      const response = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, { headers, signal: AbortSignal.timeout(10000) });
      if (response.status === 304 && releaseCache.data) { releaseCache.at = Date.now(); return releaseCache.data; }
      if (!response.ok) throw new Error(`github ${response.status}`);
      const raw = await response.json();
      const tag = String(raw.tag_name ?? "");
      const version = tag.replace(/^v/i, "").split("-")[0];
      if (!/^\d+(\.\d+){0,3}$/.test(version)) throw new Error("version");
      const assets = Array.isArray(raw.assets) ? raw.assets : [];
      const zip = assets.find((a) => a.name === "intra-refresh.zip") ?? assets.find((a) => /\.zip$/i.test(a.name ?? ""));
      const crx = assets.find((a) => a.name === "intra-refresh.crx") ?? assets.find((a) => /\.crx$/i.test(a.name ?? ""));
      const data = {
        version, tag,
        url: raw.html_url || `https://github.com/${GITHUB_REPO}/releases/latest`,
        download: zip?.browser_download_url || raw.zipball_url || raw.html_url || "",
        crx: crx?.browser_download_url || "",
        firefox: assets.some((a) => a.name === FIREFOX_ZIP),
        notes: typeof raw.body === "string" ? raw.body.trim().slice(0, 1200) : "",
        at: raw.published_at || "",
      };
      releaseCache = { at: Date.now(), etag: response.headers.get("etag") ?? "", data };
      return data;
    } catch {
      if (releaseCache.data) return releaseCache.data;
      throw new Refusal(502, "Release check failed.");
    } finally {
      releasePending = null;
    }
  })();
  return releasePending;
}

// ---------- Fichiers statiques du site ----------
const ASSET_ROUTE = /^\/(?:site\.(?:css|js)|icon\.(?:png|svg)|partage(?:-[a-z]{2})?\.png|fonts\/[\w-]+\.woff2|img\/[\w-]+\.webp)$/;
const MIME = { ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2" };
function staticAsset(pathname) {
  if (!ASSET_ROUTE.test(pathname)) return null;
  try {
    const body = readFileSync(resolve(PUBLIC_DIR, pathname.slice(1)));
    const ext = extname(pathname);
    const cache = ext === ".css" || ext === ".js" ? "public, max-age=300" : "public, max-age=86400";
    return { status: 200, body, headers: { "content-type": MIME[ext], "cache-control": cache } };
  } catch { return null; }
}
function downloadRedirect(asset) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(GITHUB_REPO) || GITHUB_REPO === "OWNER/REPO") throw new Refusal(404, "Not configured.");
  return { status: 302, body: "", headers: { location: `https://github.com/${GITHUB_REPO}/releases/latest/download/${asset}`, "cache-control": "no-store" } };
}

// La version Firefox vient de la release GitHub dès qu'elle y est. Sinon, du fichier posé à côté du site.
async function firefoxDownload() {
  const release = await latestRelease().catch(() => null);
  if (release?.firefox) return downloadRedirect(FIREFOX_ZIP);
  try {
    return { status: 200, body: readFileSync(resolve(PUBLIC_DIR, FIREFOX_ZIP)), headers: { "content-type": "application/zip", "content-disposition": `attachment; filename="${FIREFOX_ZIP}"`, "cache-control": "no-cache" } };
  } catch { throw new Refusal(404, "Not found."); }
}

// ---------- Réponses ----------
const SAFE = {
  "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "x-frame-options": "DENY", "cross-origin-opener-policy": "same-origin",
  "content-security-policy": "default-src 'none'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  ...(SECURE ? { "strict-transport-security": "max-age=31536000" } : {}),
};
const page = (status, body, headers = {}) => ({ status, body, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", ...headers } });
const json = (value, headers = {}) => ({ status: 200, body: JSON.stringify(value), headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });

const homePage = (lang, headers = {}) => page(200, home(lang, releaseCache.data?.version || VERSION, PUBLIC_URL), { "cache-control": "public, max-age=60", ...headers });

async function answer(request) {
  const url = new URL(request.url, "http://local");
  const route = `${request.method} ${url.pathname}`;
  const spoken = LANGS.find((lang) => url.pathname === `/${lang}`);
  // Le serveur n'écoute que la machine elle-même : cet en-tête vient forcément de Caddy.
  const ip = request.headers["x-real-ip"] ?? request.socket.remoteAddress;
  limit(ip, 1500); // tout un campus peut partager la même adresse
  if (isOld(request) && request.method === "GET" && (url.pathname === "/" || spoken)) return { status: 301, body: "", headers: { location: PUBLIC_URL + url.pathname, "cache-control": "public, max-age=3600" } };
  // « / » suit la langue du navigateur ; chaque langue a aussi son adresse.
  if (route === "GET /") {
    const lang = preferred(request.headers["accept-language"]);
    if (lang !== "fr") return { status: 302, body: "", headers: { location: `/${lang}`, vary: "Accept-Language", "cache-control": "no-store" } };
    return homePage("fr", { vary: "Accept-Language" });
  }
  if (request.method === "GET" && spoken) return homePage(spoken);
  switch (route) {
    case "GET /download": return downloadRedirect("intra-refresh.zip");
    case "GET /download/crx": return downloadRedirect("intra-refresh.crx");
    case "GET /download/firefox": return firefoxDownload();
    case "GET /health": sql("SELECT 1").get(); return json({ ok: true });
    case "GET /api/update": return json(await latestRelease(), { "cache-control": "public, max-age=300" });
    case "GET /auth/start": limit(`auth ${ip}`, 60); return start(request, url);
    case "GET /auth/callback": limit(`auth ${ip}`, 60); return callback(request, url);
    case "POST /api/claim": limit(`auth ${ip}`, 60); return json(await claim(request));
    case "POST /api/sync": { const user = userOf(request); return json(sync(user, await bodyOf(request, 1e6))); }
    case "PUT /api/profile": { const user = userOf(request); return json(publish(user, await bodyOf(request, 1e5))); }
    case "DELETE /api/profile": { const user = userOf(request); sql("DELETE FROM profiles WHERE user = ?").run(user.id); return json({ public: false }); }
    case "POST /api/logout": { const user = userOf(request); sql("DELETE FROM sessions WHERE hash = ?").run(user.hash); return json({ ok: true }); }
    case "DELETE /api/account": { const user = userOf(request); sql("DELETE FROM users WHERE id = ?").run(user.id); return json({ ok: true }); }
    // La liste entière, pas une question par profil : le serveur n'apprend pas quels profils tu regardes.
    case "GET /api/profiles": return json(Object.fromEntries(sql("SELECT u.login, p.rev FROM profiles p JOIN users u ON u.id = p.user").all().map(({ login, rev }) => [login, rev])), { "cache-control": "public, max-age=60" });
  }
  if (request.method === "GET") {
    const asset = staticAsset(url.pathname);
    if (asset) return asset;
  }
  const login = request.method === "GET" && url.pathname.match(/^\/api\/profiles\/([\w-]{1,40})$/)?.[1];
  const found = login && sql("SELECT p.body, p.rev FROM profiles p JOIN users u ON u.id = p.user WHERE u.login = ?").get(login.toLowerCase());
  if (found) return json({ rev: found.rev, ...JSON.parse(found.body) });
  throw new Refusal(404, "Not found.");
}

const server = createServer(async (request, response) => {
  let result;
  try { result = await answer(request); } catch (error) {
    if (!(error instanceof Refusal)) console.error(error);
    result = { ...json({ error: error instanceof Refusal ? error.message : "Server error." }), status: error.status ?? 500 };
    if (error.status === 413) result.headers.connection = "close";
  }
  response.writeHead(result.status, { ...SAFE, ...result.headers });
  response.end(result.body);
});
server.requestTimeout = 20000;
server.listen(Number(PORT), "127.0.0.1", () => console.log(`42beauty : ${PUBLIC_URL} (port ${PORT})`));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => { server.close(() => { db.close(); process.exit(0); }); server.closeIdleConnections(); setTimeout(() => process.exit(0), 3000).unref(); });
