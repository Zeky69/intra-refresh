// Panneau de la carte de profil : sa disposition d'abord, puis chaque morceau (bannière, photo, nom, niveau) et son style.
// Sur la page, la photo, le nom et le niveau ont leur zone à cliquer ; un clic ailleurs sur la carte ouvre la disposition.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { $$, el: h } = I42.dom;
  const { state, button, section } = B;
  const { valueOf, put, choices, colour, matter, motion, slider, still } = B.fxTools;
  const PARTS = [["photo", "Picture"], ["name", "Name"], ["level", "Level"]];
  const FONTS = [["", "Page's own"], ["grotesk", "Grotesk"], ["system", "System"], ["round", "Rounded"], ["serif", "Serif"], ["mono", "Mono"], ["hand", "Handwritten"], ["narrow", "Narrow"]];

  // ---------- Zones à cliquer ----------
  const PLACES = {
    photo: ".user-image, .v-photo",
    name: ".profile-name .name, .v-name",
    level: ".i42-level, .v-level",
  };
  const isBanner = (item) => item.id === "banner";
  const spot = (node, part) => node && $$(PLACES[part], node).find((one) => !one.closest(".i42-tools") && one.getClientRects().length);
  // Remet chaque zone sur son morceau. Appelé à chaque rendu (handles.js).
  function zones(node, tools) {
    const from = tools.getBoundingClientRect();
    const plain = node.classList.contains("i42-plain");
    // Tout mesurer d'abord, puis tout poser : alterner les deux recalculerait la page à chaque zone.
    const found = PARTS.map(([part, label]) => {
      const target = !plain && spot(node, part);
      return { part, label, box: target ? target.getBoundingClientRect() : null };
    });
    for (const { part, label, box } of found) {
      let zone = tools.querySelector(`.i42-zone[data-part="${part}"]`);
      if (!box) { zone?.remove(); continue; }
      if (!zone) {
        zone = button("i42-zone", [h("span", "", label)], () => B.select("banner", false, part), `Change your ${label.toLowerCase()}`);
        zone.dataset.part = part;
        tools.append(zone);
      }
      const air = part === "photo" ? 0 : 6;
      Object.assign(zone.style, { left: `${box.left - from.left - air}px`, top: `${box.top - from.top - air}px`, width: `${box.width + air * 2}px`, height: `${box.height + air * 2}px` });
      zone.classList.toggle("on", state.edit.selected === "banner" && state.edit.part === part);
    }
  }

  // ---------- Panneaux ----------
  const ONCE = ["frappe", "volets", "decode"]; // ils ne jouent qu'à l'arrivée : figés, il ne resterait rien
  const name = () => [
    ...still(), choices("name"), ...(valueOf("name") && !ONCE.includes(valueOf("name")) ? motion("name") : []),
    section("Text", [
      B.pick("fx-nameFont", "Font", FONTS, valueOf("nameFont"), (value) => put("nameFont", value)),
      colour("nameColor", "Colour", "Page's own"), slider("nameSize", "Size", 70, 170),
    ]),
  ];
  // Tous les dessins bougent, sauf ceux qui parlent de la personne.
  const moving = (cover) => globalThis.I42_FX.find(({ key }) => key === "cover").options.some(([value, , group]) => value === cover && group !== "About you");
  const background = (item) => [
    // Les images choisies par la personne : panel-pictures.js.
    ...(B.pictures?.("banner") ?? []),
    section("Behind the text", B.cardParts.fieldsOf(item, (key) => key !== "hide" && !(key === "position" && I42.pictures?.ids().banner))),
    section("Drawing", [
      ...still(), choices("cover"),
      ...(valueOf("cover") ? [matter("cover"), ...(moving(valueOf("cover")) ? [...motion("cover"), ...(valueOf("coverStill") ? [] : [slider("coverSpeed", "Speed", 20, 300)])] : [])] : []),
    ]),
  ];
  // Ce qu'on voit en premier en cliquant sur la carte : comment elle est rangée, ce qu'elle montre et sa place.
  const layout = (item) => [
    section("Layout of this card", [B.cardParts.stylesOf(item)]),
    section("Content", B.cardParts.fieldsOf(item, (key) => key === "hide")),
    section("Place", B.cardParts.placeOf(item)),
  ];
  const TABS = [
    ["", "Layout", layout], ["banner", "Banner", background], ["photo", "Picture", (item) => B.photoPanel(item)], ["name", "Name", name],
    ["level", "Level", (item) => B.barFields(item)], ["look", "Style", (item) => B.cardParts.looksOf(item)],
  ];
  // Un morceau absent de cette disposition, ou masqué, n'a pas d'onglet.
  const shown = (key) => !PLACES[key] || Boolean(spot(B.elementOf({ id: "banner" }), key));

  // rest() : le panneau commun à toutes les cartes, pour une bannière gardée d'origine : ses morceaux ne se règlent pas.
  function banner(item, rest) {
    if (B.isPlain(item)) { state.edit.part = "look"; return rest(); } // un autre style choisi ici ramène à l'onglet « Style »
    const list = TABS.filter(([key]) => shown(key));
    const now = list.find(([key]) => key === (state.edit.part ?? "")) ?? list[0];
    const tabs = h("div", `i42-choice i42-tabs${list.length > 5 ? " many" : ""}`, list.map(([key, label]) => {
      const node = button("", label, () => { state.edit.part = key; state.panel.scrollTop = 0; B.drawPanel(); B.render(); });
      node.setAttribute("aria-pressed", String(now[0] === key));
      node.dataset.key = `part-${key}`;
      return node;
    }), { role: "group", "aria-label": "Part of the profile card" });
    return [tabs, ...now[2](item)];
  }

  Object.assign(B, { isBanner, zones, banner, FONTS });
})();
