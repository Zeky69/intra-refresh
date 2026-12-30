// Synchronisation des réglages entre les navigateurs d'une même personne.
import { sql, together } from "./database.js";
import { Refusal } from "./http.js";
import { isInformed, isOpen } from "./marques.js";
import { saved } from "./miroir.js";
import { picturesOf } from "./pictures.js";
import { isFresh, placeOf, PUT, takeCopy } from "./retour.js";

// Les réglages acceptés : la même liste que KEYS dans src/background. Un nouveau réglage s'ajoute des deux côtés.
const KEYS = new Set([
  "on", "theme", "accent", "radius", "density", "track", "calendar", "skills", "look", "shade", "tunes", "holy", "fx", "profileStyle", "plain",
  "friendsCard", "seeOthers", "friends", "board-home", "board-profile", "boardNotes", "deco",
]);
const isList = (value) => value && typeof value === "object" && !Array.isArray(value);
function check(values) {
  for (const [key, value] of Object.entries(values)) {
    if (!KEYS.has(key)) throw new Refusal(400, "Unknown setting.");
    if (Buffer.byteLength(JSON.stringify(value)) > 1e5) throw new Refusal(413, "Too large.");
  }
}

// Reçoit les changements d'un navigateur et rend ceux des autres depuis sa dernière visite.
// copy : tout ce que ce navigateur a, envoyé seulement si la réponse précédente portait « again » (voir retour.js).
export async function sync(user, { since: seen, changes, copy = {} }) {
  if (!Number.isInteger(seen) || seen < 0 || !isList(changes) || !isList(copy)) throw new Refusal(400, "Invalid changes.");
  check(changes);
  check(copy);
  const answer = together(() => {
    const { rev: before, since, floor, before: old, again } = placeOf(sql, user.id, seen);
    // Un navigateur d'avant la restauration ne reçoit pas les copies de plus anciens que lui.
    const others = sql(`SELECT s.key, s.value, s.rev, r.known FROM saved s
      LEFT JOIN returned r ON r.user = s.user AND r.key = s.key WHERE s.user = ? AND s.key NOT IN ('mark', 'open')`).all(user.id)
      .filter((item) => (old ? item.known ?? item.rev : item.rev) > since && !Object.hasOwn(changes, item.key));
    const next = before + 1;
    let moved = false;
    for (const [key, value] of Object.entries(changes)) {
      const text = JSON.stringify(value);
      const now = sql("SELECT value, rev FROM saved WHERE user = ? AND key = ?").get(user.id, key);
      // La même valeur ne compte pas comme un changement, sauf si celle du serveur date d'avant la restauration ou vient d'une copie.
      const copied = isFresh(sql, user.id, key).changes > 0;
      if (now?.value === text && now.rev >= floor && !copied) continue;
      sql(PUT).run(user.id, key, text, next);
      moved = true;
    }
    if (again && takeCopy(sql, user.id, since, copy, next)) moved = true;
    if (moved) sql("UPDATE users SET rev = ? WHERE id = ?").run(next, user.id);
    return {
      login: user.login,
      rev: moved ? next : before,
      values: Object.fromEntries(others.map(({ key, value }) => [key, JSON.parse(value)])),
      pictures: picturesOf(user), // l'extension envoie celles qui manquent, et prend celles qu'elle n'a pas
      public: Boolean(sql("SELECT 1 FROM profiles WHERE user = ?").get(user.id)),
      mark: isInformed(user), // sinon l'extension informe la personne
      open: isOpen(user),
      ...(again && !Object.keys(copy).length ? { again: true } : {}),
    };
  });
  await saved();
  return answer;
}
