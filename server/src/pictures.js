// Les images choisies par les personnes : une bannière et une photo de profil au plus par compte.
// Elles ne sortent que pour leur propriétaire, ou si le profil partagé porte leur empreinte. Toujours dans du JSON : jamais une page ni un fichier à ouvrir.
import { sql } from "./database.js";
import { Refusal } from "./http.js";
import { isPicture, PICTURES, pictureId } from "./partage.js";

export { PICTURES };

// Les empreintes des images gardées : { banner, photo }.
export const picturesOf = (user) => Object.fromEntries(
  sql("SELECT kind, id FROM pictures WHERE user = ?").all(user.id).map(({ kind, id }) => [kind, id]),
);

export async function keepPicture(user, kind, { data }) {
  if (!isPicture(data)) throw new Refusal(400, "Invalid picture.");
  const id = await pictureId(data);
  sql(`INSERT INTO pictures (user, kind, id, data) VALUES (?, ?, ?, ?)
    ON CONFLICT (user, kind) DO UPDATE SET id = excluded.id, data = excluded.data WHERE id <> excluded.id`).run(user.id, kind, id, data);
  return { id };
}
export function dropPicture(user, kind) {
  sql("DELETE FROM pictures WHERE user = ? AND kind = ?").run(user.id, kind);
  return { ok: true };
}
export function myPicture(user, kind) {
  const found = sql("SELECT data FROM pictures WHERE user = ? AND kind = ?").get(user.id, kind);
  if (!found) throw new Refusal(404, "Not found.");
  return { data: found.data };
}

export function publicPicture(login, id) {
  const found = sql(`SELECT p.body, i.kind, i.data FROM users u JOIN profiles p ON p.user = u.id JOIN pictures i ON i.user = u.id
    WHERE u.login = ? AND i.id = ?`).all(login.toLowerCase(), id).find(({ body, kind }) => JSON.parse(body).more?.pictures?.[kind] === id);
  return found && { data: found.data };
}
