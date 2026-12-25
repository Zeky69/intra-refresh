// Interrupteurs, thème, et les boutons « Personnaliser la page » et « Réinitialiser ».
import { FIREFOX } from "../background/consent.js";
import { $, radios } from "./dom.js";
import { DEFAULTS, draw, onDraw, save, session, state } from "./settings.js";

const CHECKS = ["on", "palette", "seeOthers"];

function drawSections() {
  for (const id of CHECKS) $(id).checked = state[id];
  $("seeOthers").checked = state.seeOthers && session.seeing;
  for (const radio of radios("theme")) radio.checked = radio.value === state.theme;
}

// Firefox demande l'accord avant tout envoi (voir background/consent.js).
async function readConsent() {
  if (!FIREFOX) return;
  session.seeing = ((await chrome.permissions.getAll()).data_collection ?? []).includes("browsingActivity");
  draw();
}

// Sur l'accueil ou un profil : ouvre l'édition dans l'onglet. Ailleurs : ouvre l'accueil en mode édition.
async function customize() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const opened = await chrome.tabs.sendMessage(tab.id, "customize").catch(() => false);
  // Chez quelqu'un d'autre, la réponse est l'adresse de ton profil.
  const path = typeof opened === "string" && opened ? opened : "/";
  if (opened !== true) await chrome.tabs.create({ url: `https://profile.intra.42.fr${path}#customize` });
  window.close();
}

// Appelé une fois les réglages lus.
export function buildSections() {
  for (const id of CHECKS) $(id).addEventListener("change", async (e) => {
    const { checked } = e.target;
    if (id === "seeOthers" && checked && !session.seeing) {
      session.seeing = await chrome.permissions.request({ data_collection: ["browsingActivity"] }).catch(() => false);
      if (!session.seeing) return draw();
    }
    save({ [id]: checked });
  });
  $("palette-name").append(/Mac/.test(navigator.platform) ? " (⌘K)" : " (Ctrl+K)");
  for (const radio of radios("theme")) radio.addEventListener("change", () => save({ theme: radio.value }));
  $("reset").addEventListener("click", () => {
    save({ ...DEFAULTS });
    $("back-to-start").open = false;
  });
  $("customize").addEventListener("click", customize);
  onDraw(drawSections);
  readConsent();
}
