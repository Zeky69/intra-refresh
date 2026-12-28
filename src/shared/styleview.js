// Aperçu d'un style reçu : vignette, couleurs, réglages et plan des cartes. Utilisé par la page de partage du site et par le popup.
// Le style doit être passé par le filtre de stylecode.js. T : les textes de la langue choisie (langs.js). Apparence : src/site/style.css.
(() => {
  const SVG = "http://www.w3.org/2000/svg";
  const LOOKS = globalThis.I42_LOOKS;
  const TUNES = globalThis.I42_TUNES;
  const FX = globalThis.I42_FX;
  const TURQUOISE = "#00babc";

  function el(tag, className, ...content) {
    const node = document.createElement(tag);
    node.className = className;
    node.append(...content);
    return node;
  }
  function shape(tag, attributes) {
    const node = document.createElementNS(SVG, tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    return node;
  }

  const shadeOf = ({ look, shade, theme }) => (look ? shade || LOOKS[look].shade : theme);
  const isLight = (shade) => shade === "light" || (shade === "system" && matchMedia("(prefers-color-scheme: light)").matches);

  // Un cadre qui a les couleurs du style : celles de sa vignette.
  function dressed(skin, className, ...content) {
    const node = el("span", `i42-mini ${className}${isLight(shadeOf(skin)) ? " i42-light" : ""}`, ...content);
    node.dataset.i42Look = skin.look;
    node.setAttribute("aria-hidden", "true");
    return node;
  }
  // Fond, carte, texte et accent.
  const colors = (skin) => dressed(skin, "i42-gift-dots", ...["--i-bg", "--i-card", "--i-ink", "--i-accent"].map((name) => {
    const dot = document.createElement("i");
    dot.style.background = `var(${name})`;
    return dot;
  }));

  // Ce que la personne a réglé par-dessus le style : « Police : Serif ».
  function tuned({ look, tune = {} }, T) {
    const words = TUNES.filter(({ key }) => tune[key]).map(({ key, options }) => {
      const at = options.findIndex(([value]) => value === tune[key]);
      return T.tunes[key][0] + T.colon + T.tunes[key][at + 1];
    });
    return tune.tint && !LOOKS[look].seeded ? [...words, `${T.tint}${T.colon}${tune.tint} %`] : words;
  }

  // Les effets portés, par leur famille : « Cadre de photo ». Un nom venu d'une version plus récente est passé sous silence.
  const effects = ({ fx = {} }, T) => FX.filter(({ key, options }) => options.some(([value]) => value && value === fx[key])).map(({ key }) => T.fx[key]);

  // Le plan : chaque carte à sa place, sans son nom. La carte « Amis » dans le coin n'a pas de place dans la grille.
  const COLUMN = 58;
  const ROW = 10;
  function drawingOf(items) {
    const placed = items.filter(({ id, s }) => !(id === "friends" && s === "corner"));
    const bottom = Math.max(1, ...placed.map(({ y, h }) => y + h));
    const drawing = shape("svg", { viewBox: `0 0 ${24 * COLUMN} ${bottom * ROW}` });
    drawing.append(...placed.map(({ id, x, y, w, h, o }) => {
      const card = shape("rect", {
        x: x * COLUMN + 8, y: y * ROW + 8, rx: 22,
        width: w * COLUMN - 16, height: Math.max(4, h * ROW - 16), class: id === "banner" ? "banner" : id.startsWith("space") ? "space" : "",
      });
      if (o?.color) card.style.fill = o.color;
      return card;
    }));
    return drawing;
  }
  const plan = (title, items, skin, T) => el("figure", "", dressed(skin, "i42-gift-plan", drawingOf(items)), el("figcaption", "", `${title}, ${T.cards(items.length)}`));

  function view(style, T) {
    const { skin } = style;
    const shade = { dark: T.dark, light: T.light, system: T.system, gray: T.gray }[shadeOf(skin)];
    const words = el("div", "i42-gift-words", el("strong", "", T.looks[skin.look]), el("span", "", shade), colors(skin));
    const root = el("div", "i42-gift", el("div", "i42-gift-head", globalThis.I42_MINI(skin.look, isLight(shadeOf(skin))), words));
    root.style.setProperty("--i-seed", skin.accent || TURQUOISE);
    const facts = [...tuned(skin, T), ...effects(skin, T)];
    if (facts.length) root.append(el("ul", "", ...facts.map((fact) => el("li", "", fact))));
    const plans = ["home", "profile"].filter((page) => style[page]).map((page) => plan(T[page], style[page], skin, T));
    if (plans.length) root.append(el("div", "i42-gift-plans", ...plans));
    return root;
  }

  globalThis.I42_STYLE_VIEW = view;
  globalThis.I42_PLAN = drawingOf;
})();
