// « Tout effacer » vaut aussi pour les sauvegardes et les bases mises de côté.
// Ce qui reste à effacer est noté dans effacements.json, avec les fichiers concernés, avant de toucher à la base :
// une coupure au milieu n'oublie personne, et une restauration ne fait revenir personne. Une fois tout effacé, la note disparaît aussi.
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { ASIDE, BACKUPS, changing, copiesIn, flush, HOME, inspect, reading, snapshot } from "./copies.js";

const LIST = resolve(HOME, "effacements.json");
const TABLES = { account: ["users", "id"], profile: ["profiles", "user"] };
const NO_SUCH_TABLE = 1;

function pending() {
  if (!existsSync(LIST)) return [];
  try { return JSON.parse(readFileSync(LIST, "utf8")); } catch (error) {
    console.error(`${LIST} est illisible : des effacements demandés n'ont peut-être pas atteint les sauvegardes. ${error.message}`);
    return [];
  }
}
function write(list) {
  if (!list.length) { rmSync(LIST, { force: true }); return; }
  const temp = `${LIST}.en-cours`;
  writeFileSync(temp, JSON.stringify(list), { mode: 0o600 });
  flush(temp);
  renameSync(temp, LIST);
}

const remove = (db, { what, user }) => {
  const [table, column] = TABLES[what];
  db.prepare(`DELETE FROM ${table} WHERE ${column} = ?`).run(user);
};
function holds(path, { what, user }) {
  const [table, column] = TABLES[what];
  try {
    return reading(path, (db) => Boolean(db.prepare(`SELECT 1 FROM ${table} WHERE ${column} = ?`).get(user)));
  } catch (error) { return error.errcode !== NO_SUCH_TABLE; } // illisible : on ne peut pas dire que la personne n'y est pas
}

// À appeler avant d'effacer dans la base. what : « account » (tout le compte) ou « profile » (le profil public).
export function noteErasure(what, user) {
  const files = [...copiesIn(BACKUPS), ...copiesIn(ASIDE)].filter((path) => holds(path, { what, user }));
  if (files.length) write([...pending(), { what, user, files: files.map((path) => relative(HOME, path)) }]);
}

// La copie est refaite sans la personne, vérifiée, puis prend la place de l'ancienne. Rend true quand il ne reste rien.
const told = new Set();
function eraseIn(file, entry) {
  const path = resolve(HOME, file);
  if (!existsSync(path)) return true;
  const temp = `${path}.en-cours`;
  try {
    if (!holds(path, entry)) return true;
    inspect(path); // une base abîmée n'est jamais réécrite : ce serait perdre ce qu'on peut encore y lire
    snapshot(path, temp);
    changing(temp, (db) => remove(db, entry));
    inspect(temp);
    flush(temp);
    renameSync(temp, path);
    for (const end of ["-wal", "-shm"]) rmSync(path + end, { force: true });
    return true;
  } catch (error) {
    rmSync(temp, { force: true });
    if (!told.has(file)) console.error(`Effacement impossible dans ${file} (${error.message}). Si ce fichier ne sert plus, supprime-le.`);
    told.add(file);
    return false;
  }
}
// À appeler après. Ce qui n'a pas pu être effacé reste noté, et sera retenté au prochain passage.
export function finishErasures() {
  const before = pending();
  if (!before.length) return;
  write(before
    .map((entry) => ({ ...entry, files: entry.files.filter((file) => !eraseIn(file, entry)) }))
    .filter((entry) => entry.files.length));
}

// Pendant une restauration : retire de la base qui revient les personnes effacées depuis cette copie.
export function eraseAgain(db, source) {
  const file = relative(HOME, source);
  for (const entry of pending()) if (entry.files.includes(file)) remove(db, entry);
}
