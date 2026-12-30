// Carte « Marks » : les notes de tous les projets d'un profil.
(() => {
  const I42 = globalThis.I42;
  const { $, $$, h, bar, markNode, markLink, markTiles, column, STARS, withStars } = I42.kit;
  const D = I42.cardData;
  const { plural, noteOf, moodOf } = I42.cardMath;

  const nameNode = (p) => h("span", "", [p.name, h("small", "", noteOf(p))]);
  const chart = (d) => [h("div", "v-chart", d.filter((p) => p.mark !== null).map((p) => (
    markLink(p, moodOf(p), [nameNode(p), bar((p.mark / 125) * 100), markNode(p)])
  )))];
  const rows = (d) => [h("div", "v-pairs links", d.map((p) => markLink(p, moodOf(p), [nameNode(p), markNode(p)])))];

  // La liste du site n'a pas les étoiles : sur son propre profil, elles y sont posées (cards/read/stars.js).
  // Un attribut et pas un texte : la note reste lisible telle quelle. Dessin : styles/parts/marks.css.
  function showStars() {
    if (!I42.onMyProfile()) return;
    for (const mark of $$("#marks .main-project-item .pull-right.text-success")) {
      const { id } = D.readMark(mark.closest(".main-project-item"));
      const stars = Math.min(3, D.own.stars[id] ?? 0);
      if (!stars || mark.dataset.i42Stars === String(stars)) continue;
      mark.dataset.i42Stars = stars;
      if (!mark.title && !mark.dataset.originalTitle) mark.title = plural(stars, "outstanding");
    }
  }

  I42.onScan(showStars); // sur toutes les pages, même celles que la personne n'a pas arrangées

  I42.CARDS.marks = {
    name: "Marks", pages: ["profile"], min: [7, 14], site: [12, 40],
    find: column("#marks"), mount: (root) => $("#marks", root),
    read: D.readMarks,
    fields: [STARS, { key: "tabs", label: "Tabs", type: "choice", options: [["", "On top"], ["left", "On the left"]] }],
    styles: {
      classic: { name: "List" },
      tiles: { name: "Tiles", draw: (d, o) => [markTiles(withStars(d, o))] },
      bars: { name: "Chart", draw: (d, o) => chart(withStars(d, o)) },
      rows: { name: "Two columns", draw: (d, o) => rows(withStars(d, o)) },
    },
  };
})();
