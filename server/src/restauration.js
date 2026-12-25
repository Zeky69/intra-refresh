// Remettre une sauvegarde : tout seul au démarrage si la base est abîmée ou absente, ou à la main avec outils/restaurer.mjs.
// La base remplacée est mise de côté, jamais effacée. Une base saine n'est jamais remplacée toute seule.
import { existsSync, renameSync } from "node:fs";
import { basename, relative, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { DATA } from "./config.js";
import {
  ASIDE, BACKUPS, changing, copiesIn, flush, HOME, inspect, isDamaged, nameAt, privateFile, privateFolder, snapshot,
} from "./copies.js";
import { eraseAgain } from "./effacements.js";
import { startOver } from "./retour.js";
import { SCHEMA } from "./schema.js";

const FILES = ["", "-wal", "-shm"]; // la base, ses dernières écritures et leur index

// La base d'abord : si tout s'arrête au milieu, le prochain démarrage voit une base absente et reprend la restauration.
export function setAside() {
  if (!FILES.some((end) => existsSync(DATA + end))) return null;
  privateFolder(ASIDE);
  const path = resolve(ASIDE, nameAt(Date.now()));
  for (const end of FILES) if (existsSync(DATA + end)) renameSync(DATA + end, path + end);
  flush(ASIDE);
  return path;
}

// Prépare la base à côté, la vérifie, et ne prend la place de l'ancienne qu'à la fin. Rend { accounts, aside }.
export function restore(source) {
  const temp = `${DATA}.en-cours`;
  privateFile(temp);
  snapshot(source, temp);
  changing(temp, (db) => {
    db.exec(SCHEMA);
    eraseAgain(db, source);
    startOver(db);
  });
  const accounts = inspect(temp);
  flush(temp);
  const aside = setAside();
  renameSync(temp, DATA);
  flush(HOME);
  return { accounts, aside };
}

// « saine », « vide » (aucune table), « absente » ou « abîmée ». Toute autre erreur (disque, droits) remonte : on ne touche à rien.
export function stateOfBase() {
  if (!existsSync(DATA)) return { state: "absente" };
  const look = () => ({ state: inspect(DATA) === null ? "vide" : "saine" });
  try {
    try { return look(); } catch (error) {
      if (isDamaged(error)) throw error;
      // Un arrêt brutal peut laisser une écriture à terminer, ce que la lecture seule ne sait pas faire.
      const db = new DatabaseSync(DATA);
      try { db.prepare("SELECT count(*) FROM sqlite_schema").get(); } finally { db.close(); }
      return look();
    }
  } catch (error) {
    if (isDamaged(error)) return { state: "abîmée", reason: error.message };
    throw error;
  }
}
function lastValid() {
  for (const path of copiesIn(BACKUPS)) {
    try { if (inspect(path) !== null) return path; } catch (error) {
      console.error(`Sauvegarde ${basename(path)} inutilisable (${error.message}) : j'essaie la précédente.`);
    }
  }
  return null;
}

// Au démarrage, avant d'ouvrir la base.
export function recover() {
  const { state, reason } = stateOfBase();
  if (state === "saine") return;
  const source = lastValid();
  if (source) {
    const { accounts, aside } = restore(source);
    console.error(`BASE ${state.toUpperCase()}${reason ? ` (${reason})` : ""} : la sauvegarde ${basename(source)} est remise (comptes : ${accounts}).`);
    if (aside) console.error(`L'ancienne base est gardée ici : ${relative(HOME, aside)}`);
    return;
  }
  if (state === "vide") return;
  // Première installation : rien à faire. Sinon la base abîmée est gardée, et chaque navigateur renverra ses réglages à la reconnexion.
  const aside = setAside();
  if (aside) {
    console.error(`BASE ${state.toUpperCase()}${reason ? ` (${reason})` : ""} et aucune sauvegarde valide : le serveur repart d'une base vide.`);
    console.error(`L'ancienne base est gardée ici : ${relative(HOME, aside)}`);
  }
}
