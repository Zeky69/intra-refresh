// Les styles du site : liste et vignettes, partagées par les pages de l'intra et le popup. L'apparence est dans styles.css.
globalThis.I42_LOOKS = {
  "": { fr: "D'origine", en: "Original", hint: "The style you know" },
  ligne: { fr: "Ligne", en: "Line", hint: "No boxes, thin rules, magazine titles", shade: "dark" },
  relief: { fr: "Relief", en: "Relief", hint: "Matte surfaces and carved bars", shade: "dark" },
  verre: { fr: "Verre", en: "Glass", hint: "Your banner photo behind frosted cards", shade: "dark" },
  contour: { fr: "Contour", en: "Outline", hint: "Thick strokes, bold titles, no fill", shade: "dark" },
  nuances: { fr: "Nuances", en: "Tones", hint: "Every card gets its own shade", shade: "dark" },
  console: { fr: "Console", en: "Console", hint: "Code font, dashes and segments", shade: "dark" },
  suisse: { fr: "Suisse", en: "Swiss", hint: "Big black titles, like a poster", shade: "light" },
  appareil: { fr: "Appareil", en: "Device", hint: "Real keys and a dark screen", shade: "light" },
  porcelaine: { fr: "Porcelaine", en: "Porcelain", hint: "Very round cards, soft shadows", shade: "light" },
  blocs: { fr: "Blocs", en: "Blocks", hint: "Solid blocks of colour", shade: "dark" },
  billet: { fr: "Billet", en: "Ticket", hint: "Notched corners, perforated lines", shade: "dark" },
  plan: { fr: "Plan", en: "Blueprint", hint: "Grid paper and hatching", shade: "dark" },
  crepuscule: { fr: "Crépuscule", en: "Dusk", hint: "One big gradient behind the cards", shade: "dark" },
  matrice: { fr: "Matrice", en: "Dot matrix", hint: "Everything is made of dots", shade: "dark" },
};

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
