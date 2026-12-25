// Les pages gardées d'origine (réglage « plain ») : la page ouverte, sous « Personnaliser la page », et la liste complète dans les Réglages.
import { $, make } from "./dom.js";
import { T } from "./language.js";
import { onDraw, save, state } from "./settings.js";

const { PAGES } = globalThis.I42.errors;
const boxes = new Map(); // genre de page -> sa case dans la liste
let here = ""; // le genre de la page ouverte, si l'extension la redessine

const isPlain = (page) => Boolean(state.plain?.[page]);
function set(page, on) {
  const { [page]: _, ...others } = state.plain ?? {};
  save({ plain: on ? { ...others, [page]: true } : others });
}
function drawPlain() {
  for (const [page, box] of boxes) box.checked = isPlain(page);
  $("here").hidden = !here;
  $("here-plain").checked = isPlain(here);
  // « Personnaliser » ouvre cette page, ou l'accueil : gardée d'origine, elle ne se personnalise pas.
  $("customize").disabled = isPlain(here === "profile" ? "profile" : "home");
}

// Le genre de la page ouverte, demandé à cette page (src/core/errors.js). Hors de l'intra, personne ne répond.
export async function pageNow() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return chrome.tabs.sendMessage(tab.id, "page").catch(() => "other");
}

// Appelé une fois les réglages lus.
export function buildPlain() {
  for (const page of PAGES) {
    const box = make("input", { type: "checkbox" });
    const row = make("label", { className: "row" });
    row.append(make("i", { textContent: T.pages[page] }), box);
    box.addEventListener("change", () => set(page, box.checked));
    boxes.set(page, box);
    $("plain-list").append(row);
  }
  $("here-plain").addEventListener("change", ({ target }) => set(here, target.checked));
  onDraw(drawPlain);
  pageNow().then((page) => {
    if (!PAGES.includes(page)) return;
    here = page;
    $("here-name").textContent = T.pages[page];
    drawPlain();
  });
}
