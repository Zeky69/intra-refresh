// La version proposée par le Chrome Web Store, relue régulièrement. Google relit chaque version avant de la publier : le Store peut donc être en retard sur GitHub.
import { STORE_API } from "./config.js";
import { STORE_ID } from "./langues/liens.js";
import { configured, latestRelease } from "./releases.js";

const EVERY = 10 * 6e4;
let known = "";
export const storeVersion = () => known;

// a est-elle plus ancienne que b ? Sans numéro connu, on ne dit pas qu'il y a un retard.
export function older(a, b) {
  if (!a || !b) return false;
  const [x, y] = [a, b].map((version) => version.split(".").map(Number));
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) < (y[i] ?? 0);
  return false;
}

// L'adresse où Chrome lui-même cherche les mises à jour. prodversion : une version de Chrome assez récente pour l'extension.
async function ask() {
  const query = new URLSearchParams({ response: "updatecheck", acceptformat: "crx3", prodversion: "9999.0", x: `id=${STORE_ID}&uc` });
  const response = await fetch(`${STORE_API}?${query}`, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error(`store ${response.status}`);
  const version = (await response.text()).match(/<updatecheck\b[^>]*?\sversion="(\d+(?:\.\d+){0,3})"/)?.[1];
  if (!version) throw new Error("pas de version");
  known = version;
}
// Une panne garde la dernière version connue. La release GitHub est relue en même temps, pour comparer deux numéros à jour.
const refresh = () => Promise.all([
  ask().catch((error) => console.error(`Chrome Web Store : nouvel essai dans dix minutes (${error.message})`)),
  latestRelease().catch(() => {}),
]);
export function followStore() {
  if (!configured) return;
  refresh();
  setInterval(refresh, EVERY).unref();
}
