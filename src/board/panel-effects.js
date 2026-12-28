// Briques des effets dans les panneaux : le choix dessiné d'une famille, sa couleur, sa vitesse, sa force.
// Offre aussi le panneau « Effects » : le fond de la page, l'arrivée sur le profil et le pointeur, en onglets.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { el: h, calm } = I42.dom;
  const { button, section, say, wear } = B;
  const FX = new Map(globalThis.I42_FX.map((def) => [def.key, def]));

  const valueOf = (key) => I42.state.fx?.[key] ?? "";
  function put(key, value, tag) {
    const { [key]: gone, ...rest } = I42.state.fx ?? {};
    wear({ fx: value === "" || value === undefined ? rest : { ...rest, [key]: value } }, tag);
  }

  // Des choix dessinés, rangés par groupe. art(valeur) rend la vignette.
  function gallery(key, label, options, now, art, set) {
    const tile = ([value, name]) => {
      const node = button("", [art(value), h("span", "", name)], () => { set(value); say(`${label}: ${name}.`); });
      node.setAttribute("aria-pressed", String(value === now));
      node.dataset.key = `${key}-${value}`;
      return node;
    };
    const groups = Map.groupBy(options, ([, , group]) => group ?? "");
    return h("div", "i42-fx-groups", [...groups].flatMap(([group, list]) => [
      ...(group ? [h("h4", "", group)] : []), h("div", "i42-fx-grid", list.map(tile)),
    ]), { role: "group", "aria-label": label });
  }
  const choices = (key) => {
    const { en, options } = FX.get(key);
    return gallery(`fx-${key}`, en, options, valueOf(key), (value) => B.fxArt(key, value), (value) => put(key, value));
  };
  const colour = (key, label = "Colour", first = "Same as the page") => B.colours(`fx-${key}`, label, ["", first], valueOf(key), (value, tag) => put(key, value, tag), SHOWS[key]?.());
  // Pendant qu'on glisse dans la palette, seule la couleur bouge. Les matières et la 3D la reçoivent en JavaScript : pas d'aperçu, le vrai réglage est espacé.
  const MATTERS = ["or", "glace", "feu", "liquide", "arcenciel", "craie"];
  const SHOWS = {
    nameColor: () => (MATTERS.includes(valueOf("name")) ? undefined : B.paintOn(".profile-name .name, .i42-view.w-banner .v-name", "--n-color")),
    coverColor: () => (valueOf("cover") === "drapeau" || I42.signature.all[valueOf("cover")] ? undefined : B.paintOn(".profile-banner", "--cv-seed")),
    frameColor: () => (I42.signature.all[valueOf("frame")] ? undefined : (color) => { for (const node of I42.dom.$$(".i42-portrait")) node.style.setProperty("--i-accent", color); }),
  };
  // Un effet qui bouge peut rester figé. Rien à proposer pour ceux qui ne bougent pas.
  const motion = (key) => (calm() ? [] : [B.pick(`fx-${key}Still`, "Animation", [["", "Moving"], [true, "Still"]], valueOf(`${key}Still`), (value) => put(`${key}Still`, value))]);
  // La couleur d'un cadre, d'une arrivée ou d'une bannière. Un design en 3D garde sa matière tant qu'aucune couleur n'est choisie.
  function matter(family) {
    const design = I42.signature?.all[valueOf(family)], own = family === "cover" ? design?.cover : design?.colour, field = colour(`${family}Color`, "Colour", own ? "Its own colour" : undefined);
    if (own) field.querySelector("button").style.setProperty("--c", own);
    return field;
  }
  function slider(key, label, min, max, base = 100) {
    const now = valueOf(key) || base;
    return B.slide(`fx-${key}`, label, { min, max, value: now, text: (value) => `${value ?? now} %` }, (value) => put(key, value === base ? "" : value, key));
  }
  const still = () => (calm() ? [h("p", "i42-note", "Your computer asks for less motion, so moving effects stay still for you.")] : []);
  const note = (text) => h("p", "i42-note", text);
  const seen = () => note(B.page === "profile" ? "On your profile only. Everyone who opens your shared profile sees it." : "On the whole intra, except your profile, which has its own.");

  const backdrop = () => [
    seen(), ...still(), choices("bg"),
    ...(valueOf("bg") ? [section("Adjust", [colour("bgColor"), ...motion("bg"), ...(valueOf("bgStill") ? [] : [slider("bgSpeed", "Speed", 20, 300)]), slider("bgForce", "Strength", 20, 200), slider("seeCards", "See-through cards", 0, 50, 0)])] : []),
  ];
  const SIZES = [["s", "Small"], ["", "Normal"], ["l", "Large"]];
  // Le même pointeur sur tout l'intra, ou seulement ici. Un profil qui suit le style de l'intra a forcément le même : rien à choisir depuis l'accueil.
  function where() {
    const all = I42.state.pointerAll;
    const [here, text] = B.page === "profile" ? ["My profile only", "On your profile only. Everyone who opens your shared profile sees it."] : ["Not on my profile", "On the whole intra, except your profile."];
    return [
      ...(B.page === "profile" || I42.settings.apart() ? [B.pick("fx-pointerAll", "Where", [[true, "Everywhere"], [false, here]], all, (value) => wear({ pointerAll: value }))] : []),
      note(all ? "On every page, your profile included. On someone else's profile, theirs shows if they chose one." : text),
    ];
  }
  const pointer = () => [
    ...where(),
    section("Shape", [
      choices("cursor"),
      ...(valueOf("cursor") ? [colour("cursorColor"), B.pick("fx-cursorSize", "Size", SIZES, valueOf("cursorSize"), (value) => put("cursorSize", value))] : []),
    ]),
    section("Trail and clicks", [...still(), choices("mouse"), ...(valueOf("mouse") ? [colour("mouseColor")] : [])]),
    section("When it is over a card", [seen(), choices("hover")]),
  ];

  // L'arrivée : ce que voit la personne qui ouvre ton profil. Elle se rejoue ici sans quitter « Customize ».
  function arrival() {
    const now = valueOf("arrive");
    const again = button("i42-wide", "Play it again", () => I42.arrive?.play(valueOf("arrive")));
    again.dataset.key = "arrive-again";
    return [
      note("Plays once when someone opens your shared profile, and when you open it. A click or a scroll skips it."), ...still(), choices("arrive"),
      ...(now ? [section("Adjust", [matter("arrive"), slider("arriveSpeed", "Speed", 40, 200)]), h("div", "i42-end", [again])] : []),
    ];
  }

  const TABS = [["", "Background", backdrop], ...(B.page === "profile" ? [["arrive", "Arrival", arrival]] : []), ["pointer", "Pointer", pointer]];
  function effects() {
    const { edit } = B.state;
    const now = TABS.find(([key]) => key === (edit.fxTab ?? "")) ?? TABS[0];
    const tabs = h("div", "i42-choice i42-tabs", TABS.map(([key, name]) => {
      const node = button("", name, () => { edit.fxTab = key; B.state.panel.scrollTop = 0; B.drawPanel(); });
      node.setAttribute("aria-pressed", String(now[0] === key));
      node.dataset.key = `fx-tab-${key}`;
      return node;
    }), { role: "group", "aria-label": "Effects" });
    return [tabs, ...now[2]()];
  }

  Object.assign(B, { fxTools: { valueOf, put, choices, colour, matter, motion, slider, still, note, gallery }, effects });
})();
