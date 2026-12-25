// Tes images (bannière, photo de profil) : les envoyer sur ton compte, les reprendre dans un autre navigateur, et recevoir celles des autres.
// Les réglages synchronisés n'en portent que l'empreinte ; le contenu voyage à part, une fois par image.
import "../shared/clean.js";
import { ask } from "./api.js";
import { allowed } from "./consent.js";

const { sync, local } = chrome.storage;
const { PICTURES, cleanDeco, isPicture, pictureId } = globalThis.I42_CLEAN;
const GUESTS = 6; // images des autres gardées ici

// Rend l'image reçue, ou null si ce n'est pas celle attendue.
async function receive(path, id, options) {
  const { data } = await ask("GET", path, options);
  return isPicture(data) && await pictureId(data) === id ? data : null;
}

// there : les empreintes que le serveur a déjà, { banner, photo }. Absent : un serveur qui ne connaît pas encore les images.
export async function syncPictures(token, there) {
  if (!there) return;
  const { deco, pictureFiles: files } = await local.get({ deco: {}, pictureFiles: {} });
  const worn = cleanDeco(deco).pictures ?? {};
  const got = {};
  for (const kind of PICTURES) {
    const id = worn[kind];
    const path = `/api/pictures/${kind}`;
    if (!id) { if (there[kind]) await ask("DELETE", path, { token }); continue; }
    if (files[id]) { if (there[kind] !== id) await ask("PUT", path, { token, body: { data: files[id] } }); continue; }
    const data = there[kind] === id && await receive(path, id, { token });
    if (data) got[id] = data;
  }
  if (!Object.keys(got).length) return;
  const { pictureFiles: now } = await local.get({ pictureFiles: {} });
  await local.set({ pictureFiles: { ...now, ...got } });
}

// L'image d'un profil partagé. Gardée ici : elle n'est demandée qu'une fois.
export async function pictureOf(login, id) {
  const { seeOthers, on } = await sync.get({ seeOthers: true, on: true });
  if (!seeOthers || !on || !await allowed(["browsingActivity"])) return null;
  const { guestPictures: kept } = await local.get({ guestPictures: {} });
  if (Object.hasOwn(kept, id)) return kept[id];
  const data = await receive(`/api/profiles/${encodeURIComponent(login)}/pictures/${encodeURIComponent(id)}`, id);
  if (!data) return null;
  const rest = Object.entries(kept).slice(1 - GUESTS);
  await local.set({ guestPictures: Object.fromEntries([...rest, [id, data]]) }).catch(() => {}); // plus de place : elle sera redemandée
  return data;
}
