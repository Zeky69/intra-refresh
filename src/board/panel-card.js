// Panneau d'une carte, en trois onglets : son style (Look), ce qu'elle montre (View), sa place (Place).
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { el: h } = I42.dom;
  const { COLUMNS, WIDE, typeOf, defOf, isWidget, optionsOf, canBePlain, isPlain, styleOf, minOf, container } = B;
  const { button, icon, section, say, change, preview, field, isWorn, resetCard } = B;

  const BACKGROUNDS = [["", "Filled"], ["tint", "Tinted"], ["line", "Outline"], ["none", "None"]];
  const SIZES = [["s", "Small"], ["", "Normal"], ["l", "Large"]];

  // Un bouton par style, avec son aperçu.
  function stylesOf(item) {
    const { id } = item;
    const def = defOf(id);
    const act = (style) => {
      // Certains styles ont besoin de plus (ou de bien moins) de hauteur : la carte s'y adapte.
      const [minW, minH] = minOf({ ...item, s: style });
      const w = Math.max(minW, item.w);
      change(id, { s: style, h: Math.max(minH, def.styles[style].tall ?? item.h), w, x: Math.min(item.x, COLUMNS - w) });
      B.drawPanel();
      say(`${def.styles[style].name} style.`);
    };
    return B.tiles({ name: "layouts", sign: B.previewSign(item), now: styleOf(item), act }, (tile) => h("div", `i42-styles${def.wide ? " wide" : ""}`,
      Object.entries(def.styles).map(([style, { name }]) => tile(style, `style-${style}`, [preview(item, style), h("span", "", name)]))));
  }

  // ---------- Look : le style de la carte et ses détails ----------
  const { I42_LOOKS: LOOKS, I42_MINI: MINI, I42_BARS: BARS, I42_EDGES: EDGES, I42_MOTIFS: MOTIFS } = globalThis;
  const LIGHTS = [["", "Style's own"], ["dark", "Dark"], ["light", "Light"]];
  const RINGS = [["", "Style's own"], ["thin", "Thin"], ["thick", "Thick"], ["double", "Double"], ["segments", "Segments"], ["dots", "Dots"],
    ["tirets", "Ticks"], ["lueur", "Glow"], ["degrade", "Gradient"], ["comete", "Comet"], ["cadran", "Dial"], ["soleil", "Sun"], ["engrenage", "Gear"], ["chaine", "Chain"]];
  const DAYS = [["", "Style's own"], ["square", "Square"], ["soft", "Soft"], ["round", "Round"], ["diamond", "Diamond"], ["hexagon", "Hexagon"], ["star", "Star"], ["heart", "Heart"],
    ["pixel", "Pixel"], ["bouclier", "Shield"], ["fleur", "Flower"], ["patte", "Paw"], ["flamme", "Flame"], ["goutte", "Drop"], ["lune", "Moon"], ["nuage", "Cloud"]];
  const HAS = {
    bars: ["banner", "milestone", "skills", "level", "countdown", "projects", "goal"],
    rings: ["milestone", "level", "countdown", "goal"],
    days: ["logtime"],
  };
  const has = (what, item) => HAS[what].includes(typeOf(item.id));
  // Ce qu'un autre bloc peut reprendre : le style et ses détails, pas le contenu.
  const LOOK_KEYS = ["skin", "light", "edge", "edgeColor", "edgeSize", "motif", "motifColor", "motifForce", "round", "font", "bar", "barh", "ring", "cell", "bg", "color"];

  // D'origine, une carte prend au moins la place que le site lui donne : ses boutons et sa liste n'y tiendraient pas sinon.
  function siteSize(item) {
    const [minW, minH] = defOf(item.id).site ?? [8, 31];
    const w = Math.max(minW, item.w);
    return { w, h: Math.max(minH, item.h), x: Math.min(item.x, COLUMNS - w) };
  }
  function wearSkin(item, value) {
    const { skin, ...o } = optionsOf(item);
    if (value) o.skin = value;
    change(item.id, { o: Object.keys(o).length ? o : undefined, ...(value === "plain" ? siteSize(item) : {}) });
  }
  function skins(item) {
    const o = optionsOf(item);
    const now = o.skin ?? "";
    const light = (key) => (o.light ? o.light === "light" : I42.theme.shadeOf(key, "") === "light");
    const page = I42.state.look ?? "";
    // D'abord « comme la page », puis chaque style. « Original » s'enregistre « base » : le vide veut dire « comme la page ».
    const options = [["", "Same as the page", page], ...(canBePlain(item) ? [["plain", "42's own", ""]] : []), ...Object.entries(LOOKS).map(([key, { en }]) => [key || "base", en, key])];
    const lights = options.map(([value, , look]) => value === "plain" || light(look));
    const act = (value) => { wearSkin(item, value); B.drawPanel(); say(`${options.find(([one]) => one === value)[1]}.`); };
    return B.tiles({ name: "skins", sign: [page, options.length, lights].join(), now, act }, (tile) => h("div", "i42-styles i42-looks i42-skins", options.map(([value, name, look], i) => {
      const draw = () => {
        const mini = MINI(look, lights[i]);
        if (value === "plain") mini.classList.add("i42-mini-42");
        return [mini];
      };
      return tile(value, `skin-${value}`, [B.lazy(h("div", "i42-thumb"), draw), h("span", "", name)]);
    })));
  }
  function slideOf(item, key, label, min, max, base) {
    const now = optionsOf(item)[key];
    return B.slide(`card-${key}`, label, { min, max, value: now ?? base, text: (v) => ((v ?? now) === undefined ? "Style's own" : `${v ?? now} px`) }, (v) => B.setOption(item.id, key, v, key + item.id));
  }
  // Une décoration qui bouge peut rester figée ; le choix n'apparaît que pour celles-là.
  const motionOf = (item, key, moves) => (moves ? [pickOf(item, `${key}Still`, "Animation", [["", "Moving"], [true, "Still"]])] : []);
  const inMotion = (options, value) => options.some(([one, , group]) => one === value && group === "Moving");
  const pickOf = (item, key, label, options) => field(item.id, { key, label, type: "choice", options }, optionsOf(item));
  // Les barres : aussi le panneau « Level » de la bannière.
  function barFields(item) {
    const set = (value) => { B.setOption(item.id, "bar", value); B.drawPanel(); };
    return [
      B.fxTools.gallery("bar", "Bars", BARS, optionsOf(item).bar ?? "", (value) => B.fxArt("bar", value), set),
      ...motionOf(item, "bar", inMotion(BARS, optionsOf(item).bar)),
      slideOf(item, "barh", "Thickness", 2, 28, 8),
      ...(B.isBanner(item) ? [field(item.id, { key: "color", label: "Colour", type: "color" }, optionsOf(item))] : []),
    ];
  }
  // Forme des anneaux et des jours : vignettes dans art-bars.js, dessins dans card-look.css et effects/rings.css.
  const shapesOf = (item, key, label, options) => B.fxTools.gallery(key, label, options, optionsOf(item)[key] ?? "", (value) => B.fxArt(key, value), (value) => { B.setOption(item.id, key, value); B.drawPanel(); });
  // Le bord et le motif : la galerie, puis la couleur et la force de ce qui est choisi.
  function decorFields(item, key, label, options, [amount, name, min, max]) {
    const o = optionsOf(item);
    const set = (value) => { B.setOption(item.id, key, value); B.drawPanel(); };
    const slider = () => B.slide(`card-${amount}`, name, { min, max, value: o[amount] ?? 100, text: (v) => `${v ?? o[amount] ?? 100} %` }, (v) => B.setOption(item.id, amount, v === 100 ? "" : v, amount + item.id));
    return [
      B.fxTools.gallery(key, label, options, o[key] ?? "", (value) => B.decorArt(key, value), set),
      ...(o[key] && o[key] !== "none" ? [field(item.id, { key: `${key}Color`, label: `${label} colour`, type: "color" }, o), ...motionOf(item, key, inMotion(options, o[key])), slider()] : []),
    ];
  }
  function copyLook(item) {
    const o = optionsOf(item);
    const look = Object.fromEntries(LOOK_KEYS.filter((key) => o[key] !== undefined).map((key) => [key, o[key]]));
    B.commit(B.state.edit.items.map((other) => {
      if (other.id === item.id) return other;
      const kept = Object.fromEntries(Object.entries(optionsOf(other)).filter(([key]) => !LOOK_KEYS.includes(key)));
      const next = { ...kept, ...look };
      if (look.skin === "plain" && !canBePlain(other)) delete next.skin; // une carte ajoutée ici n'existe pas sur l'intra 42
      return { ...other, o: Object.keys(next).length ? next : undefined, ...(next.skin === "plain" ? siteSize(other) : {}) };
    }));
    say("Every card now has this look.");
  }
  const KEPT = () => B.note("This card is exactly as the 42 intra makes it. Choose a style to change it.");
  function looksOf(item) {
    const { id } = item;
    const def = defOf(id);
    const o = optionsOf(item);
    const framed = !(def.plain || def.bare);
    const all = B.wide("look-all", "Give this look to every card", () => copyLook(item), true).node;
    const banner = B.isBanner(item);
    if (isPlain(item)) return [section("Style of this card", [KEPT(), skins(item)]), all];
    return [
      section("Style of this card", [skins(item)]),
      ...(def.bare ? [] : [section("Card", [
        pickOf(item, "light", "Brightness", LIGHTS),
        ...(framed ? [pickOf(item, "bg", "Background", BACKGROUNDS)] : []),
        slideOf(item, "round", "Corners", 0, 48, 14),
      ]), section("Border", decorFields(item, "edge", "Border", EDGES, ["edgeSize", "Thickness", 40, 250])),
      ...(banner ? [] : [section("Pattern", decorFields(item, "motif", "Pattern", MOTIFS, ["motifForce", "Strength", 20, 200]))])]),
      section("Text and colour", [field(id, { key: "color", label: "Colour", type: "color" }, o), pickOf(item, "font", "Font", B.FONTS), pickOf(item, "size", "Text size", SIZES)]),
      ...(has("bars", item) && !banner ? [section("Bars", barFields(item))] : []),
      ...(has("rings", item) ? [section("Ring", [shapesOf(item, "ring", "Ring", RINGS), ...motionOf(item, "ring", o.ring === "lueur")])] : []),
      ...(has("days", item) ? [section("Days", [shapesOf(item, "cell", "Days", DAYS)])] : []),
      all,
    ];
  }

  // Déplacer et redimensionner sans la souris.
  function pads(id) {
    const move = (name, label) => {
      const node = button("", [icon(name)], () => B.step(id, name), label);
      node.dataset.key = `move-${name}`;
      return node;
    };
    const size = (text, label, dw, dh) => {
      const node = button("", text, () => B.grow(id, dw, dh), label);
      node.dataset.key = label;
      return node;
    };
    const pad = (name, buttons) => h("div", "i42-pad", [h("span", "", name), h("div", "", buttons)]);
    return [
      pad("Move", [move("left", "Move left"), move("right", "Move right"), move("up", "Move up"), move("down", "Move down")]),
      pad("Width", [size("−", "Narrower", -1, 0), size("+", "Wider", 1, 0)]),
      pad("Height", [size("−", "Shorter", 0, -2), size("+", "Taller", 0, 2)]),
    ];
  }

  // ---------- View : la disposition et le contenu ----------
  const fieldsOf = (item, wanted = () => true) => (defOf(item.id).fields ?? [])
    .filter((f) => wanted(f.key) && (!f.when || f.when(optionsOf(item), styleOf(item))))
    .map((f) => {
      const lacks = defOf(item.id).styles[styleOf(item)].lacks ?? [];
      return field(item.id, f.type === "parts" ? { ...f, options: f.options.filter(([part]) => !lacks.includes(part)) } : f, optionsOf(item));
    });
  function viewOf(item) {
    const { id } = item;
    const def = defOf(id);
    const o = optionsOf(item);
    const current = styleOf(item);
    const grow = field(id, { key: "grow", label: "Grow to fit its content", type: "check", base: def.grow ?? false }, o);
    if (isPlain(item)) return [section("Content", [KEPT(), grow])];
    const fields = fieldsOf(item);
    return [
      section("Layout of this card", [stylesOf(item)]),
      section("Content", [
        ...fields,
        ...(def.plain || def.bare ? [] : [field(id, { key: "title", label: "Show the title", type: "on" }, o)]),
        ...(def.styles[current].floats || def.bare ? [] : [grow]),
      ]),
    ];
  }

  // ---------- Place ----------
  function placeOf(item) {
    const { id } = item;
    const canMove = container().clientWidth >= WIDE && !defOf(id).styles[styleOf(item)].floats;
    return [
      ...(canMove ? pads(id) : [h("p", "i42-note", "Widen the window to move and resize this card.")]),
      h("div", "i42-end", [
        ...(isWidget(id) || defOf(id).twice ? [button("", "Duplicate", () => B.add(typeOf(id), item))] : []),
        button("", isWidget(id) ? "Remove card" : "Hide card", () => B.remove(id)),
        ...(isWorn(item) ? [button("i42-reset", "Reset this card", () => resetCard(id))] : []),
      ]),
    ];
  }

  // Une carte personnelle sur un profil partagé : dire qui la voit. Un compte d'avant doit d'abord dire oui (popup/open.js).
  const PERSONAL = ["notes", "todo", "timer", "goal", "friends"]; // comme dans shared/clean.js
  function seen(item) {
    if (B.page !== "profile" || B.sharing === undefined || !PERSONAL.includes(typeOf(item.id))) return [];
    if (B.sharing) return [h("p", "i42-note", "Everyone who opens your profile sees this card and what is in it.")];
    const show = button("", "Show them to others", async () => {
      show.disabled = true;
      const answer = await chrome.runtime.sendMessage({ i42: "open" }).catch(() => null);
      show.disabled = false;
      if (!answer || answer.error) return say("The server did not answer. Try again.");
      say("Others see everything you put on your profile.");
      B.drawPanel();
    });
    return [h("p", "i42-note", "Only you see this card for now. On your profile, notes, tasks, friends, timers and goals are shown to others once you agree."), show];
  }

  const TABS = [["", "Look", looksOf], ["view", "View", viewOf], ["place", "Place", placeOf]];
  function common(item) {
    const { edit } = B.state;
    const now = TABS.find(([key]) => key === (edit.cardTab ?? "")) ?? TABS[0];
    const tabs = B.row("card-tab", "i42-choice i42-tabs", "Settings of this card", TABS.map(([key, name]) => [key, name]), now[0], (key) => { edit.cardTab = key; B.state.panel.scrollTop = 0; B.drawPanel(); });
    return [tabs, ...seen(item), ...now[2](item)];
  }
  const settings = (item) => (B.isBanner(item) ? B.banner(item, () => common(item)) : common(item));

  Object.assign(B, { settings, barFields, cardParts: { stylesOf, fieldsOf, looksOf, placeOf } });
})();
