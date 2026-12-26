// La dernière version publiée sur GitHub, mise en cache pour tout le campus, et les adresses de téléchargement.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { GITHUB_API, GITHUB_REPO, GITHUB_TOKEN, PUBLIC_DIR } from "./config.js";
import { Refusal } from "./http.js";

const LIFE = 5 * 6e4;
const FIREFOX_ZIP = "intra-refresh-firefox.zip";
export const configured = /^[\w.-]+\/[\w.-]+$/.test(GITHUB_REPO) && GITHUB_REPO !== "OWNER/REPO";
let cache = { at: 0, etag: "", data: null };
let asking = null;

export const knownVersion = () => cache.data?.version;

async function ask() {
  const headers = { accept: "application/vnd.github+json", "user-agent": "42beauty" };
  if (GITHUB_TOKEN) headers.authorization = `Bearer ${GITHUB_TOKEN}`;
  if (cache.etag) headers["if-none-match"] = cache.etag;
  const response = await fetch(`${GITHUB_API}/repos/${GITHUB_REPO}/releases/latest`, { headers, signal: AbortSignal.timeout(10000) });
  if (response.status === 304 && cache.data) { cache.at = Date.now(); return cache.data; }
  if (!response.ok) throw new Error(`github ${response.status}`);
  const data = read(await response.json());
  cache = { at: Date.now(), etag: response.headers.get("etag") ?? "", data };
  return data;
}
function read(raw) {
  const tag = String(raw.tag_name ?? "");
  const version = tag.replace(/^v/i, "").split("-")[0];
  if (!/^\d+(\.\d+){0,3}$/.test(version)) throw new Error("version");
  const assets = Array.isArray(raw.assets) ? raw.assets : [];
  const find = (name, end) => assets.find((a) => a.name === name) ?? assets.find((a) => end.test(a.name ?? ""));
  const zip = find("intra-refresh.zip", /\.zip$/i);
  const crx = find("intra-refresh.crx", /\.crx$/i);
  return {
    version, tag,
    url: raw.html_url || `https://github.com/${GITHUB_REPO}/releases/latest`,
    download: zip?.browser_download_url || raw.zipball_url || raw.html_url || "",
    crx: crx?.browser_download_url || "",
    firefox: assets.some((a) => a.name === FIREFOX_ZIP),
    notes: typeof raw.body === "string" ? raw.body.trim().slice(0, 1200) : "",
    at: raw.published_at || "",
  };
}
// GitHub ne répond pas : la dernière réponse connue suffit.
export async function latestRelease() {
  if (!configured) throw new Refusal(404, "Updates not configured.");
  if (cache.data && Date.now() - cache.at < LIFE) return cache.data;
  asking ??= ask().catch(() => {
    if (cache.data) return cache.data;
    throw new Refusal(502, "Release check failed.");
  }).finally(() => { asking = null; });
  return asking;
}

// ---------- Téléchargements ----------
export function downloadRedirect(asset) {
  if (!configured) throw new Refusal(404, "Not configured.");
  const location = `https://github.com/${GITHUB_REPO}/releases/latest/download/${asset}`;
  return { status: 302, body: "", headers: { location, "cache-control": "no-store" } };
}
// La version Firefox vient de la release GitHub dès qu'elle y est. Sinon, du fichier posé à côté du site.
export async function firefoxDownload() {
  const release = await latestRelease().catch(() => null);
  if (release?.firefox) return downloadRedirect(FIREFOX_ZIP);
  try {
    const headers = {
      "content-type": "application/zip", "content-disposition": `attachment; filename="${FIREFOX_ZIP}"`, "cache-control": "no-cache",
    };
    return { status: 200, body: readFileSync(resolve(PUBLIC_DIR, FIREFOX_ZIP)), headers };
  } catch { throw new Refusal(404, "Not found."); }
}
