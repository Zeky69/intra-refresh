// Panneau « Style » : choisir le style du site, et le régler (onglet Adjust).
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { el: h } = I42.dom;
  const { state, button, section, say, wear } = B;
  const COLORS = [["#ffffff", "White"], ["#d4d4d8", "Neutral"], ["#3b82e0", "Blue"], ["#e0574f", "Red"], ["#e08a2e", "Orange"], ["#3fa65a", "Green"], ["#d1579b", "Pink"]];

  // ---------- Champs ----------
  function pick(key, label, options, value, set) {
    const group = h("div", `i42-choice${options.length > 4 ? " many" : ""}`, options.map(([v, text]) => {
      const node = button("", text, () => set(v));
      node.setAttribute("aria-pressed", String(v === value));
      node.dataset.key = `${key}-${v}`;
      return node;
    }));
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", label);
    return h("div", "i42-field", [h("span", "", label), group]);
  }
  // text(valeur) : ce qui s'affiche à côté du nom ; text(null) pour la valeur enregistrée.
  function slide(key, label, { min, max, value, text }, set) {
    const range = Object.assign(h("input", ""), { type: "range", min, max, value, id: `i42-tune-${key}` });
    range.dataset.key = key;
    const shown = h("span", "", text(null));
    const push = B.gentle(set);
    range.addEventListener("input", () => { shown.textContent = text(Number(range.value)); push(Number(range.value)); });
    range.addEventListener("change", () => { push.end(); B.drawPanel(); });
    const name = h("label", "", label);
    name.htmlFor = range.id;
    return h("div", "i42-field", [h("div", "i42-field row", [name, shown]), range]);
  }
  // show(couleur) : l'aperçu pendant qu'on glisse dans la palette (gentle.js).
  function colours(key, label, first, value, set, show) {
    const dots = [first, ...COLORS].map(([v, text]) => {
      const dot = button("", "", () => set(v), text);
      dot.setAttribute("aria-pressed", String(v === value));
      dot.dataset.key = `${key}-${v}`;
      dot.style.setProperty("--c", v.startsWith("#") ? v : "var(--i-seed)");
      return dot;
    });
    const custom = Object.assign(h("input", ""), { type: "color", value: value.startsWith("#") ? value : "#7c9cf0" });
    custom.setAttribute("aria-label", `${label}: another colour`);
    custom.dataset.key = `${key}-custom`;
    const push = B.gentle((color) => set(color, key), show);
    custom.addEventListener("input", () => push(custom.value));
    custom.addEventListener("change", () => { push.end(); B.drawPanel(); });
    return h("div", "i42-field", [h("span", "", label), h("div", "i42-dots", [...dots, custom])]);
  }

  // ---------- Onglet Styles ----------
  function looks() {
    const { I42_LOOKS: LOOKS, I42_MINI: MINI } = globalThis;
    const { look } = I42.state;
    const place = B.page === "profile" ? "Changes your profile only. Until you change something here, it follows the style of the intra."
      : I42.settings.apart() ? "Changes the whole intra, except your profile: it has its own style." : "Changes the whole intra. Your profile follows until you give it its own style.";
    const now = LOOKS[look] ? look : "";
    const tab = state.edit.tab ?? "";
    const tabs = h("div", "i42-choice i42-tabs", [["", "Styles"], ["adjust", "Adjust"]].map(([key, name]) => {
      const node = button("", name, () => { state.edit.tab = key; state.panel.scrollTop = 0; B.drawPanel(); });
      node.setAttribute("aria-pressed", String(tab === key));
      node.dataset.key = `tab-${key}`;
      return node;
    }));
    if (tab === "adjust") return [tabs, ...adjust(now)];
    const grid = h("div", "i42-styles i42-looks", Object.entries(LOOKS).map(([key, { en }]) => {
      const node = button("", [MINI(key, I42.theme.shadeOf(key, "") === "light"), h("span", "", en)], () => {
        wear({ look: key, shade: "" });
        say(`${en} style.`);
      });
      node.setAttribute("aria-pressed", String(key === now));
      node.dataset.key = `look-${key}`;
      return node;
    }));
    const note = `${place} Each card can also have its own: click the card.`;
    // Le profil suit l'intra tant qu'on n'y a rien changé ; ce bouton l'y ramène.
    const same = button("i42-wide", "Same as the rest of the intra", () => { wear(I42.settings.intraLook()); say("Your profile looks like the rest of the intra."); });
    same.dataset.key = "look-same";
    return [tabs, h("p", "i42-note", note), ...(B.page === "profile" ? [same] : []), grid];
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
      .map(({ key, en, options }) => pick(key, en, options, tune[key] ?? "", (v) => set({ [key]: v })));

    const SHADES = [["dark", "Dark"], ["light", "Light"], ["system", "System"]];
    const THEMES = [["dark", "Black"], ["gray", "Grey"], ["light", "Light"], ["system", "System"]];
    const SPACES = [["0.75", "Compact"], ["1", "Normal"], ["1.25", "Airy"]];
    const bright = now
      ? pick("shade", "Brightness", SHADES, site.shade || LOOKS[now].shade, (v) => wear({ shade: v === LOOKS[now].shade ? "" : v }))
      : pick("theme", "Brightness", THEMES, site.theme, (v) => wear({ theme: v }));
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
    const back = button("i42-wide", "Reset this style", () => {
      set(Object.fromEntries(Object.keys(tune).map((key) => [key, ""])));
      say("This style is back to its own look.");
    });
    back.dataset.key = "tune-reset";
    back.disabled = !Object.keys(tune).length;
    return [
      h("p", "i42-note", `For the ${LOOKS[now].en} style. Each style keeps its own adjustments.`),
      section("Colours", [
        bright,
        colours("accent", "Main colour", ["auto", "My coalition"], site.accent, (v, tag) => wear({ accent: v }, tag), (v) => { document.documentElement.style.setProperty("--i-seed", v); }),
        ...(LOOKS[now].seeded ? [] : tint()), // certains styles tirent déjà leur fond de la couleur principale
        ...list(["page"]),
        ...(MOVING.includes(now) ? [pick("motion", "Animation", [["", "Moving"], ["still", "Still"]], tune.motion ?? "", (v) => set({ motion: v }))] : []),
      ]),
      section("Shapes", [...list(["cards"]), ...keepDeco(), corners, pick("density", "Spacing", SPACES, site.density, (v) => wear({ density: v }))]),
      section("Text", list(["text", "titles", "head", "weight"])),
      section("Charts", list(["bars", "fill", "paint", "days"])),
      h("div", "i42-end", [back]),
    ];
  }

  Object.assign(B, { looks, pick, slide, colours });
})();
