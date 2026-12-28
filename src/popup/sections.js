// Interrupteurs, thème, et le bouton « Réinitialiser ».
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
  onDraw(drawSections);
  readConsent();
}
