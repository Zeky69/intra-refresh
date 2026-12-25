// Carte « Projects » : les projets en cours.
(() => {
  const I42 = globalThis.I42;
  const { h, link, empty, BOTH, block, titled, boxed } = I42.kit;
  const { readProjects } = I42.cardData;
  const none = () => [empty("No project in progress.")];
  const chips = (list) => h("div", "v-chips", list.map((p) => link(p.href, "", p.name)));

  const initials = (name) => name.split(/[\s_-]+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const tiles = (d) => (d.length ? [h("div", "v-tiles", d.map((p) => link(p.href, "", [
    h("i", "", initials(p.name)),
    h("strong", "", p.name),
    h("span", "", p.status || "In progress"),
  ])))] : none());
  const focus = (d) => (d.length ? [
    h("div", "v-focus", [
      h("span", "", "Working on"),
      link(d[0].href, "v-big", d[0].name),
      link(d[0].href, "v-button", "Open project"),
    ]),
    ...(d.length > 1 ? [chips(d.slice(1))] : []),
  ] : none());

  I42.CARDS.projects = {
    name: "Projects", pages: BOTH, min: [6, 9], grow: true, site: [12, 31],
    find: (page) => (page === "home" ? block("projects")() : titled("Projects")()), mount: boxed,
    read: readProjects,
    styles: {
      classic: { name: "List" },
      tiles: { name: "Tiles", draw: tiles },
      focus: { name: "Focus", draw: focus },
      chips: { name: "Tags", draw: (d) => (d.length ? [chips(d)] : none()) },
    },
  };
})();
