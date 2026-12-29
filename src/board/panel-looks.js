// Panneau « Style » : choisir le style du site, et le régler (onglet Adjust).
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { el: h } = I42.dom;
  const { state, section, say, wear } = B;
  const COLORS = [["#ffffff", "White"], ["#d4d4d8", "Neutral"], ["#3b82e0", "Blue"], ["#e0574f", "Red"], ["#e08a2e", "Orange"], ["#3fa65a", "Green"], ["#d1579b", "Pink"]];

  // ---------- Champs ----------
  // Tous restent en place d'un dessin à l'autre (ui.js, keep) : seuls leur valeur et leur action changent.
  // late : le réglage change toute la page, le bouton s'allume donc avant (ui.js, tiles).
  function pick(key, label, options, value, set, late) {
    const one = B.keep(`pick ${key}`, label, () => h("div", "i42-field", [h("span", "", label)]));
    B.fill(one.node, [one.node.firstChild, B.row(key, `i42-choice${options.length > 4 ? " many" : ""}`, label, options, value, set, late)]);
    return one.node;
  }
  // text(valeur) : ce qui s'affiche à côté du nom ; text(null) pour la valeur enregistrée.
  function slide(key, label, { min, max, value, text }, set) {
    const one = B.keep(`slide ${key}`, [label, min, max].join(), (made) => {
      const range = made.range = Object.assign(h("input", ""), { type: "range", min, max, id: `i42-tune-${key}` });
      range.dataset.key = key;
      made.shown = h("span", "", "");
      const push = B.gentle((next) => made.set(next));
      range.addEventListener("input", () => { made.shown.textContent = made.text(Number(range.value)); push(Number(range.value)); });
      range.addEventListener("change", () => { push.end(); B.drawPanel(); });
      const name = h("label", "", label);
      name.htmlFor = range.id;
      return h("div", "i42-field", [h("div", "i42-field row", [name, made.shown]), range]);
    });
    Object.assign(one, { set, text });
    if (one.range.value !== String(value)) one.range.value = value;
    const words = text(null);
    if (one.shown.textContent !== words) one.shown.textContent = words;
    return one.node;
  }
  // Des pastilles, puis la palette. list : [couleur, nom] ; free : la couleur de départ de la palette.
  // show(couleur) : l'aperçu pendant qu'on glisse dans la palette (gentle.js).
  function dots({ name, key, list, label, value, set, slid, show, free, late }) {
    const one = B.keep(`dots ${name}`, JSON.stringify([list, Boolean(show)]), (made) => {
      const custom = made.custom = Object.assign(h("input", ""), { type: "color" });
      custom.setAttribute("aria-label", label);
      custom.dataset.key = `${key}-custom`;
      const push = B.gentle((color) => made.slid(color), show && ((color) => made.show(color)));
      custom.addEventListener("input", () => push(custom.value));
      custom.addEventListener("change", () => { push.end(); B.drawPanel(); });
      return h("div", "i42-dots", "");
    });
    Object.assign(one, { slid, show });
    if (one.custom.value !== free) one.custom.value = free;
    const row = B.tiles({ name: `dots ${name}`, sign: one.sign, now: value, act: set, late }, (tile) => {
      one.dots = list.map(([color, text]) => {
        const dot = tile(color, `${key}-${color}`, "", text);
        dot.style.setProperty("--c", color.startsWith("#") ? color : "var(--i-seed)");
        return dot;
      });
      return one.node;
    });
    if (one.custom.parentNode !== row) B.fill(row, [...one.dots, one.custom]);
    return row;
  }
  function colours(key, label, first, value, set, show, late) {
    const one = B.keep(`colours ${key}`, label, () => h("div", "i42-field", [h("span", "", label)]));
    const row = dots({
      name: key, key, list: [first, ...COLORS], label: `${label}: another colour`, value, set, show, late, slid: (color) => set(color, key),
      free: value.startsWith("#") ? value : "#7c9cf0",
    });
    B.fill(one.node, [one.node.firstChild, row]);
    return one.node;
  }

  // ---------- Onglet Styles ----------
  function looks() {
    const { I42_LOOKS: LOOKS, I42_MINI: MINI } = globalThis;
    const { look } = I42.state;
    const place = B.page === "profile" ? "Changes your profile only. Until you change something here, it follows the style of the intra."
      : I42.settings.apart() ? "Changes the whole intra, except your profile: it has its own style." : "Changes the whole intra. Your profile follows until you give it its own style.";
    const now = LOOKS[look] ? look : "";
    const tab = state.edit.tab ?? "";
    const tabs = B.row("tab", "i42-choice i42-tabs", "Style", [["", "Styles"], ["adjust", "Adjust"]], tab, (key) => { state.edit.tab = key; state.panel.scrollTop = 0; B.drawPanel(); });
    if (tab === "adjust") return [tabs, ...adjust(now)];
    const light = Object.keys(LOOKS).map((key) => I42.theme.shadeOf(key, "") === "light"); // suit le thème et l'ordinateur
    const act = (key) => { wear({ look: key, shade: "" }); say(`${LOOKS[key].en} style.`); };
    const grid = B.tiles({ name: "looks", sign: light.join(), now, act, late: true }, (tile) => h("div", "i42-styles i42-looks",
      Object.entries(LOOKS).map(([key, { en }], i) => tile(key, `look-${key}`, [B.lazy(h("div", "i42-thumb"), () => [MINI(key, light[i])]), h("span", "", en)]))));
    const note = `${place} Each card can also have its own: click the card.`;
    // Le profil suit l'intra tant qu'on n'y a rien changé ; ce bouton l'y ramène.
    const same = () => B.wide("look-same", "Same as the rest of the intra", () => { wear(I42.settings.intraLook()); say("Your profile looks like the rest of the intra."); }).node;
    return [tabs, B.note(note), ...(B.page === "profile" ? [same()] : []), grid];
  }

  const MOVING = ["holo", "vitrail", "cosmos"]; // les styles qui bougent d'eux-mêmes

  // ---------- Onglet Adjust ----------
  // Réglages du style porté. Chaque style garde les siens.
  function adjust(now) {
    const { I42_LOOKS: LOOKS, I42_TUNES: TUNES } = globalThis;
    const site = I42.state;
    const slot = now || "base";
    const tune = site.tunes?.[slot] ?? {};
    const set = (change, tag) => {
      const next = { ...(I42.state.tunes?.[slot] ?? {}), ...change };
      for (const key in next) if (next[key] === "" || next[key] === undefined || (key === "tint" && !next[key])) delete next[key];
      const tunes = { ...I42.state.tunes, [slot]: next };
      if (!Object.keys(next).length) delete tunes[slot];
      wear({ tunes }, tag);
    };
    const list = (keys) => TUNES.filter(({ key }) => keys.includes(key))
      .map(({ key, en, options }) => pick(key, en, options, tune[key] ?? "", (v) => set({ [key]: v }), true));

    const SHADES = [["dark", "Dark"], ["light", "Light"], ["system", "System"]];
    const THEMES = [["dark", "Black"], ["gray", "Grey"], ["light", "Light"], ["system", "System"]];
    const SPACES = [["0.75", "Compact"], ["1", "Normal"], ["1.25", "Airy"]];
    const bright = now
      ? pick("shade", "Brightness", SHADES, site.shade || LOOKS[now].shade, (v) => wear({ shade: v === LOOKS[now].shade ? "" : v }), true)
      : pick("theme", "Brightness", THEMES, site.theme, (v) => wear({ theme: v }), true);
    const ownCorners = (v) => ((v ?? tune.r) === undefined ? "Style's own" : `${v ?? tune.r} px`);
    const corners = now
      ? slide("r", "Corners", { min: 0, max: 32, value: tune.r ?? 14, text: ownCorners }, (v) => set({ r: v }, "r"))
      : slide("r", "Corners", { min: 0, max: 32, value: site.radius, text: (v) => `${v ?? site.radius} px` }, (v) => wear({ radius: v }, "r"));
    const tint = () => [
      slide("tint", "Background tint", { min: 0, max: 100, value: tune.tint ?? 0, text: (v) => `${v ?? tune.tint ?? 0} %` }, (v) => set({ tint: v }, "tint")),
      ...(tune.tint ? [colours("hue", "Tint colour", ["", "Same as the main colour"], tune.hue ?? "", (v, tag) => set({ hue: v }, tag), (v) => { document.documentElement.style.setProperty("--t-hue", v); })] : []),
    ];
    // Un autre type de carte enlève les décorations du style, sauf si cette case est cochée.
    const keepDeco = () => {
      if (!tune.cards || !LOOKS[now].deco) return [];
      const box = Object.assign(h("input", ""), { type: "checkbox", checked: tune.deco === true, id: "i42-tune-deco" });
      box.dataset.key = "tune-deco";
      box.addEventListener("change", () => set({ deco: box.checked || "" }));
      const name = h("label", "", "Keep the style's decorations");
      name.htmlFor = box.id;
      return [h("div", "i42-field row", [name, box])];
    };
    const back = B.wide("tune-reset", "Reset this style", () => {
      set(Object.fromEntries(Object.keys(tune).map((key) => [key, ""])));
      say("This style is back to its own look.");
    }, true);
    back.button.disabled = !Object.keys(tune).length;
    return [
      B.note(`For the ${LOOKS[now].en} style. Each style keeps its own adjustments.`),
      section("Colours", [
        bright,
        colours("accent", "Main colour", ["auto", "My coalition"], site.accent, (v, tag) => wear({ accent: v }, tag), (v) => { document.documentElement.style.setProperty("--i-seed", v); }, true),
        ...(LOOKS[now].seeded ? [] : tint()), // certains styles tirent déjà leur fond de la couleur principale
        ...list(["page"]),
        ...(MOVING.includes(now) ? [pick("motion", "Animation", [["", "Moving"], ["still", "Still"]], tune.motion ?? "", (v) => set({ motion: v }))] : []),
      ]),
      section("Shapes", [...list(["cards"]), ...keepDeco(), corners, pick("density", "Spacing", SPACES, site.density, (v) => wear({ density: v }), true)]),
      section("Text", list(["text", "titles", "head", "weight"])),
      section("Charts", list(["bars", "fill", "paint", "days"])),
      back.node,
    ];
  }

  Object.assign(B, { looks, pick, slide, colours, dots });
})();
