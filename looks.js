// Les styles du site : liste et vignettes, partagées par les pages de l'intra et le popup. L'apparence est dans styles.css.
globalThis.I42_LOOKS = {
  "": { en: "Original", hint: "The style you know" },
  ligne: { en: "Line", hint: "No boxes, thin rules, magazine titles", shade: "dark" },
  relief: { en: "Relief", hint: "Matte surfaces and carved bars", shade: "dark" },
  verre: { en: "Glass", hint: "Frosted cards on a calm gradient", shade: "dark", seeded: true },
  contour: { en: "Outline", hint: "Thick strokes, bold titles, no fill", shade: "dark" },
  nuances: { en: "Tones", hint: "Every card gets its own shade", shade: "dark", seeded: true },
  console: { en: "Console", hint: "Code font, dashes and segments", shade: "dark" },
  suisse: { en: "Swiss", hint: "Big black titles, like a poster", shade: "light" },
  appareil: { en: "Device", hint: "Real keys and a dark screen", shade: "light" },
  porcelaine: { en: "Porcelain", hint: "Very round cards, soft shadows", shade: "light" },
  blocs: { en: "Blocks", hint: "Solid blocks of colour", shade: "dark" },
  billet: { en: "Ticket", hint: "Notched corners, perforated lines", shade: "dark" },
  plan: { en: "Blueprint", hint: "Grid paper and hatching", shade: "dark", seeded: true },
  crepuscule: { en: "Dusk", hint: "One big gradient behind the cards", shade: "dark", seeded: true },
  matrice: { en: "Dot matrix", hint: "Everything is made of dots", shade: "dark" },
  graphite: { en: "Graphite", hint: "Quiet greys, hairlines, small titles", shade: "dark" },
  papier: { en: "Paper", hint: "Warm paper and book titles", shade: "light" },
  encre: { en: "Ink", hint: "Black ink only, like an e-reader", shade: "light" },
};

// Réglages posés par-dessus n'importe quel style. Chaque style garde les siens : state.tunes[style], « base » pour celui d'origine.
// Leurs noms sont en anglais ici, pour les pages de l'intra ; dans les autres langues, ils sont dans langs.js.
// Les valeurs permises sont aussi dans clean.js ; l'apparence est dans styles.css (partie 4). « seeded » : style déjà teinté par ta couleur.
const FONTS = [["", "Style's own"], ["grotesk", "Grotesk"], ["system", "System"], ["serif", "Serif"], ["mono", "Code"]];
globalThis.I42_TUNES = [
  { key: "cards", en: "Cards", options: [["", "Style's own"], ["flat", "Filled"], ["line", "Thin line"], ["bold", "Thick line"], ["float", "Shadow"], ["clear", "No fill"]] },
  { key: "page", en: "Page background", options: [["", "Style's own"], ["plain", "Plain"], ["gradient", "Gradient"], ["dots", "Dots"], ["grid", "Grid"], ["lines", "Lines"]] },
  { key: "text", en: "Font", options: FONTS },
  { key: "titles", en: "Title font", options: FONTS },
  { key: "head", en: "Title size", options: [["", "Style's own"], ["small", "Small"], ["big", "Big"], ["huge", "Huge"]] },
  { key: "weight", en: "Title weight", options: [["", "Style's own"], ["light", "Light"], ["medium", "Medium"], ["bold", "Bold"]] },
  { key: "bars", en: "Bars and rings", options: [["", "Style's own"], ["thin", "Thin"], ["medium", "Medium"], ["thick", "Thick"]] },
  { key: "fill", en: "Bar pattern", options: [["", "Style's own"], ["solid", "Solid"], ["segments", "Segments"], ["dots", "Dots"], ["stripes", "Stripes"]] },
  { key: "paint", en: "Bar colour", options: [["", "Style's own"], ["accent", "Your colour"], ["ink", "Text"], ["gradient", "Gradient"]] },
  { key: "days", en: "Calendar days", options: [["", "Style's own"], ["square", "Square"], ["soft", "Soft"], ["round", "Round"]] },
];

// Vignette : deux cartes, un titre, des barres et un anneau, dessinés avec les vraies valeurs du style.
globalThis.I42_MINI = (look, light) => {
  const SVG = "http://www.w3.org/2000/svg";
  const make = (tag, ...children) => { const node = document.createElement(tag); node.append(...children); return node; };
  const circle = (className, dash) => {
    const node = document.createElementNS(SVG, "circle");
    for (const [name, value] of Object.entries({ class: className, cx: 32, cy: 32, r: 25, pathLength: 100, ...(dash ? { "stroke-dasharray": dash } : {}) })) node.setAttribute(name, value);
    return node;
  };
  const ring = document.createElementNS(SVG, "svg");
  ring.setAttribute("viewBox", "0 0 64 64");
  ring.append(circle("", ""), circle("on", "64 100"));
  const mini = make("div", make("div", make("strong", "Milestone"), make("b", make("i"))), make("div", ring));
  mini.className = `i42-mini${light ? " i42-light" : ""}`;
  mini.dataset.i42Look = look;
  mini.setAttribute("aria-hidden", "true");
  return mini;
};
