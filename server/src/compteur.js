// Les deux nombres affichés sur le site : les personnes connectées avec 42 (un compte chacune), et les téléchargements comptés par GitHub.
import { GITHUB_API, GITHUB_REPO, GITHUB_TOKEN } from "./config.js";
import { sql } from "./database.js";
import { isUp, saved } from "./miroir.js";
import { configured } from "./releases.js";

const HOUR = 36e5;
// Un login commençant par « # » est un compte dont le login a été repris par quelqu'un d'autre (auth.js).
export const people = () => sql("SELECT count(*) AS n FROM users WHERE login NOT LIKE '#%'").get().n;
// Le dernier total connu est gardé : il s'affiche même si GitHub ne répond pas.
export const downloads = () => sql("SELECT n FROM counts WHERE name = 'downloads'").get()?.n ?? 0;

// Tous les paquets de toutes les versions. updates.xml n'est pas un téléchargement : les navigateurs le lisent pour chercher une mise à jour.
async function total() {
  let sum = 0;
  for (let page = 1; ; page += 1) {
    const response = await fetch(`${GITHUB_API}/repos/${GITHUB_REPO}/releases?per_page=100&page=${page}`, {
      signal: AbortSignal.timeout(10000),
      headers: { accept: "application/vnd.github+json", "user-agent": "42beauty", ...(GITHUB_TOKEN ? { authorization: `Bearer ${GITHUB_TOKEN}` } : {}) },
    });
    if (!response.ok) throw new Error(`github ${response.status}`);
    const releases = await response.json();
    for (const { assets = [] } of releases) for (const { name, download_count: n } of assets) if (/\.(?:zip|crx)$/i.test(name)) sum += n;
    if (releases.length < 100) return sum;
  }
}
async function refresh() {
  try {
    const n = await total();
    if (!isUp() || n === downloads()) return;
    sql("INSERT INTO counts (name, n) VALUES ('downloads', ?) ON CONFLICT (name) DO UPDATE SET n = excluded.n").run(n);
    await saved();
  } catch (error) { console.error(`Téléchargements : nouvel essai dans une heure (${error.message})`); }
}
export function countDownloads() {
  if (!configured) return;
  refresh();
  setInterval(refresh, HOUR).unref();
}
