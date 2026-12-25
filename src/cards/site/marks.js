// Carte « Marks » : les notes de tous les projets d'un profil.
(() => {
  const I42 = globalThis.I42;
  const { $, h, bar, markNode, markLink, markTiles, column } = I42.kit;
  const { readMarks } = I42.cardData;
  const { noteOf, moodOf } = I42.cardMath;

  const nameNode = (p) => h("span", "", [p.name, h("small", "", noteOf(p))]);
  const chart = (d) => [h("div", "v-chart", d.filter((p) => p.mark !== null).map((p) => (
    markLink(p, moodOf(p), [nameNode(p), bar((p.mark / 125) * 100), markNode(p)])
  )))];
  const rows = (d) => [h("div", "v-pairs links", d.map((p) => markLink(p, moodOf(p), [nameNode(p), markNode(p)])))];

  I42.CARDS.marks = {
    name: "Marks", pages: ["profile"], min: [7, 14], site: [12, 40],
    find: column("#marks"), mount: (root) => $("#marks", root),
    read: readMarks,
    styles: {
      classic: { name: "List" },
      tiles: { name: "Tiles", draw: (d) => [markTiles(d)] },
      bars: { name: "Chart", draw: chart },
      rows: { name: "Two columns", draw: rows },
    },
  };
})();
