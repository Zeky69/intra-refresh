// Le serveur garde ce verrou tant qu'il tourne : on ne remplace pas une base ouverte. Le système le rend tout seul, même après un plantage.
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { HOME } from "./copies.js";

let held = null; // gardé ici, sinon il serait rendu dès la fin de la fonction

// Rend false si un autre processus le tient encore après ce délai (en millisecondes).
export function takeLock(wait) {
  held = new DatabaseSync(resolve(HOME, "serveur.verrou"));
  try { held.exec(`PRAGMA busy_timeout = ${wait}; BEGIN EXCLUSIVE`); return true; } catch (error) {
    held.close();
    held = null;
    if (error.errcode === 5) return false; // occupé
    throw error;
  }
}
