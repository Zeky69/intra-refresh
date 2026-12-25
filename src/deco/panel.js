// Panneau « Stickers & drawing » : ce que la personne colle et dessine sur son profil. Les champs viennent de stickers.js et drawing.js.
(() => {
  const B = globalThis.I42?.board;
  if (!B) return;
  const { el: h } = globalThis.I42.dom;
  const ui = {
    h, button: B.button,
    pick: (key, label, options, value, set) => B.pick(`deco-${key}`, label, options, value, set),
    redraw: () => B.drawPanel(),
  };
  B.deco = () => [
    h("p", "i42-note", "Everyone who opens your shared profile sees them."),
    ...(B.decoFields ?? []).map(([title, fields]) => B.section(title, [fields(ui)].flat().filter(Boolean))),
  ];
})();
