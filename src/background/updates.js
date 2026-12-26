// Mises à jour de l'extension (Chrome Web Store, auto-MAJ ou GitHub Releases) et badge sur son icône.
import "../shared/config.js";
import "../shared/langs/index.js";
import { SERVER } from "./api.js";
import { FIREFOX } from "./consent.js";
import { cleanVersion, newer } from "./version.js";

const { sync, local } = chrome.storage;
const REPO = globalThis.I42_REPO ?? "";
// Installée par une boutique ou un .crx avec update_url : le navigateur gère les MAJ lui-même.
export const MANAGED_UPDATE = FIREFOX || Boolean(chrome.runtime.getManifest().update_url);
export const UPDATE_ALARM = "i42-update";
const UPDATE_PERIOD = 360; // toutes les 6 heures
const UPDATE_FRESH = 30 * 6e4;
const VALID_REPO = /^[\w.-]+\/[\w.-]+$/;
const safeLink = (value) => {
  try {
    const url = new URL(String(value ?? ""));
    return url.protocol === "https:" && /(^|\.)(github\.com|githubusercontent\.com|42intra\.codeky\.fr)$/.test(url.hostname) ? url.href : "";
  } catch { return ""; }
};

async function paintBadge(update) {
  const current = chrome.runtime.getManifest().version;
  const available = Boolean(update?.version && newer(update.version, current) && update.dismissed !== update.version);
  const { lang } = await sync.get({ lang: "" });
  const { TEXTS, pick } = globalThis.I42_LANGS;
  const words = TEXTS[pick(lang, chrome.i18n.getUILanguage())];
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
    store: cleanVersion(raw.store), // la version du Chrome Web Store, donnée par le serveur (popup/move.js)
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
  const response = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
    headers, credentials: "omit", signal: AbortSignal.timeout(10000),
  });
  if (response.status === 304) return { status: 304 };
  if (response.status === 404) throw new Error("no-release");
  if (!response.ok) throw new Error("offline");
  const release = normalizeRelease(await response.json(), fallbackUrl);
  if (!release) throw new Error("no-release");
  return { status: 200, etag: response.headers.get("etag") ?? "", release };
}

let checkingUpdate = null;

export async function checkUpdate(force = false) {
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
          storeLater: force ? "" : prev?.storeLater ?? "",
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
  const kept = run.finally(() => { if (checkingUpdate === kept) checkingUpdate = null; });
  checkingUpdate = kept;
  return kept;
}

// « Plus tard » : le passage au Store n'est reproposé qu'à sa prochaine version.
export async function storeLater() {
  const { update } = await local.get({ update: null });
  if (update) await local.set({ update: { ...update, storeLater: update.store } });
}

export async function dismissUpdate(version) {
  const { update } = await local.get({ update: null });
  if (!update) return null;
  const next = { ...update, dismissed: version || update.version };
  await local.set({ update: next });
  await paintBadge(next);
  return next;
}

export function ensureUpdateAlarm() {
  if (MANAGED_UPDATE) return;
  chrome.alarms?.get(UPDATE_ALARM, (existing) => {
    if (!existing) chrome.alarms.create(UPDATE_ALARM, { delayInMinutes: 1, periodInMinutes: UPDATE_PERIOD });
  });
}
