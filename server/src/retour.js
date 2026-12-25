// Après une restauration, la base a oublié les derniers changements, mais les navigateurs les ont encore.
//
// Chaque navigateur retient le numéro (« rev ») de sa dernière visite. La base revenue en est à 7, un navigateur en est à 10 :
// sans précaution, le serveur lui rendrait ses vieilles valeurs, ou lui cacherait les prochains changements 8, 9 et 10.
// - floor : à la restauration, les numéros repartent d'une valeur jamais utilisée (la date). Un « since » plus petit date donc d'avant.
// - base : le numéro que la base avait en revenant. Un navigateur qui a vu plus que base en sait plus que le serveur :
//   il ne reçoit aucune vieille valeur, et la réponse porte « again » pour lui demander une copie de tout ce qu'il a.
// - returned.known : une valeur venue d'une telle copie ne vaut que pour le numéro du navigateur qui l'a envoyée.
//   Un navigateur plus récent la corrige ; un changement fait depuis la restauration l'emporte toujours.
// - best : le navigateur le plus à jour déjà passé. Un moins récent n'est plus écouté.
export const PUT = `INSERT INTO saved (user, key, value, rev) VALUES (?, ?, ?, ?)
  ON CONFLICT (user, key) DO UPDATE SET value = excluded.value, rev = excluded.rev`;
const NEVER = { base: 0, floor: 0, best: 0 };

// Dans la base qu'on remet, avant qu'elle serve.
export function startOver(db) {
  const { top } = db.prepare("SELECT coalesce(max(rev), 0) AS top FROM users").get();
  const floor = Math.max(Date.now(), top + 1);
  db.exec("DELETE FROM returned; DELETE FROM restored");
  db.prepare("INSERT INTO restored (user, base, floor, best) SELECT id, rev, ?, rev FROM users").run(floor);
  db.prepare("UPDATE users SET rev = ?").run(floor);
}
// Une base remise à la main (copiée sans l'outil) : on s'en rend compte quand un navigateur est en avance sur elle.
function startOverFor(sql, user, rev) {
  const floor = Math.max(Date.now(), rev + 1);
  sql("DELETE FROM returned WHERE user = ?").run(user);
  sql("INSERT OR REPLACE INTO restored (user, base, floor, best) VALUES (?, ?, ?, ?)").run(user, rev, floor, rev);
  sql("UPDATE users SET rev = ? WHERE id = ?").run(floor, user);
  return floor;
}

// Où en est ce navigateur : { rev, since, floor, before (il date d'avant la restauration), again (il en sait plus que la base) }.
export function placeOf(sql, user, since) {
  let { rev } = sql("SELECT rev FROM users WHERE id = ?").get(user);
  if (since > rev) {
    rev = startOverFor(sql, user, rev);
    since = Math.min(since, rev - 1);
  }
  const { base, floor, best } = sql("SELECT base, floor, best FROM restored WHERE user = ?").get(user) ?? NEVER;
  const before = since < floor;
  const again = before && since > base && since >= best;
  if (again) sql("UPDATE restored SET best = ? WHERE user = ?").run(since, user);
  return { rev, since, floor, before, again };
}

// Range la copie complète d'un navigateur en avance, sans toucher à ce qui a changé depuis la restauration. Rend true si quelque chose a bougé.
export function takeCopy(sql, user, since, copy, rev) {
  let moved = false;
  for (const [key, value] of Object.entries(copy)) {
    const now = sql(`SELECT s.rev, r.known FROM saved s LEFT JOIN returned r ON r.user = s.user AND r.key = s.key
      WHERE s.user = ? AND s.key = ?`).get(user, key);
    if (now && (now.known ?? now.rev) >= since) continue;
    sql(PUT).run(user, key, JSON.stringify(value), rev);
    sql("INSERT OR REPLACE INTO returned (user, key, known) VALUES (?, ?, ?)").run(user, key, since);
    moved = true;
  }
  return moved;
}
// Un changement fait depuis la restauration n'est plus une copie : il l'emporte sur toutes les copies à venir.
export const isFresh = (sql, user, key) => sql("DELETE FROM returned WHERE user = ? AND key = ?").run(user, key);
