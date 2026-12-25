// Carte « Last achievements » : les derniers succès obtenus.
(() => {
  const I42 = globalThis.I42;
  const { $, $$, h, text, image, HOME, block, boxed } = I42.kit;

  function readWins(root) {
    const list = $$(".achievement-item", root).map((item) => ({
      title: text($("h1, .achievement-item--name", item)),
      text: text($("p, .achievement-item--description", item)),
      src: $("img", item)?.src ?? "", drawing: $(".achievement-item--image svg", item),
    })).filter((item) => item.title);
    return list.length ? list : null;
  }
  const badge = (win) => (win.src || !win.drawing
    ? image(win.src, "square", win.title)
    : h("span", "v-photo square", [win.drawing.cloneNode(true)]));

  const badges = (d) => [h("div", "v-badges", d.map((w) => {
    const item = h("div", "", [badge(w), h("strong", "", w.title)]);
    item.title = w.text;
    return item;
  }))];
  const hero = (d) => [
    h("div", "v-hero", [badge(d[0]), h("div", "", [h("strong", "v-title", d[0].title), h("p", "v-sub", d[0].text)])]),
    ...(d.length > 1
      ? [h("div", "v-rows", d.slice(1).map((w) => h("div", "v-friend", [badge(w), h("strong", "", w.title)])))]
      : []),
  ];
  const rows = (d) => [
    h("div", "v-rows", d.map((w) => h("div", "v-text", [h("strong", "", w.title), h("span", "", w.text)]))),
  ];

  I42.CARDS.wins = {
    name: "Last achievements", pages: HOME, min: [5, 10],
    find: block("wins"), mount: boxed,
    read: readWins, key: (d) => d.map((w) => w.title),
    styles: {
      classic: { name: "List" },
      badges: { name: "Badges", draw: badges },
      hero: { name: "Showcase", draw: hero },
      rows: { name: "Compact", draw: rows },
    },
  };
})();
