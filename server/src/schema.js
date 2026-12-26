// Les tables de la base. « users.rev » monte à chaque changement : un navigateur demande ce qui a changé depuis son dernier numéro.
export const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, login TEXT NOT NULL UNIQUE, rev INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS sessions (
    hash TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, seen INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS saved (
    user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, key TEXT NOT NULL, value TEXT NOT NULL, rev INTEGER NOT NULL,
    PRIMARY KEY (user, key));
  CREATE TABLE IF NOT EXISTS profiles (
    user INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, body TEXT NOT NULL, rev INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS pictures (
    user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL,
    PRIMARY KEY (user, kind));
  -- Les deux tables suivantes ne servent qu'après une restauration : voir retour.js.
  CREATE TABLE IF NOT EXISTS restored (
    user INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, base INTEGER NOT NULL, floor INTEGER NOT NULL, best INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS returned (
    user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, key TEXT NOT NULL, known INTEGER NOT NULL,
    PRIMARY KEY (user, key));
  -- Les nombres affichés sur le site : voir compteur.js.
  CREATE TABLE IF NOT EXISTS counts (name TEXT PRIMARY KEY, n INTEGER NOT NULL);`;
