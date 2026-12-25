// Les sauvegardes de la base : une par jour, vérifiée avant d'être gardée, et les plus anciennes retirées.
import { existsSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { basename, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { DATA } from "./config.js";
import { BACKUPS, copiesIn, flush, inspect, isDamaged, nameAt, privateFolder, snapshot, timeOf } from "./copies.js";
import { finishErasures } from "./effacements.js";
import { toKeep } from "./rotation.js";

const HOUR = 36e5;
const DAY = 24 * HOUR;
const UNFINISHED = /^en-cours-/;

// La date de la dernière sauvegarde, ou null. Une date dans le futur (horloge du Pi mal réglée) ne compte pas : elle bloquerait les suivantes.
export function lastBackup() {
  const times = copiesIn(BACKUPS).map((path) => timeOf(basename(path)));
  return times.find((time) => time <= Date.now() + HOUR) ?? null;
}

// Écrit une sauvegarde et rend { path, accounts }. Elle ne prend son vrai nom qu'une fois vérifiée.
export function makeBackup() {
  if (!existsSync(DATA)) throw new Error(`pas de base à sauvegarder (${DATA})`);
  privateFolder(BACKUPS);
  const temp = resolve(BACKUPS, `en-cours-${process.pid}.db`);
  // Personne n'écrit pendant la copie : un compte effacé à cet instant ne peut pas échapper à l'effacement des sauvegardes.
  const guard = new DatabaseSync(DATA);
  try {
    guard.exec("PRAGMA busy_timeout = 3000; BEGIN IMMEDIATE");
    snapshot(DATA, temp);
    const accounts = inspect(temp);
    const expected = guard.prepare("SELECT count(*) AS n FROM users").get().n;
    if (accounts !== expected) throw new Error(`${accounts} comptes copiés au lieu de ${expected}`);
    flush(temp);
    const path = resolve(BACKUPS, nameAt(Date.now()));
    renameSync(temp, path);
    flush(BACKUPS);
    rotate(path);
    return { path, accounts };
  } finally {
    guard.close();
    rmSync(temp, { force: true });
  }
}
function rotate(fresh) {
  const paths = copiesIn(BACKUPS);
  const keep = new Set(toKeep(paths.map((path) => timeOf(basename(path)))));
  for (const path of paths) if (path !== fresh && !keep.has(timeOf(basename(path)))) rmSync(path, { force: true });
}
// Ce qu'une sauvegarde interrompue a laissé. Une heure de marge : l'outil sauvegarder.mjs peut être en train d'écrire.
function sweep() {
  if (!existsSync(BACKUPS)) return;
  for (const name of readdirSync(BACKUPS)) {
    const path = resolve(BACKUPS, name);
    if (UNFINISHED.test(name) && statSync(path).mtimeMs < Date.now() - HOUR) rmSync(path, { force: true });
  }
}

// Une sauvegarde ratée est écrite au journal, et le serveur continue. Elle est retentée une heure après.
function backupIfDue() {
  try {
    finishErasures();
    sweep();
    if (Date.now() - (lastBackup() ?? 0) < DAY) return;
    const { path, accounts } = makeBackup();
    console.log(`Sauvegarde : ${basename(path)} (comptes : ${accounts})`);
  } catch (error) {
    console.error(`Sauvegarde ratée, nouvel essai dans une heure : ${error.message}`);
    if (isDamaged(error)) console.error("La base est abîmée. Relance le serveur : il remettra la dernière sauvegarde valide.");
  }
}
export function scheduleBackups() {
  backupIfDue();
  setInterval(backupIfDue, HOUR).unref();
}
