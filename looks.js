// Les styles du site : liste et vignettes, partagées par les pages de l'intra et le popup. L'apparence est dans styles.css.
globalThis.I42_LOOKS = {
  "": { fr: "D'origine", en: "Original", hint: "The style you know" },
  ligne: { fr: "Ligne", en: "Line", hint: "No boxes, thin rules, magazine titles", shade: "dark" },
  relief: { fr: "Relief", en: "Relief", hint: "Matte surfaces and carved bars", shade: "dark" },
  verre: { fr: "Verre", en: "Glass", hint: "Frosted cards on a calm gradient", shade: "dark", seeded: true },
  contour: { fr: "Contour", en: "Outline", hint: "Thick strokes, bold titles, no fill", shade: "dark" },
  nuances: { fr: "Nuances", en: "Tones", hint: "Every card gets its own shade", shade: "dark", seeded: true },
  console: { fr: "Console", en: "Console", hint: "Code font, dashes and segments", shade: "dark" },
  suisse: { fr: "Suisse", en: "Swiss", hint: "Big black titles, like a poster", shade: "light" },
  appareil: { fr: "Appareil", en: "Device", hint: "Real keys and a dark screen", shade: "light" },
  porcelaine: { fr: "Porcelaine", en: "Porcelain", hint: "Very round cards, soft shadows", shade: "light" },
  blocs: { fr: "Blocs", en: "Blocks", hint: "Solid blocks of colour", shade: "dark" },
  billet: { fr: "Billet", en: "Ticket", hint: "Notched corners, perforated lines", shade: "dark" },
  plan: { fr: "Plan", en: "Blueprint", hint: "Grid paper and hatching", shade: "dark", seeded: true },
  crepuscule: { fr: "Crépuscule", en: "Dusk", hint: "One big gradient behind the cards", shade: "dark", seeded: true },
  matrice: { fr: "Matrice", en: "Dot matrix", hint: "Everything is made of dots", shade: "dark" },
  graphite: { fr: "Graphite", en: "Graphite", hint: "Quiet greys, hairlines, small titles", shade: "dark" },
  papier: { fr: "Papier", en: "Paper", hint: "Warm paper and book titles", shade: "light" },
  encre: { fr: "Encre", en: "Ink", hint: "Black ink only, like an e-reader", shade: "light" },
};

// Réglages posés par-dessus n'importe quel style. Chaque style garde les siens : state.tunes[style], « base » pour celui d'origine.
// Les valeurs permises sont aussi dans clean.js ; l'apparence est dans styles.css (partie 4). « seeded » : style déjà teinté par ta couleur.
const FONTS = [["", "Du style", "Style's own"], ["grotesk", "Grotesk", "Grotesk"], ["system", "Système", "System"], ["serif", "Serif", "Serif"], ["mono", "Code", "Code"]];
globalThis.I42_TUNES = [
  { key: "cards", fr: "Cartes", en: "Cards", options: [["", "Du style", "Style's own"], ["flat", "Pleines", "Filled"], ["line", "Contour fin", "Thin line"], ["bold", "Contour épais", "Thick line"], ["float", "Ombre", "Shadow"], ["clear", "Sans fond", "No fill"]] },
  { key: "page", fr: "Fond de page", en: "Page background", options: [["", "Du style", "Style's own"], ["plain", "Uni", "Plain"], ["gradient", "Dégradé", "Gradient"], ["dots", "Points", "Dots"], ["grid", "Grille", "Grid"], ["lines", "Lignes", "Lines"]] },
  { key: "text", fr: "Police", en: "Font", options: FONTS },
  { key: "titles", fr: "Police des titres", en: "Title font", options: FONTS },
  { key: "head", fr: "Taille des titres", en: "Title size", options: [["", "Du style", "Style's own"], ["small", "Petite", "Small"], ["big", "Grande", "Big"], ["huge", "Très grande", "Huge"]] },
  { key: "weight", fr: "Épaisseur des titres", en: "Title weight", options: [["", "Du style", "Style's own"], ["light", "Fine", "Light"], ["medium", "Moyenne", "Medium"], ["bold", "Grasse", "Bold"]] },
  { key: "bars", fr: "Barres et anneaux", en: "Bars and rings", options: [["", "Du style", "Style's own"], ["thin", "Fins", "Thin"], ["medium", "Moyens", "Medium"], ["thick", "Épais", "Thick"]] },
  { key: "fill", fr: "Motif des barres", en: "Bar pattern", options: [["", "Du style", "Style's own"], ["solid", "Uni", "Solid"], ["segments", "Segments", "Segments"], ["dots", "Points", "Dots"], ["stripes", "Hachures", "Stripes"]] },
  { key: "paint", fr: "Couleur des barres", en: "Bar colour", options: [["", "Du style", "Style's own"], ["accent", "Ta couleur", "Your colour"], ["ink", "Texte", "Text"], ["gradient", "Dégradé", "Gradient"]] },
  { key: "days", fr: "Cases du calendrier", en: "Calendar days", options: [["", "Du style", "Style's own"], ["square", "Carrées", "Square"], ["soft", "Arrondies", "Soft"], ["round", "Rondes", "Round"]] },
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
