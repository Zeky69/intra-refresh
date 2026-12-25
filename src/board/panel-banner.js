// Panneau de la bannière, morceau par morceau : la bannière elle-même, la photo, le nom et la barre de niveau.
// Sur la page, chaque morceau a sa zone à cliquer ; dans le panneau, les mêmes sont en onglets.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { $$, el: h } = I42.dom;
  const { state, button, section, optionsOf } = B;
  const { valueOf, put, choices, colour, matter, slider, still, note } = B.fxTools;
  const PARTS = [["", "Banner"], ["photo", "Picture"], ["name", "Name"], ["level", "Level"]];
  const FONTS = [["", "Page's own"], ["grotesk", "Grotesk"], ["system", "System"], ["round", "Rounded"], ["serif", "Serif"], ["mono", "Mono"], ["hand", "Handwritten"], ["narrow", "Narrow"]];

  // ---------- Zones à cliquer ----------
  const PLACES = {
    photo: ".user-image, .v-photo",
    name: ".profile-name .name, .v-name",
    level: ".i42-level, .v-level",
  };
  const isBanner = (item) => item.id === "banner";
  // Remet chaque zone sur son morceau. Appelé à chaque rendu (handles.js).
  function zones(node, tools) {
    const from = tools.getBoundingClientRect();
    const plain = node.classList.contains("i42-plain");
    // Tout mesurer d'abord, puis tout poser : alterner les deux recalculerait la page à chaque zone.
    const found = PARTS.slice(1).map(([part, label]) => {
      const target = !plain && $$(PLACES[part], node).find((one) => !one.closest(".i42-tools") && one.getClientRects().length);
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
  // Les images choisies par la personne : panel-pictures.js.
  const pictures = () => B.pictures?.() ?? [];
  const photo = () => [
    ...pictures(), note("A frame around your picture. Some of them show your level or your projects."), ...still(), choices("frame"),
    ...(valueOf("frame") ? [section("Adjust", [matter("frame"), slider("frameSize", I42.signature.all[valueOf("frame")] ? "Strength" : "Thickness", 40, 220)])] : []),
  ];
  const name = () => [
    ...still(), choices("name"),
    section("Text", [
      B.pick("fx-nameFont", "Font", FONTS, valueOf("nameFont"), (value) => put("nameFont", value)),
      colour("nameColor", "Colour", "Page's own"), slider("nameSize", "Size", 70, 170),
    ]),
  ];
  const level = (item) => B.barFields(item);
  // Tous les dessins bougent, sauf ceux qui parlent de la personne.
  const moving = (cover) => globalThis.I42_FX.find(({ key }) => key === "cover").options.some(([value, , group]) => value === cover && group !== "About you");
  const drawing = () => [
    ...pictures(),
    section("Drawing", [
      ...still(), choices("cover"),
      ...(valueOf("cover") ? [colour("coverColor"), ...(moving(valueOf("cover")) ? [slider("coverSpeed", "Speed", 20, 300)] : [])] : []),
    ]),
  ];
  function tabs() {
    return h("div", "i42-choice i42-tabs", PARTS.map(([key, label]) => {
      const node = button("", label, () => { state.edit.part = key; state.panel.scrollTop = 0; B.drawPanel(); B.render(); });
      node.setAttribute("aria-pressed", String((state.edit.part ?? "") === key));
      node.dataset.key = `part-${key}`;
      return node;
    }), { role: "group", "aria-label": "Part of the banner" });
  }
  // rest() : les réglages communs à toutes les cartes, pour la bannière elle-même.
  function banner(item, rest) {
    if (B.isPlain(item)) return rest(); // bannière d'origine : ses morceaux ne se règlent pas
    const part = state.edit.part ?? "";
    const body = part === "photo" ? photo() : part === "name" ? name() : part === "level" ? level(item, optionsOf(item)) : [...drawing(), ...rest()];
    return [tabs(), ...body];
  }

  Object.assign(B, { isBanner, zones, banner, FONTS });
})();
