// « Ouvrir un fichier », dans son onglet (popup.html?importer) : reconnaît un style ou une sauvegarde, montre ce qu'il va changer,
// et ne fait rien sans confirmation. L'enregistrement est fait par le fond, qui repasse tout par le filtre.
import "../shared/styleview.js";
import { ask } from "./ask.js";
import { $, make } from "./dom.js";
import { everything, saveEverything } from "./files.js";
import { T, lang } from "./language.js";
import { draw, load } from "./settings.js";

const { FILE_MAX, read } = globalThis.I42_FILES;
const LOOKS = globalThis.I42_LOOKS;

const say = (text) => { $("import-status").textContent = text; };
function button(text, main, onClick) {
  const node = make("button", { type: "button", textContent: text, className: main ? "main" : "" });
  node.addEventListener("click", async () => {
    node.disabled = true;
    try { await onClick(); } catch (error) { say(error.message === "full" ? T.full : T.failed); }
    node.disabled = false;
  });
  return node;
}
const line = (text) => make("p", { textContent: text });
const done = (text, ...buttons) => {
  $("import-found").replaceChildren(...buttons);
  say(text);
  load(draw); // cet onglet prend lui aussi le nouveau style
};

// ---------- Un style ----------
function showStyle(style) {
  const choice = make("input", { type: "checkbox" });
  const cards = make("label", { className: "row", hidden: !style.home && !style.profile });
  cards.append(T.useCards, choice);
  const use = button(T.use, true, async () => {
    await ask({ i42: "wearStyle", style, cards: choice.checked });
    done(T.worn, button(T.back, false, async () => {
      await ask({ i42: "styleBack" });
      done(T.backDone);
    }));
  });
  $("import-found").replaceChildren(globalThis.I42_STYLE_VIEW(style, T), cards, ...(cards.hidden ? [] : [line(T.useCardsText)]), use);
}

// ---------- Une sauvegarde ----------
const written = (notes) => Object.values(notes ?? {}).filter((note) => (typeof note === "string" ? note.trim() : note?.length)).length;
function summary(values) {
  const board = (key) => (values[key]?.length ? T.cards(values[key].length) : T.usual);
  const look = Object.hasOwn(LOOKS, values.look ?? "") ? values.look ?? "" : "";
  return [T.looks[look], board("board-home"), board("board-profile"), String(values.friends?.length ?? 0), String(written(values.boardNotes))];
}
async function showBackup({ at, values, refused }) {
  const here = await everything();
  const [now, then] = [summary(here), summary({ ...here, ...values })];
  const table = make("table");
  const cells = (tag, texts) => {
    const row = make("tr");
    row.append(...texts.map((text) => make(tag, { textContent: text })));
    return row;
  };
  table.createTHead().append(cells("th", ["", T.now, T.then]));
  table.createTBody().append(...T.parts.map((part, i) => cells("td", [part, now[i], then[i]])));
  const replace = button(T.replace, true, async () => {
    await ask({ i42: "restore", values });
    done(T.replaced);
  });
  const date = at ? new Date(at).toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric" }) : "";
  $("import-found").replaceChildren(
    make("h2", { textContent: date ? T.savedOn(date) : T.backup }), line(T.replaceText), table,
    ...(refused.length ? [line(T.partial)] : []), replace, button(T.saveFirst, false, saveEverything),
  );
}

async function open(file) {
  say("");
  $("import-found").replaceChildren();
  $("import-choose").textContent = T.chooseOther;
  $("import-choose").classList.remove("main");
  try {
    if (file.size > FILE_MAX) throw new Error("broken");
    const found = read(await file.text());
    if (found.kind === "style") showStyle(found.style); else await showBackup(found);
  } catch (error) { say(error.message === "newer" ? `${T.linkNewer}. ${T.newer}` : T.fileBroken); }
}

// Appelé une fois les réglages lus.
export function buildImport() {
  if (location.search !== "?importer") return;
  document.body.classList.add("importing");
  document.title = `${T.openFile} · 42 Intra Refresh`;
  $("import").hidden = false;
  $("import-choose").addEventListener("click", () => $("import-file").click());
  $("import-file").addEventListener("change", ({ target }) => {
    if (target.files[0]) open(target.files[0]);
    target.value = ""; // le même fichier peut être choisi deux fois de suite
  });
}
