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
  // Les blocs restent les mêmes d'un trait à l'autre : la planche d'autocollants, longue à dessiner, ne quitte pas la page.
  const blocks = new Map(); // titre -> <section>
  function block(title, content) {
    if (!blocks.has(title)) blocks.set(title, B.section(title, []));
    const node = blocks.get(title);
    B.fill(node, [node.firstChild, ...content]);
    return node;
  }
  B.deco = () => [
    h("p", "i42-note", "Everyone who opens your shared profile sees them."),
    ...(B.decoFields ?? []).map(([title, fields]) => block(title, [fields(ui)].flat().filter(Boolean))),
  ];
})();
