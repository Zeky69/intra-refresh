// La base de données. Au démarrage, une base abîmée ou absente est d'abord remplacée par la dernière sauvegarde valide.
import { chmodSync, mkdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { DATA } from "./config.js";
import { HOME } from "./copies.js";
import { recover } from "./restauration.js";
import { SCHEMA } from "./schema.js";
import { takeLock } from "./verrou.js";

mkdirSync(HOME, { recursive: true, mode: 0o700 });
if (!takeLock(10000)) {
  console.error("Un autre serveur, ou une restauration, utilise déjà cette base. Arrêt.");
  process.exit(1);
}
recover();

export const db = new DatabaseSync(DATA);
chmodSync(DATA, 0o600);
db.exec(`PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON; PRAGMA busy_timeout = 3000; ${SCHEMA}`);

const cache = new Map();
export const sql = (text) => { if (!cache.has(text)) cache.set(text, db.prepare(text)); return cache.get(text); };
export function together(work) {
  db.exec("BEGIN IMMEDIATE");
  try { const result = work(); db.exec("COMMIT"); return result; } catch (error) { db.exec("ROLLBACK"); throw error; }
}
