// Onglet Style : thème, couleur et style de l'intra. Les réglages fins sont dans « Customize ».
import { $, make, radios } from "./dom.js";
import { T } from "./language.js";
import { draw, lookNow, onDraw, save, session, state } from "./settings.js";

const LOOKS = globalThis.I42_LOOKS;
const TURQUOISE = "#00babc";
const COLORS = ["auto", "#d4d4d8", "#3b82e0", "#e0574f", "#e08a2e", "#3fa65a", "#d1579b"];
const ACCENTS = COLORS.map((value, i) => [value, T.accents[i]]);
const systemLight = matchMedia("(prefers-color-scheme: light)");
const isHex = (value) => /^#[\da-f]{6}$/i.test(value);

// Un style du site a seulement une version sombre et une claire.
const shadeNow = () => (lookNow() ? state.shade || LOOKS[lookNow()].shade : "");

function drawLook() {
  const [look, shade] = [lookNow(), shadeNow()];
  $("look-name").textContent = T.looks[look];
  $("apart").firstChild.textContent = Object.keys(state.profileStyle ?? {}).length ? T.apart : T.follows; // ton profil suit-il ce qui est choisi ici ?
  $("shades").hidden = !look;
  $("themes").hidden = Boolean(look);
  for (const radio of radios("shade")) radio.checked = radio.value === shade;
  const shown = shade === "system" ? (systemLight.matches ? "light" : "dark") : shade;
  for (const button of document.querySelectorAll("#looks button")) {
    const { look: key } = button.dataset;
    button.setAttribute("aria-pressed", String(key === look));
    button.firstChild.classList.toggle("i42-light", (key === look ? shown : LOOKS[key].shade) === "light");
  }
}

function drawAccent() {
  for (const radio of radios("accent")) radio.checked = radio.value === state.accent;
  const preset = ACCENTS.find(([value]) => value === state.accent);
  $("accent-name").textContent = preset ? preset[1] : T.custom;
  $("custom").classList.toggle("on", !preset);
  $("custom").style.setProperty("--c", preset ? "transparent" : state.accent);
}

// La fenêtre prend elle-même ton thème, ta couleur et tes arrondis.
function drawRoot() {
  const root = document.documentElement.style;
  const seed = state.accent === "auto" ? session.coalition || TURQUOISE : state.accent;
  root.colorScheme = { dark: "dark", gray: "dark", light: "light" }[shadeNow() || state.theme] ?? "light dark";
  root.setProperty("--radius", `${state.radius}px`);
  root.setProperty("--i-seed", seed);
  root.setProperty("--seed", seed);
}

function dot(tag, title, input) {
  const label = make("label", { title });
  input.ariaLabel = title;
  label.append(input, make("span", { textContent: tag }));
  $("accents").append(label);
  return label;
}
function buildAccents() {
  for (const [value, title] of ACCENTS) {
    const input = make("input", { type: "radio", name: "accent", value });
    dot("", title, input).style.setProperty("--c", value === "auto" ? session.coalition || TURQUOISE : value);
    input.addEventListener("change", () => save({ accent: value }));
  }
  const picker = make("input", { type: "color", value: isHex(state.accent) ? state.accent : "#7c9cf0" });
  Object.assign(dot("+", T.pick, picker), { id: "custom", className: "custom" });
  // « change » et non « input » : le stockage synchronisé limite le nombre d'écritures.
  picker.addEventListener("change", () => save({ accent: picker.value }));
}

function buildLooks() {
  for (const key of Object.keys(LOOKS)) {
    const button = make("button", { type: "button" });
    button.dataset.look = key;
    button.append(globalThis.I42_MINI(key, LOOKS[key].shade === "light"), T.looks[key]);
    button.addEventListener("click", () => save({ look: key, shade: state.shade === "system" ? "system" : "" }));
    $("looks").append(button);
  }
  for (const radio of radios("shade")) {
    radio.addEventListener("change", () => save({ shade: radio.value === LOOKS[state.look].shade ? "" : radio.value }));
  }
}

// Appelé une fois les réglages lus.
export function buildAppearance() {
  buildAccents();
  buildLooks();
  systemLight.addEventListener("change", draw);
  for (const paint of [drawLook, drawAccent, drawRoot]) onDraw(paint);
}
// Une fois tout dessiné : la galerie s'ouvre sur le style porté.
export function showWorn() {
  const [list, worn] = [$("looks"), document.querySelector(`#looks [data-look="${lookNow()}"]`)];
  list.scrollTop = worn.offsetTop - list.offsetTop - 60;
}
