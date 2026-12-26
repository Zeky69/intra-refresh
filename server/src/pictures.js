// Les images choisies par les personnes : une bannière et une photo de profil au plus par compte.
// Elles ne sortent que pour leur propriétaire, ou si le profil partagé porte leur empreinte. Toujours dans du JSON : jamais une page ni un fichier à ouvrir.
// Avec Supabase, leur contenu est dans son stockage de fichiers, et la base n'a que leur empreinte (data est vide).
import { sql } from "./database.js";
import { Refusal } from "./http.js";
import { saved, writable } from "./miroir.js";
import { isPicture, PICTURES, pictureId } from "./partage.js";
import { dropFiles, getFile, putFile, REMOTE } from "./supabase.js";

export { PICTURES };

const pathOf = (user, kind, id) => `${user}/${kind}-${id}`;
const rowOf = (user, kind) => sql("SELECT id, data FROM pictures WHERE user = ? AND kind = ?").get(user, kind);

// Les dernières images lues restent en mémoire : un profil très visité ne redemande pas la sienne à chaque fois.
const MOST = 16e6;
const recent = new Map();
let weight = 0;
function forget(path) { weight -= recent.get(path)?.length ?? 0; recent.delete(path); }
function remember(path, data) {
  forget(path);
  recent.set(path, data);
  weight += data.length;
  while (weight > MOST) forget(recent.keys().next().value);
}

// Effacer un fichier n'attend personne : s'il résiste, le ménage de l'heure (miroir.js) le reprend.
function drop(paths) {
  paths.forEach(forget);
  if (REMOTE && paths.length) dropFiles(paths).catch((error) => console.error(`Image à effacer plus tard : ${error.message}`));
}
async function contentOf(user, kind, { id, data }) {
  if (data || !REMOTE) return { data };
  const path = pathOf(user, kind, id);
  if (recent.has(path)) { remember(path, recent.get(path)); return { data: recent.get(path) }; }
  const file = await getFile(path).catch((error) => { console.error(`Image illisible : ${error.message}`); throw new Refusal(503, "Storage is unavailable. Try again in a moment."); });
  if (!file) {
    // Fichier perdu : la ligne s'en va aussi, et l'extension de la personne renverra son image.
    sql("DELETE FROM pictures WHERE user = ? AND kind = ? AND id = ?").run(user, kind, id);
    await saved();
    throw new Refusal(404, "Not found.");
  }
  const text = `data:${file.type};base64,${file.bytes.toString("base64")}`;
  remember(path, text);
  return { data: text };
}

// Les empreintes des images gardées : { banner, photo }.
export const picturesOf = (user) => Object.fromEntries(
  sql("SELECT kind, id FROM pictures WHERE user = ?").all(user.id).map(({ kind, id }) => [kind, id]),
);

export async function keepPicture(user, kind, { data }) {
  if (!isPicture(data)) throw new Refusal(400, "Invalid picture.");
  const id = await pictureId(data);
  const before = rowOf(user.id, kind);
  if (before?.id === id) return { id };
  if (REMOTE) {
    const [, type, body] = data.match(/^data:([^;]+);base64,(.*)$/);
    const bytes = Buffer.from(body, "base64");
    if (bytes.toString("base64") !== body) throw new Refusal(400, "Invalid picture."); // relue, elle n'aurait plus la même empreinte
    writable();
    await putFile(pathOf(user.id, kind, id), type, bytes).catch((error) => { console.error(`Image refusée : ${error.message}`); throw new Refusal(503, "Storage is unavailable. Try again in a moment."); });
    writable();
  }
  // Le compte a pu être effacé pendant l'envoi : le ménage reprendra le fichier.
  if (!sql("SELECT 1 FROM users WHERE id = ?").get(user.id)) throw new Refusal(401, "Signed out.");
  const old = rowOf(user.id, kind);
  sql(`INSERT INTO pictures (user, kind, id, data) VALUES (?, ?, ?, ?)
    ON CONFLICT (user, kind) DO UPDATE SET id = excluded.id, data = excluded.data`).run(user.id, kind, id, REMOTE ? "" : data);
  await saved();
  if (old && old.id !== id) drop([pathOf(user.id, kind, old.id)]);
  return { id };
}
export async function dropPicture(user, kind) {
  const old = rowOf(user.id, kind);
  sql("DELETE FROM pictures WHERE user = ? AND kind = ?").run(user.id, kind);
  await saved();
  if (old) drop([pathOf(user.id, kind, old.id)]);
  return { ok: true };
}
// Pour la fin d'un compte. À appeler avant de l'effacer ; rend de quoi effacer ses fichiers ensuite.
export function filesOf(user) {
  const paths = Object.entries(picturesOf(user)).map(([kind, id]) => pathOf(user.id, kind, id));
  return () => drop(paths);
}
export function myPicture(user, kind) {
  const found = rowOf(user.id, kind);
  if (!found) throw new Refusal(404, "Not found.");
  return contentOf(user.id, kind, found);
}

export function publicPicture(login, id) {
  const found = sql(`SELECT p.body, i.user, i.kind, i.id, i.data FROM users u JOIN profiles p ON p.user = u.id JOIN pictures i ON i.user = u.id
    WHERE u.login = ? AND i.id = ?`).all(login.toLowerCase(), id).find(({ body, kind }) => JSON.parse(body).more?.pictures?.[kind] === id);
  return found && contentOf(found.user, found.kind, found);
}
