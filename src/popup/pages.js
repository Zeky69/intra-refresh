// « Personnaliser » : ton accueil et ton profil, deux pages différentes. Chacune montre le plan de ses cartes et qui la voit.
import { current } from "../background/store.js";
import "../shared/boards.js";
import "../shared/styleview.js";
import { $ } from "./dom.js";
import { T } from "./language.js";
import { isPlain } from "./plain.js";
import { onDraw } from "./settings.js";

const BOARDS = globalThis.I42_BOARDS;
const buttons = [...document.querySelectorAll("#customize [data-page]")];
let shared = false; // ton profil est-il montré aux autres ?

function drawPages() {
  $("tour-home").disabled = isPlain("home");
  for (const button of buttons) {
    const { page } = button.dataset;
    button.disabled = isPlain(page); // gardée d'origine, une page ne se personnalise pas
    button.lastChild.textContent = isPlain(page) ? T.kept : page === "home" ? T.onlyYou : shared ? T.othersSee : T.notShared;
  }
}
async function drawPlans() {
  const values = await current();
  for (const button of buttons) {
    const items = values[`board-${button.dataset.page}`];
    button.querySelector("svg")?.remove();
    button.prepend(globalThis.I42_PLAN(Array.isArray(items) && items.length ? items : BOARDS[button.dataset.page]));
    for (const [name, value] of [["aria-hidden", "true"], ["preserveAspectRatio", "xMinYMid"]]) button.firstChild.setAttribute(name, value);
  }
}

// La page est déjà ouverte : l'édition commence dans l'onglet, qui répond oui. Sinon il donne l'adresse, s'il connaît ton login.
// Sans réponse (hors de l'intra), l'accueil mène au profil : voir board/start.js.
async function customize(page, panel = "") {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const answer = await chrome.tabs.sendMessage(tab.id, { customize: page, panel }).catch(() => false);
  const path = answer?.path ?? `/#customize${page === "profile" ? "-profile" : ""}${panel && `-${panel}`}`;
  if (answer !== true) await chrome.tabs.create({ url: `https://profile.intra.42.fr${path}` });
  window.close();
}

// Appelé une fois les réglages lus.
export function buildPages() {
  for (const button of buttons) button.addEventListener("click", () => customize(button.dataset.page));
  $("apart-go").addEventListener("click", () => customize("profile", "looks"));
  // Le tuto (src/tour/). Sur le profil v3, l'accueil redirige en gardant « #tour » : tour/v3.js prend la suite.
  for (const [id, path] of [["tour-home", ""], ["tour-v3", "v3_early_access"]]) $(id).addEventListener("click", async () => {
    await chrome.tabs.create({ url: `https://profile.intra.42.fr/${path}#tour` });
    window.close();
  });
  const read = async () => {
    const { account } = await chrome.storage.local.get({ account: null });
    shared = Boolean(account?.token && account.public);
    drawPages();
  };
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.account) read();
    if (changes["board-home"] || changes["board-profile"]) drawPlans();
  });
  onDraw(drawPages);
  read();
  drawPlans();
}
