// Réglages en cours : lecture et enregistrement.
import "../shared/defaults.js";
import "../shared/looks.js";
import "../shared/effects.js";
import { FIREFOX } from "../background/consent.js";

export const DEFAULTS = globalThis.I42_DEFAULTS;
const LOOKS = globalThis.I42_LOOKS;
export const state = { ...DEFAULTS };
// Ce qui n'est pas un réglage : la couleur de ta coalition, et (Firefox) l'accord donné pour voir le style des autres.
export const session = { coalition: "", seeing: !FIREFOX };

// Chaque partie de la fenêtre se redessine à partir de « state ».
const painters = [];
export const onDraw = (paint) => painters.push(paint);
export const draw = () => { for (const paint of painters) paint(); };

export function load(done) {
  chrome.storage.sync.get(DEFAULTS, (saved) => {
    chrome.storage.local.get({ coalition: "" }, (local) => {
      Object.assign(state, saved);
      session.coalition = local.coalition;
      done();
    });
  });
}

export function save(change) {
  Object.assign(state, change);
  draw();
  chrome.storage.sync.set(change);
}

// Le style choisi, ou « » pour celui d'origine.
export const lookNow = () => (LOOKS[state.look] ? state.look : "");
