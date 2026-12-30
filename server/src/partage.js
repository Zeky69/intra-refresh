// Ce que le serveur prend à l'extension : le SEUL endroit qui importe ../../src/shared.
// Ces fichiers sont des scripts classiques : ils posent leurs objets dans globalThis.
import "../../src/shared/clean.js";
import "../../src/shared/config.js";
import "../../src/shared/langs/index.js";

export const { cleanProfile, isPicture, isPictureLink, PICTURES, pictureId } = globalThis.I42_CLEAN;
export const REPO = globalThis.I42_REPO ?? "";
export const STORE_ID = globalThis.I42_STORE;
// NAMES : le nom de chaque langue. TEXTS : les textes de l'extension (le site y prend le nom des styles).
export const { NAMES, TEXTS } = globalThis.I42_LANGS;
