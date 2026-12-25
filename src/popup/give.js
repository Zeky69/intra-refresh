// « Partager mon style » : un lien, avec la disposition des cartes (qui le reçoit choisit de la prendre ou non). Et le retour au style d'avant.
import { current } from "../background/store.js";
import { ask } from "./ask.js";
import { $ } from "./dom.js";
import "../shared/clean.js";
import "../shared/stylecode.js";
import { T } from "./language.js";
import { draw, load, onDraw, session, state } from "./settings.js";

const { PAGE, encode, styleOf } = globalThis.I42_STYLE;

// « state » suit ce qui est affiché ici ; les dispositions sont relues au moment de partager.
const mine = async () => styleOf({ ...(await current()), ...state }, session.coalition, true);
const say = (text) => { $("give-status").textContent = text; };

async function copyLink() {
  try {
    await navigator.clipboard.writeText(PAGE + await encode(await mine()));
    say(T.copied);
  } catch { say(T.copyFailed); }
}

async function goBack() {
  try { await ask({ i42: "styleBack" }); } catch (error) { return say(error.message === "full" ? T.full : T.failed); }
  load(() => {
    draw();
    say(T.backDone); // après : redessiner efface le message
  });
}

async function drawBack() {
  const { styleBefore } = await chrome.storage.local.get({ styleBefore: null });
  $("give-back").hidden = !styleBefore;
}

// Appelé une fois les réglages lus.
export function buildGive() {
  $("give-link").addEventListener("click", copyLink);
  $("give-back").addEventListener("click", goBack);
  chrome.storage.onChanged.addListener((changes) => { if (changes.styleBefore) drawBack(); });
  onDraw(() => say("")); // un réglage a changé : le lien copié n'est plus le bon
  drawBack();
}
