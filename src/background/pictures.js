// Tes images (bannière, photo de profil) : les envoyer sur ton compte, les reprendre dans un autre navigateur, et recevoir celles des autres.
// Les réglages synchronisés n'en portent que l'empreinte ; le contenu voyage à part, une fois par image.
import "../shared/clean.js";
import { SERVER, ask } from "./api.js";
import { allowed } from "./consent.js";

const { sync, local, session } = chrome.storage;
const { PICTURES, cleanDeco, isPicture, isPictureLink, pictureId } = globalThis.I42_CLEAN;
const WAIT = 60000; // un GIF peut peser 3 Mo : le temps de passer sur une connexion lente
// Images des autres gardées ici. Les lourdes ne le sont que jusqu'à la fermeture du navigateur, dans une place à part :
// elles prendraient sinon celle de tes images (10 Mo en tout).
const LIGHT = 2.5e5;
const GUESTS = 6, HEAVY_GUESTS = 2;

// Rend l'image reçue, ou null si ce n'est pas celle attendue.
async function receive(path, id, options) {
  const { data } = await ask("GET", path, { ...options, wait: WAIT });
  return isPicture(data) && await pictureId(data) === id ? data : null;
}

// there : les empreintes que le serveur a déjà, { banner, photo }. Absent : un serveur qui ne connaît pas encore les images.
export async function syncPictures(token, there) {
  if (!there) return;
  const { deco, pictureFiles: files } = await local.get({ deco: {}, pictureFiles: {} });
  const worn = cleanDeco(deco).pictures ?? {};
  const got = {};
  for (const kind of PICTURES) {
    const id = worn[kind]; // une empreinte ; ou un lien : rien à envoyer, l'image est ailleurs
    const path = `/api/pictures/${kind}`;
    if (!id || isPictureLink(id)) { if (there[kind]) await ask("DELETE", path, { token }); continue; }
    if (files[id]) { if (there[kind] !== id) await ask("PUT", path, { token, body: { data: files[id] }, wait: WAIT }); continue; }
    const data = there[kind] === id && await receive(path, id, { token });
    if (data) got[id] = data;
  }
  if (!Object.keys(got).length) return;
  const { pictureFiles: now } = await local.get({ pictureFiles: {} });
  await local.set({ pictureFiles: { ...now, ...got } });
}

// L'image d'un profil partagé. Gardée ici : elle n'est demandée qu'une fois.
const seeing = async () => { const { seeOthers, on } = await sync.get({ seeOthers: true, on: true }); return seeOthers && on && await allowed(["browsingActivity"]); };
// Une image donnée par un lien, ou l'icône d'un raccourci : c'est le serveur qui va la chercher (server/src/relais.js). Le site qui l'héberge
// ne voit donc pas qui ouvre le profil. Rend son adresse sur le serveur, qui la reconnaît à son empreinte.
const relayed = async (login, kind, link) => `${SERVER}/api/profiles/${encodeURIComponent(login)}/${kind}/${await pictureId(link)}`;
export const iconOf = async (login, origin) => (await seeing() ? relayed(login, "icons", origin) : null);

export async function pictureOf(login, id) {
  if (!await seeing()) return null;
  if (isPictureLink(id)) return relayed(login, "linked", id);
  const { guestPictures: kept } = await local.get({ guestPictures: {} });
  if (Object.hasOwn(kept, id)) return kept[id];
  const { guestPictures: heavy } = await session.get({ guestPictures: {} });
  if (Object.hasOwn(heavy, id)) return heavy[id];
  const data = await receive(`/api/profiles/${encodeURIComponent(login)}/pictures/${encodeURIComponent(id)}`, id);
  if (!data) return null;
  const light = data.length <= LIGHT;
  const rest = light ? Object.entries(kept).filter(([, one]) => one.length <= LIGHT).slice(1 - GUESTS) : Object.entries(heavy).slice(1 - HEAVY_GUESTS);
  await (light ? local : session).set({ guestPictures: Object.fromEntries([...rest, [id, data]]) }).catch(() => {}); // plus de place : elle sera redemandée
  return data;
}
