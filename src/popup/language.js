// Langue du popup : pose les textes dès le chargement.
// Ton choix est synchronisé par le navigateur. Une copie locale évite d'afficher d'abord une autre langue.
import "../shared/langs/index.js";
import { $ } from "./dom.js";

const { NAMES, TEXTS, pick } = globalThis.I42_LANGS;
let chosen = localStorage.getItem("lang") ?? "";
export const lang = pick(chosen, chrome.i18n.getUILanguage());
export const T = TEXTS[lang];

document.documentElement.lang = lang;
for (const node of document.querySelectorAll("[data-t]")) node.textContent = T[node.dataset.t];
for (const node of document.querySelectorAll("[data-t-label]")) node.ariaLabel = T[node.dataset.tLabel];
$("lang").append(new Option(T.auto, ""), ...Object.entries(NAMES).map(([code, name]) => new Option(name, code)));
$("lang").value = chosen;

function speak(next) {
  if (next === chosen) return;
  chosen = next;
  localStorage.setItem("lang", next);
  if (pick(next, chrome.i18n.getUILanguage()) === lang) $("lang").value = next; else location.reload();
}
$("lang").addEventListener("change", async ({ target }) => {
  await chrome.storage.sync.set({ lang: target.value });
  speak(target.value);
});
chrome.storage.sync.get({ lang: "" }, (saved) => speak(TEXTS[saved.lang] ? saved.lang : ""));
