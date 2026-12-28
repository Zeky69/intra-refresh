// Cartes : dessin d'une note (étoiles, essais, couleur), commun à « Marks » et « Finished projects ».
(() => {
  const I42 = globalThis.I42;
  const { h, link } = I42.kit;
  const { plural, noteOf, moodOf } = I42.cardMath;

  function starsNode(p) {
    if (!p.stars) return "";
    const node = h("span", "v-stars", "★".repeat(Math.min(3, p.stars)));
    node.setAttribute("role", "img");
    node.setAttribute("aria-label", plural(p.stars, "outstanding"));
    node.title = plural(p.stars, "outstanding");
    return node;
  }
  const markText = (p) => (p.mark === null ? "–" : String(p.mark));
  const markNode = (p) => h("em", "v-mark", [starsNode(p), h("b", "", markText(p))].filter(Boolean));
  function markLink(p, className, content) {
    const node = link(p.href, className, content.filter(Boolean));
    if (p.tries?.length > 1) node.title = `Marks of each try: ${p.tries.join(", ")}`;
    return node;
  }
  function markTiles(d) {
    return h("div", `v-tiles marks${d.some((p) => p.stars) ? " starred" : ""}`, d.map((p) => markLink(p, moodOf(p), [
      h("div", "", [starsNode(p), h("strong", "", markText(p))].filter(Boolean)),
      h("span", "v-what", p.name),
      h("span", "", noteOf(p)),
    ])));
  }

  // Chaque carte choisit de montrer ou non les étoiles.
  const STARS = { key: "stars", label: "Show the stars", type: "on" };
  const withStars = (d, o) => (o.stars === false ? d.map((p) => ({ ...p, stars: 0 })) : d);

  Object.assign(I42.kit, { markNode, markLink, markTiles, STARS, withStars });
})();
