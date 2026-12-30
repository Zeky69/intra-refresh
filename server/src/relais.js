// Les images que les profils partagés prennent sur d'autres sites : bannière ou photo donnée par un lien, icônes des raccourcis.
// Le serveur va les chercher et les rend lui-même : le site qui les héberge ne sait donc pas qui regarde le profil.
// Il ne prend jamais une adresse dans la demande : seulement l'empreinte d'une adresse écrite dans le profil partagé de cette personne.
// Gardées un jour dans data/images-liees (rien d'autre n'y est rangé). Ce dossier peut être vidé sans risque.
import { createReadStream, mkdirSync, renameSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { fetchPicture } from "./ailleurs.js";
import { HOME } from "./copies.js";
import { sql } from "./database.js";
import { limit, Refusal } from "./http.js";
import { isPictureLink, pictureId } from "./partage.js";

const DAY = 864e5;
const MO = 1024 * 1024;
const PICTURE_MOST = 50 * MO;
const ICON_MOST = MO;
const ALL_MOST = 1024 * MO; // tout le dossier : au-delà, les plus anciennes s'en vont
const SLOTS = { picture: 3, icon: 6 }; // demandes à la fois ; les suivantes attendent leur tour
const LINE_MOST = 200;
const FAILED = 10 * 6e4; // un lien mort n'est pas redemandé avant
const PLACES = ["/favicon.ico", "/icon.svg", "/favicon.svg", "/icon.png", "/apple-touch-icon.png", "/favicon.png", "/apple-icon.png"];

const FIRST = [["GitHub", "https://github.com"]]; // les raccourcis de départ, jamais changés : cards/widgets/links.js (les autres sont des pages de 42)

const FOLDER = resolve(HOME, "images-liees");
rmSync(FOLDER, { recursive: true, force: true }); // ce qu'on savait de ces fichiers était en mémoire
mkdirSync(FOLDER, { recursive: true, mode: 0o700 });

const kept = new Map(); // empreinte -> { file, type, size, at }
const dead = new Map(); // empreinte -> date de l'échec
const coming = new Map(); // empreinte -> promesse
let turn = 0;
const busy = { picture: 0, icon: 0 };
const line = { picture: [], icon: [] };
async function inTurn(kind, work) {
  if (busy[kind] >= SLOTS[kind]) {
    if (line[kind].length >= LINE_MOST) throw new Refusal(503, "Busy. Try again in a moment.");
    await new Promise((next) => { line[kind].push(next); }); // celui qui finit donne sa place : le compte ne bouge pas
  } else busy[kind] += 1;
  try { return await work(); } finally { const next = line[kind].shift(); if (next) next(); else busy[kind] -= 1; }
}

function drop(id) {
  const found = kept.get(id);
  if (!found) return;
  kept.delete(id);
  rmSync(found.file, { force: true });
}
function tidy() {
  const now = Date.now();
  for (const [id, { at }] of kept) if (now - at > DAY) drop(id);
  for (const [id, at] of dead) if (now - at > FAILED) dead.delete(id);
  let weight = [...kept.values()].reduce((sum, { size }) => sum + size, 0);
  for (const [id, { size }] of kept) { if (weight <= ALL_MOST) break; weight -= size; drop(id); }
}
setInterval(tidy, 36e5 / 4).unref();

async function bring(id, addresses, options) {
  for (const address of addresses) {
    const temp = resolve(FOLDER, `en-cours-${turn += 1}`);
    try {
      const { type, size } = await fetchPicture(address, temp, options);
      const file = resolve(FOLDER, id);
      renameSync(temp, file);
      kept.set(id, { file, type, size, at: Date.now() });
      tidy();
      return;
    } catch {} // lien mort, trop lourd, ou pas une image : le suivant, ou rien
  }
  dead.set(id, Date.now());
  throw new Refusal(404, "Not found.");
}

// L'image ne s'ouvre pas comme une page : même un SVG piégé n'y ferait rien.
const HEADERS = { "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox", "cross-origin-resource-policy": "cross-origin", "cache-control": "private, max-age=86400" };
async function give(login, id, addresses, options) {
  if (kept.has(id) && Date.now() - kept.get(id).at > DAY) drop(id);
  if (!kept.has(id)) {
    if (Date.now() - (dead.get(id) ?? 0) < FAILED) throw new Refusal(404, "Not found.");
    if (!coming.has(id)) {
      limit(`linked by ${login}`, 60); // une personne qui changerait sans cesse ses liens
      coming.set(id, inTurn(options.icon ? "icon" : "picture", () => bring(id, addresses, options)).finally(() => coming.delete(id)));
    }
    await coming.get(id);
  }
  const { file, type, size } = kept.get(id) ?? {};
  if (!file) throw new Refusal(404, "Not found."); // plus partagée pendant l'attente
  return { status: 200, stream: createReadStream(file), headers: { "content-type": type, "content-length": size, ...HEADERS } };
}

// ---------- Ce que le profil partagé contient ----------
function bodyOf(login) {
  const found = sql("SELECT p.body FROM profiles p JOIN users u ON u.id = p.user WHERE u.login = ?").get(login);
  return found ? JSON.parse(found.body) : null;
}
const linksOf = (body) => Object.values(body?.more?.pictures ?? {}).filter(isPictureLink);
const sitesOf = (body) => [...new Set((body?.items ?? []).filter(({ id, o }) => id.startsWith("links-") && o?.icons !== false)
  .flatMap(({ o }) => o?.links ?? FIRST).map(([, url]) => new URL(url)).filter(({ protocol }) => protocol === "https:").map(({ origin }) => origin))];
async function matching(list, id) {
  for (const one of list) if (await pictureId(one) === id) return one;
  throw new Refusal(404, "Not found.");
}

export async function linkedPicture(login, id) {
  const link = await matching(linksOf(bodyOf(login)), id);
  return give(login, id, [link], { most: PICTURE_MOST });
}
export async function linkedIcon(login, id) {
  const origin = await matching(sitesOf(bodyOf(login)), id);
  return give(login, id, PLACES.map((place) => origin + place), { most: ICON_MOST, icon: true, wait: 8000 });
}
// Le profil n'est plus partagé : ses images liées ne restent pas ici. Une autre personne qui a le même lien : il sera redemandé.
export async function forgetLinked(user) {
  const found = sql("SELECT body FROM profiles WHERE user = ?").get(user);
  if (!found) return;
  const body = JSON.parse(found.body);
  for (const one of [...linksOf(body), ...sitesOf(body)]) drop(await pictureId(one));
}
