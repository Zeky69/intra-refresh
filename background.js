// Compte 42beauty : connexion, synchronisation entre navigateurs, profils publics. Seul ce fichier parle au serveur.
// Firefox charge ces trois fichiers depuis son manifeste.
if (typeof importScripts === "function") importScripts("config.js", "clean.js", "langs.js");
const FIREFOX = Boolean(chrome.runtime.getManifest().browser_specific_settings);
const SERVER = globalThis.I42_SERVER;
const REPO = globalThis.I42_REPO ?? "";
const SETTINGS = ["on", "theme", "accent", "radius", "density", "track", "calendar", "skills", "look", "shade", "tunes", "holy", "friendsCard", "seeOthers", "friends"];
const BOARDS = ["board-home", "board-profile"];
const KEYS = [...SETTINGS, ...BOARDS, "boardNotes"];
const { sync, local } = chrome.storage;
const text = (value) => (value === undefined || value === null ? "null" : JSON.stringify(value));

// ---------- Outils ----------
async function ask(method, path, { token, body } = {}) {
  const response = await fetch(SERVER + path, {
    method, credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(15000),
    headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body ? { "content-type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!response.ok) throw Object.assign(new Error((await response.json().catch(() => ({}))).error || `Error ${response.status}`), { status: response.status });
  return response.json();
}
const accountOf = async () => (await local.get({ account: null })).account;
const keep = async (change) => { const account = { ...(await accountOf()), ...change }; await local.set({ account }); return account; };
const forget = (expired = false) => local.set({ account: expired ? { expired: true } : null });

// Une seule opération à la fois : deux synchronisations croisées perdraient des changements.
let line = Promise.resolve();
const inLine = (work) => (line = line.catch(() => {}).then(work));

async function current() {
  const [far, near] = await Promise.all([sync.get(KEYS), local.get([...BOARDS, "boardNotes"])]);
  const values = { ...far, boardNotes: near.boardNotes };
  // Une grande disposition peut être gardée hors du stockage synchronisé du navigateur (voir board.js).
  for (const key of BOARDS) values[key] = far[key] ?? near[key];
  return values;
}
async function write(values) {
  for (const [key, value] of Object.entries(values)) {
    if (!KEYS.includes(key)) continue;
    if (key === "boardNotes") { await local.set({ boardNotes: value ?? {} }); continue; }
    if (value === null) { await sync.remove(key); if (BOARDS.includes(key)) await local.remove(key); continue; }
    try { await sync.set({ [key]: value }); if (BOARDS.includes(key)) await local.remove(key); } catch { await sync.remove(key); await local.set({ [key]: value }); }
  }
}

// ---------- Accord (Firefox) ----------
// Firefox demande l'accord de la personne avant tout envoi, et elle peut le retirer dans ses réglages. Ailleurs, se connecter suffit.
const DATA = ["personallyIdentifyingInfo", "authenticationInfo", "browsingActivity"];
async function allowed(types = DATA) {
  if (!FIREFOX) return true;
  const { data_collection: given = [] } = await chrome.permissions.getAll();
  return types.every((type) => given.includes(type));
}

// ---------- Synchronisation ----------
async function syncNow() {
  let account = await accountOf();
  if (!account?.token || account.pending || !await allowed()) return account;
  try {
    const values = await current();
    const seen = account.seen ?? {};
    const changes = Object.fromEntries(KEYS.filter((key) => text(values[key]) !== (seen[key] ?? "null")).map((key) => [key, values[key] ?? null]));
    const push = () => ask("POST", "/api/sync", { token: account.token, body: { since: account.rev ?? 0, changes } });
    // Un serveur plus ancien refuse un réglage qu'il ne connaît pas : le reste part quand même, celui-ci plus tard.
    const answer = await push().catch((error) => { if (error.status !== 400 || !("tunes" in changes || "holy" in changes)) throw error; delete changes.holy; return push(); }).catch((error) => { if (error.status !== 400 || !("tunes" in changes)) throw error; delete changes.tunes; return push(); });
    const next = { ...seen };
    for (const [key, value] of [...Object.entries(changes), ...Object.entries(answer.values)]) next[key] = text(value);
    // Noté avant d'écrire : ce qui vient du serveur n'y repart pas.
    account = await keep({ login: answer.login, rev: answer.rev, seen: next, public: answer.public, at: Date.now(), error: "" });
    await write(answer.values);
    if (account.public) await publish(account);
    return await accountOf();
  } catch (error) {
    if (error.status === 401) { await forget(true); return accountOf(); }
    return keep({ error: error.status ? error.message : "offline" });
  }
}

// ---------- Profil public ----------
async function publish(account) {
  const [values, { coalition }] = await Promise.all([current(), local.get({ coalition: "" })]);
  const { look, shade, theme, accent = "auto", radius, density, tunes } = values;
  const profile = globalThis.I42_CLEAN.cleanProfile({ items: values["board-profile"], skin: { look, shade, theme, radius, density, tune: tunes?.[look || "base"], accent: accent === "auto" ? hex(coalition) : accent } });
  const body = JSON.stringify(profile);
  if (body === account.published) return;
  await ask("PUT", "/api/profile", { token: account.token, body: profile });
  await keep({ published: body, public: true });
}
// La couleur de coalition est lue sur la page, écrite « rgb(32, 163, 158) ».
function hex(color) {
  const parts = String(color).match(/^rgb\((\d+), (\d+), (\d+)\)$/)?.slice(1).map(Number);
  return parts ? `#${parts.map((part) => Math.min(255, part).toString(16).padStart(2, "0")).join("")}` : color;
}
async function share(on) {
  const account = await accountOf();
  if (!account?.token || (on && !await allowed())) throw new Error("Signed out");
  if (on) await publish({ ...account, published: "" });
  else { await ask("DELETE", "/api/profile", { token: account.token }); await keep({ public: false, published: "" }); }
}

// La liste des profils partagés est demandée en entier : le serveur ne sait pas quel profil est regardé, sauf s'il est partagé.
// Elle est redemandée à chaque profil ouvert : un style changé se voit dès le rechargement de la page.
// Réponse : null si la personne ne veut pas voir le style des autres, sinon { profile }, où profile vaut null pour quelqu'un qui ne partage rien.
async function profileOf(login) {
  const { seeOthers, on } = await sync.get({ seeOthers: true, on: true });
  if (!seeOthers || !on || !await allowed(["browsingActivity"])) return null; // le profil demandé dit quelle page est ouverte
  const { publicProfiles: kept } = await local.get({ publicProfiles: { list: {}, bodies: {} } });
  // Serveur absent : on garde ce qu'on connaît déjà.
  const list = await ask("GET", "/api/profiles").catch(() => kept.list);
  const bodies = Object.fromEntries(Object.entries(kept.bodies).filter(([name]) => Object.hasOwn(list, name)));
  const rev = Object.hasOwn(list, login) ? list[login] : 0;
  if (rev && bodies[login]?.rev !== rev) {
    const body = await ask("GET", `/api/profiles/${encodeURIComponent(login)}`).catch(() => null);
    if (body) {
      delete bodies[login];
      for (const name of Object.keys(bodies).slice(0, -39)) delete bodies[name];
      bodies[login] = { ...globalThis.I42_CLEAN.cleanProfile(body), rev };
    }
  }
  const next = { list, bodies };
  if (text(next) !== text(kept)) await local.set({ publicProfiles: next });
  return { profile: bodies[login] ?? null };
}

// ---------- Connexion ----------
const code64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
async function signIn() {
  const verifier = code64(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = code64(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  await local.set({ signing: { verifier, at: Date.now() } });
  await chrome.tabs.create({ url: `${SERVER}/auth/start?c=${challenge}` });
}
// Firefox demande l'accord avant tout envoi de données. Sa fenêtre peut fermer le popup : la connexion continue donc d'ici.
async function consented() {
  const { wantSignin } = await local.get({ wantSignin: 0 });
  await local.remove("wantSignin");
  if (Date.now() - wantSignin < 5 * 6e4) await signIn();
}
if (FIREFOX) {
  chrome.permissions.onAdded.addListener(({ data_collection: data }) => { if (data?.length) inLine(consented); });
  // Accord retiré : ce navigateur oublie le compte.
  chrome.permissions.onRemoved.addListener(({ data_collection: data }) => { if (data?.length) inLine(async () => { if ((await accountOf())?.token) await forget(true); await local.remove("publicProfiles"); }); });
}

// Appelé par connect.js, sur la page affichée après la connexion avec 42.
async function finish(code) {
  const { signing } = await local.get({ signing: null });
  if (!signing || Date.now() - signing.at > 15 * 6e4) throw new Error("expired");
  await local.remove("signing");
  const { token, login, saved } = await ask("POST", "/api/claim", { body: { code, verifier: signing.verifier } });
  const values = await current();
  // Rien de personnalisé ici, ou rien encore sur le compte : pas de question à poser.
  const touched = Boolean(values["board-home"] || values["board-profile"] || values.look || values.friends?.length || Object.keys(values.boardNotes ?? {}).length);
  await local.set({ account: { token, login, rev: 0, seen: {}, pending: saved && touched } });
  if (saved && !touched) await settle("account"); else if (!saved) await syncNow();
  return { login, choose: saved && touched };
}
// Premier passage dans ce navigateur : garder la version du compte, ou celle d'ici.
async function settle(choice) {
  const account = await accountOf();
  if (!account?.token) throw new Error("expired");
  if (choice === "account") {
    const answer = await ask("POST", "/api/sync", { token: account.token, body: { since: 0, changes: {} } });
    // Ce que le compte ne connaît pas reste comme ici, et partira à la prochaine synchronisation.
    await keep({ pending: false, rev: answer.rev, public: answer.public, seen: Object.fromEntries(Object.entries(answer.values).map(([key, value]) => [key, text(value)])) });
    await write(answer.values);
  } else {
    // Tout est envoyé, même ce qui est vide ici : le compte devient la copie de ce navigateur.
    const values = await current();
    await keep({ pending: false, seen: Object.fromEntries(KEYS.map((key) => [key, `not ${text(values[key])}`])) });
  }
  return syncNow();
}

// ---------- Mises à jour (Chrome Web Store / auto-MAJ ou GitHub Releases) ----------
const MANAGED_UPDATE = FIREFOX || Boolean(chrome.runtime.getManifest().update_url);
const UPDATE_ALARM = "i42-update";
const UPDATE_PERIOD = 360; // toutes les 6 heures
const UPDATE_FRESH = 30 * 6e4;
const VALID_REPO = /^[\w.-]+\/[\w.-]+$/;
const VALID_VER = /^\d+(\.\d+){0,3}$/;
const safeLink = (value) => {
  try {
    const url = new URL(String(value ?? ""));
    return url.protocol === "https:" && /(^|\.)(github\.com|githubusercontent\.com|42intra\.codeky\.fr)$/.test(url.hostname) ? url.href : "";
  } catch { return ""; }
};
const cleanVersion = (raw) => {
  const version = String(raw ?? "").trim().replace(/^v/i, "").split("-")[0];
  return VALID_VER.test(version) ? version : "";
};
function newer(latest, current) {
  const a = cleanVersion(latest);
  const b = cleanVersion(current);
  if (!a || !b) return false;
  const [pa, pb] = [a.split(".").map(Number), b.split(".").map(Number)];
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) > (pb[i] ?? 0);
  }
  return false;
}
async function paintBadge(update) {
  const current = chrome.runtime.getManifest().version;
  const available = Boolean(update?.version && newer(update.version, current) && update.dismissed !== update.version);
  const { lang } = await sync.get({ lang: "" });
  const words = globalThis.I42_LANGS.TEXTS[globalThis.I42_LANGS.pick(lang, chrome.i18n.getUILanguage())];
  await chrome.action.setBadgeText({ text: available ? words.badge : "" });
  if (available) {
    await chrome.action.setBadgeBackgroundColor({ color: "#007a80" });
    await chrome.action.setBadgeTextColor?.({ color: "#ffffff" });
    await chrome.action.setTitle({ title: `Intra Refresh — ${words.update(update.version)}` });
  } else {
    await chrome.action.setTitle({ title: "Intra Refresh" });
  }
}
function normalizeRelease(raw, fallbackUrl) {
  const version = cleanVersion(raw?.version || raw?.tag_name || raw?.tag);
  if (!version) return null;
  const tag = String(raw.tag || raw.tag_name || `v${version}`);
  const assets = Array.isArray(raw.assets) ? raw.assets : [];
  const zip = assets.find((a) => a?.name === "intra-refresh.zip") ?? assets.find((a) => /\.zip$/i.test(a?.name ?? ""));
  const crx = assets.find((a) => a?.name === "intra-refresh.crx") ?? assets.find((a) => /\.crx$/i.test(a?.name ?? ""));
  const url = safeLink(raw.url || raw.html_url) || safeLink(fallbackUrl);
  const download = safeLink(raw.download || zip?.browser_download_url || raw.zipball_url) || url;
  return {
    version,
    tag,
    url,
    download,
    crx: safeLink(raw.crx || crx?.browser_download_url),
    notes: typeof (raw.notes ?? raw.body) === "string" ? (raw.notes ?? raw.body).trim().slice(0, 1200) : "",
    at: String(raw.at || raw.published_at || ""),
  };
}
async function fetchLatestRelease(etag) {
  const hasRepo = VALID_REPO.test(REPO) && REPO !== "OWNER/REPO";
  const fallbackUrl = hasRepo ? `https://github.com/${REPO}/releases/latest` : "";
  // 1. Passe d'abord par le serveur 42beauty (mis en cache pour éviter la limite GitHub sur les IP de campus).
  if (SERVER) {
    try {
      const response = await fetch(`${SERVER}/api/update`, { credentials: "omit", signal: AbortSignal.timeout(8000) });
      if (response.ok) {
        const release = normalizeRelease(await response.json(), fallbackUrl);
        if (release) return { status: 200, release };
      }
    } catch {}
  }
  // 2. Repli direct sur l'API GitHub Releases (avec ETag pour économiser le quota).
  if (!hasRepo) return { status: "unconfigured" };
  const headers = { accept: "application/vnd.github+json" };
  if (etag) headers["if-none-match"] = etag;
  const response = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers, credentials: "omit", signal: AbortSignal.timeout(10000) });
  if (response.status === 304) return { status: 304 };
  if (response.status === 404) throw new Error("no-release");
  if (!response.ok) throw new Error("offline");
  const release = normalizeRelease(await response.json(), fallbackUrl);
  if (!release) throw new Error("no-release");
  return { status: 200, etag: response.headers.get("etag") ?? "", release };
}
let checkingUpdate = null;
async function checkUpdate(force = false) {
  // Si l'extension vient du Chrome Web Store (ou d'un .crx avec update_url), le navigateur gère les MAJ lui-même.
  if (MANAGED_UPDATE) {
    await chrome.action.setBadgeText({ text: "" });
    if (!force || !chrome.runtime.requestUpdateCheck) return { managed: true, status: "no_update" };
    const result = await chrome.runtime.requestUpdateCheck();
    return { managed: true, status: result?.status ?? "no_update", version: result?.version ?? "" };
  }
  if (checkingUpdate && !force) return checkingUpdate;
  const run = (async () => {
    const { update: prev } = await local.get({ update: null });
    if (!force && prev?.checkedAt && Date.now() - prev.checkedAt < UPDATE_FRESH) {
      await paintBadge(prev);
      return prev;
    }
    try {
      const result = await fetchLatestRelease(force ? "" : prev?.etag);
      if (result.status === "unconfigured") {
        await paintBadge(null);
        if (force) throw new Error("unconfigured");
        return prev;
      }
      const next = result.status === 304 && prev
        ? { ...prev, checkedAt: Date.now(), dismissed: force ? "" : prev.dismissed }
        : {
          ...result.release,
          etag: result.etag ?? prev?.etag ?? "",
          checkedAt: Date.now(),
          dismissed: force ? "" : prev?.dismissed === result.release.version ? prev.dismissed : "",
        };
      await local.set({ update: next });
      await paintBadge(next);
      return next;
    } catch (error) {
      await paintBadge(prev);
      if (force) throw error;
      return prev;
    }
  })();
  checkingUpdate = run.finally(() => { if (checkingUpdate === run) checkingUpdate = null; });
  return checkingUpdate;
}
async function dismissUpdate(version) {
  const { update } = await local.get({ update: null });
  if (!update) return null;
  const next = { ...update, dismissed: version || update.version };
  await local.set({ update: next });
  await paintBadge(next);
  return next;
}
function ensureUpdateAlarm() {
  if (MANAGED_UPDATE) return;
  chrome.alarms?.get(UPDATE_ALARM, (existing) => {
    if (!existing) chrome.alarms.create(UPDATE_ALARM, { delayInMinutes: 1, periodInMinutes: UPDATE_PERIOD });
  });
}
chrome.runtime.onInstalled.addListener(() => { ensureUpdateAlarm(); checkUpdate(false).catch(() => {}); });
chrome.runtime.onStartup.addListener(() => { ensureUpdateAlarm(); checkUpdate(false).catch(() => {}); });
chrome.alarms?.onAlarm.addListener((alarm) => { if (alarm.name === UPDATE_ALARM) checkUpdate(false).catch(() => {}); });

// ---------- Déclencheurs ----------
let timer = 0;
chrome.storage.onChanged.addListener((changes, area) => {
  const keys = Object.keys(changes);
  if (!keys.some((key) => (area === "sync" ? KEYS.includes(key) : key === "boardNotes" || BOARDS.includes(key)))) return;
  clearTimeout(timer);
  timer = setTimeout(() => inLine(syncNow), 1200);
});
const TASKS = {
  profile: ({ login }) => profileOf(String(login).toLowerCase()), // ne touche pas au compte : pas besoin d'attendre son tour
  hello: async () => { ensureUpdateAlarm(); checkUpdate(false).catch(() => {}); const account = await accountOf(); if (account?.token && Date.now() - (account.at ?? 0) > 20000) await inLine(syncNow); return true; },
  checkUpdate: ({ force } = {}) => checkUpdate(Boolean(force)),
  dismissUpdate: ({ version } = {}) => dismissUpdate(version),
  now: () => inLine(syncNow),
  signin: signIn,
  consented: () => inLine(consented),
  finish: ({ code }) => inLine(() => finish(code)),
  settle: ({ choice }) => inLine(() => settle(choice)),
  share: ({ on }) => inLine(() => share(on)),
  signout: () => inLine(async () => { const account = await accountOf(); if (account?.token) await ask("POST", "/api/logout", { token: account.token }).catch(() => {}); await forget(); }),
  erase: () => inLine(async () => { const account = await accountOf(); await ask("DELETE", "/api/account", { token: account.token }); await forget(); }),
};
const KNOWN_ERRORS = new Set(["expired", "unconfigured", "no-release"]);
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  const task = Object.hasOwn(TASKS, message?.i42 ?? "") && TASKS[message.i42];
  if (!task || sender.id !== chrome.runtime.id) return false;
  Promise.resolve(task(message)).then((value) => reply({ value: value ?? null }), (error) => reply({ error: error.status ? error.message : KNOWN_ERRORS.has(error.message) ? error.message : "offline" }));
  return true;
});
