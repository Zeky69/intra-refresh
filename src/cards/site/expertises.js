// Carte « Expertises » : ce que la personne dit savoir faire, avec ses étoiles.
(() => {
  const I42 = globalThis.I42;
  const { $, $$, h, text, link, proxy, HOME, block, boxed } = I42.kit;

  function readExpertises(root) {
    const box = $(".overflowable-item", root);
    if (!box) return null;
    const list = [...box.children].filter((item) => !item.matches(".note-title") && text(item)).map((item) => ({
      name: text(item), href: $("a", item)?.href ?? "",
      stars: $$('[class*="icon-star"]:not([class*="empty"])', item).length,
    }));
    return { list, add: $("a.btn", box) };
  }

  function addButton(original) {
    const copy = proxy(original);
    copy.className = "v-button";
    copy.textContent = "Add one";
    return copy;
  }
  const none = (d) => [h("div", "v-none", [h("p", "", "No expertise yet"), ...(d.add ? [addButton(d.add)] : [])])];
  const stars = (e) => h("span", "v-stars", "★".repeat(e.stars) + "☆".repeat(Math.max(0, 5 - e.stars)));
  // Un style : une boîte, et un nœud par expertise.
  const each = (className, node) => (d) => (d.list.length ? [h("div", className, d.list.map(node))] : none(d));

  const SAMPLE = [["Python", 4], ["Docker", 3], ["Design", 5]];
  I42.CARDS.expertises = {
    name: "Expertises", pages: HOME, min: [5, 8],
    find: block("expertises"), mount: boxed,
    sample: () => ({ list: SAMPLE.map(([name, count]) => ({ name, stars: count, href: "" })) }),
    read: readExpertises, key: (d) => d.list,
    styles: {
      classic: { name: "List" },
      chips: { name: "Tags", draw: each("v-chips", (e) => (e.href ? link(e.href, "", e.name) : h("span", "", e.name))) },
      rows: { name: "Stars", draw: each("v-rows", (e) => h("div", "v-friend", [h("strong", "", e.name), stars(e)])) },
      tiles: { name: "Tiles", draw: each("v-tiles", (e) => h("div", "", [h("strong", "", e.name), stars(e)])) },
    },
  };
})();
