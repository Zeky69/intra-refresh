// Les copies de la base : où elles sont, comment elles s'appellent, comment les lire et les vérifier sans rien abîmer.
import { chmodSync, closeSync, fsyncSync, mkdirSync, openSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { DATA } from "./config.js";

export const HOME = dirname(DATA);
export const BACKUPS = resolve(HOME, "sauvegardes");
export const ASIDE = resolve(HOME, "mises-de-cote"); // les bases remplacées par une restauration

// ---------- Noms ----------
// La date du nom est en temps universel : elle se trie toute seule et ne recule pas au changement d'heure.
const NAME = /^42beauty-(\d{4}-\d\d-\d\d)_(\d\d)-(\d\d)-(\d\d)-(\d{3})\.db$/;
export const nameAt = (time) => `42beauty-${new Date(time).toISOString().replace("T", "_").replace(/[:.]/g, "-").slice(0, -1)}.db`;
export function timeOf(name) {
  const [, day, hour, minute, second, ms] = name.match(NAME) ?? [];
  return day ? Date.parse(`${day}T${hour}:${minute}:${second}.${ms}Z`) : NaN;
}
// Les copies d'un dossier, de la plus récente à la plus ancienne.
export function copiesIn(folder) {
  let names;
  try { names = readdirSync(folder); } catch (error) { if (error.code === "ENOENT") return []; throw error; }
  return names.filter((name) => Number.isFinite(timeOf(name))).sort().reverse().map((name) => resolve(folder, name));
}

// ---------- Fichiers privés ----------
export function privateFolder(folder) {
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  chmodSync(folder, 0o700);
}
// Un fichier vide que seul le compte du serveur peut lire : SQLite écrit dedans sans changer ses droits.
export function privateFile(path) {
  for (const end of ["", "-journal", "-wal", "-shm"]) rmSync(path + end, { force: true });
  writeFileSync(path, "", { mode: 0o600, flag: "wx" });
}
// Attend que le disque ait vraiment tout écrit : une coupure de courant ne laisse pas un fichier à moitié plein.
export function flush(path) {
  const file = openSync(path, "r");
  try { fsyncSync(file); } finally { closeSync(file); }
}

// ---------- Bases ----------
// Seules ces deux erreurs veulent dire « fichier abîmé ». Un disque plein, un fichier occupé ou des droits manquants n'en font pas partie.
const CORRUPT = 11, NOT_A_DATABASE = 26;
export class Damaged extends Error {}
export const isDamaged = (error) => error instanceof Damaged || [CORRUPT, NOT_A_DATABASE].includes(error?.errcode & 0xff);

export function reading(path, work) {
  const db = new DatabaseSync(path, { readOnly: true });
  try { db.exec("PRAGMA busy_timeout = 3000"); return work(db); } finally { db.close(); }
}
// Vérifie une base entière. Rend son nombre de comptes, ou null si elle n'a pas encore de tables.
export const inspect = (path) => reading(path, (db) => {
  const [report] = db.prepare("PRAGMA integrity_check").all().map((row) => row.integrity_check);
  if (report !== "ok") throw new Damaged(report);
  if (!db.prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'users'").get()) return null;
  return db.prepare("SELECT count(*) AS n FROM users").get().n;
});
// Copie cohérente, même pendant que le serveur écrit. VACUUM INTO existe dès Node 22.13 (« backup » n'arrive qu'en 22.16)
// et n'emporte pas les morceaux effacés qui traînent dans le fichier.
export function snapshot(source, target) {
  privateFile(target);
  reading(source, (db) => db.prepare("VACUUM INTO ?").run(target));
}
// Change une copie. secure_delete remplace par des zéros ce qui est supprimé.
export function changing(path, work) {
  const db = new DatabaseSync(path);
  try {
    db.exec("PRAGMA journal_mode = MEMORY; PRAGMA secure_delete = ON; PRAGMA foreign_keys = ON; BEGIN");
    work(db);
    db.exec("COMMIT");
  } finally { db.close(); }
}
