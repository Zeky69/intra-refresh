// Nouvelle carte « Shortcuts » : les pages ouvertes tous les jours.
(() => {
  const I42 = globalThis.I42;
  const { h, link, head, empty } = I42.kit;
  const FIRST = [
    ["Projects", "https://projects.intra.42.fr"], ["Slots", "https://profile.intra.42.fr/slots"],
    ["Clusters", "https://meta.intra.42.fr/clusters"], ["GitHub", "https://github.com"],
  ];

  const orEmpty = (d, draw) => (d.length ? draw() : empty("Add shortcuts in the settings of this card."));
  const site = (url) => new URL(url).hostname.replace(/^www\./, "");
  const tiles = (d) => [orEmpty(d, () => h("div", "v-tiles links", d.map(([name, url]) => (
    link(url, "", [h("i", "", name.slice(0, 1).toUpperCase()), h("strong", "", name)])
  ))))];
  const list = (d) => [head("Shortcuts"), orEmpty(d, () => h("div", "v-rows", d.map(([name, url]) => (
    link(url, "v-friend", [h("strong", "", name), h("span", "v-right", site(url))])
  ))))];
  const chips = (d) => [orEmpty(d, () => h("div", "v-chips", d.map(([name, url]) => link(url, "", name))))];

  I42.WIDGETS.links = {
    name: "Shortcuts", hint: "The pages you open every day", grow: true, min: [5, 8], size: [8, 16],
    fields: [{ key: "links", label: "Shortcuts", type: "links" }],
    // Seules les adresses web sont gardées : une disposition partagée ne peut pas poser un lien « javascript: ».
    read: (o) => (o.links ?? FIRST).filter(([, url]) => /^https?:\/\//i.test(url)),
    styles: {
      tiles: { name: "Tiles", draw: tiles },
      list: { name: "List", draw: list },
      chips: { name: "Tags", draw: chips },
    },
  };
})();
