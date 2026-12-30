// Carte « Profile card » : la photo, le nom, le niveau et les chiffres de la personne.
(() => {
  const I42 = globalThis.I42;
  const { $, h, bar, link, image, proxy, BOTH } = I42.kit;
  const { pickTitle, readBanner } = I42.cardData;
  const STAT_KEYS = { Wallet: "wallet", "Evaluation points": "points", Cursus: "cursus", Grade: "grade" };

  // data-part : ce que le réglage « Show » peut masquer.
  const tag = (node, name) => { node.dataset.part = name; return node; };

  // Le choix du cursus est une copie : changer la copie change la liste du site.
  // Elle perd la classe du site, dont le script donnerait à la copie la largeur d'un texte caché : 30 px, le nom serait coupé.
  function cursusSelect(item) {
    const copy = item.select.cloneNode(true);
    copy.removeAttribute("style");
    copy.removeAttribute("class");
    copy.value = item.select.value;
    copy.i42From = item.select;
    copy.setAttribute("aria-label", item.label);
    copy.addEventListener("change", () => {
      item.select.value = copy.value;
      item.select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    return copy;
  }
  // Le login, ou un menu quand la personne a plusieurs titres à elle.
  function titleNode(d) {
    if (d.titles.length < 2 || !d.titles.includes(d.title)) return d.title || d.login;
    const list = h("select", "", d.titles.map((title) => h("option", "", title, { value: title })), { "aria-label": "Login and title" });
    list.value = d.title;
    list.addEventListener("change", () => pickTitle(list.value));
    return list;
  }
  function statNode(item) {
    const value = item.select ? cursusSelect(item) : h("strong", "", item.value);
    return tag(h("div", "v-stat", [h("span", "", item.label), value]), STAT_KEYS[item.label] ?? "other");
  }
  // Un lien si le site en a un au même endroit.
  const linked = (href, className, content) => (href ? link(href, className, content) : h("div", className, content));
  function coalitionNode({ name, color, score, rank, href }) {
    const node = tag(linked(href, "v-coalition", [
      h("b", "", name),
      ...(score ? [h("span", "", `${Number(score).toLocaleString("en-US")} points`)] : []),
      ...(rank ? [h("span", "", `#${rank}`)] : []),
    ]), "coalition");
    if (color) node.style.setProperty("--c", color);
    return node;
  }
  function placeNode(d) {
    const here = [h("strong", "", d.place), ...(d.since ? [h("span", "", d.since)] : [])];
    if (!d.place || !d.map) return tag(h("div", `v-place${d.place ? " here" : ""}`, d.place ? here : "Unavailable"), "place");
    const node = link(d.map, "v-place here", here);
    node.title = "Show on the cluster map";
    return tag(node, "place");
  }
  const levelNode = (d) => tag(linked(d.experience, "v-level", [
    h("p", "", [h("span", "", "Level"), h("strong", "", d.level.toFixed(2)), h("span", "v-right", d.left)]),
    bar((d.level % 1) * 100),
  ]), "level");
  const contactNode = (items) => tag(h("div", "v-contact", items.map((item) => (
    item.href && /^(mailto|tel|https?):/.test(item.href) ? link(item.href, "", item.text) : h("span", "", item.text)
  ))), "contact");

  // Tous les morceaux de la bannière ; chaque style les range à sa façon.
  const parts = (d) => ({
    photo: tag(image(d.photo, "", d.photo === null ? "" : d.login), "photo"),
    name: h("h2", "v-name", d.name),
    title: tag(h("p", "v-title", [titleNode(d), ...(d.badge ? [I42.badge.build()] : [])]), "title"),
    coalition: d.coalition ? coalitionNode(d.coalition) : "",
    stats: h("div", "v-stats", d.stats.map(statNode)),
    place: placeNode(d),
    level: d.level === null ? "" : levelNode(d),
    actions: tag(h("div", "v-actions", d.actions.map(proxy)), "actions"),
    contact: d.contact.length ? contactNode(d.contact) : "",
  });

  function cover(d) {
    const p = parts(d);
    return [
      h("div", "v-top", [p.coalition, p.actions]),
      h("div", "v-bottom", [h("div", "", [p.name, p.title]), p.stats, p.place]),
      p.level,
    ];
  }
  function center(d) {
    const p = parts(d);
    return [p.actions, p.photo, p.name, h("div", "v-line", [p.title, p.coalition]), p.stats, p.place, p.level, p.contact];
  }
  function poster(d) {
    const p = parts(d);
    return [p.photo, h("div", "v-side", [
      h("div", "v-top", [h("div", "", [p.name, h("div", "v-line", [p.title, p.coalition])]), p.actions]),
      p.stats,
      h("div", "v-line", [p.place, p.contact]),
      p.level,
    ])];
  }
  function slim(d) {
    const p = parts(d);
    return [h("div", "v-row", [p.photo, h("div", "", [p.name, p.title]), p.stats, p.coalition, p.place, p.actions]), p.level];
  }

  // La carte de l'ancien profil, redessinée pour la v3 (v3/cards.js) : là-bas, c'est le site qui la fait. La photo n'y est que sur les profils.
  function classic(d) {
    const p = parts(d);
    const home = location.pathname === "/";
    return [
      h("div", "v-body", [
        ...(home ? [] : [p.photo]),
        h("div", "v-who", [h("div", "v-top", [p.coalition, p.actions]), h("div", "v-line", [p.name, p.title]), h("div", "v-line v-facts", [p.stats, p.place])]),
        ...(home ? [] : [p.contact]),
      ]),
      p.level,
    ];
  }

  // lacks : ce que cette disposition ne montre jamais, donc rien à régler.
  const onPhoto = (o) => !o.photo;
  I42.CARDS.banner = {
    name: "Profile card", pages: BOTH, min: [10, 7], own: true, wide: true, plain: true, keep: true, drawClassic: classic,
    find: () => $(".container-item.profile-item"),
    mount: (root) => $(".profile-banner", root),
    read: readBanner,
    styles: {
      classic: { name: "Classic", tall: 27, min: [16, 19] },
      cover: { name: "Cover", tall: 26, draw: cover, lacks: ["photo", "contact"] },
      center: { name: "Centered", tall: 44, draw: center },
      poster: { name: "Poster", tall: 28, draw: poster },
      slim: { name: "Slim bar", tall: 12, draw: slim, lacks: ["contact"] },
    },
    fields: [
      { key: "photo", label: "Background", type: "choice", options: [["", "Photo"], ["color", "Colour"], ["plain", "Plain"]] },
      { key: "dim", label: "Darken the banner", type: "range", min: 0, max: 90, base: 68, unit: "%", when: onPhoto },
      { key: "blur", label: "Blur the banner", type: "range", min: 0, max: 20, base: 0, unit: "px", when: onPhoto },
      {
        key: "position", label: "Position", type: "choice", when: onPhoto,
        options: [["top", "Top"], ["", "Middle"], ["bottom", "Bottom"]],
      },
      {
        key: "hide", label: "Show", type: "parts",
        options: [
          ["photo", "Profile picture"], ["title", "Login and title"], ["coalition", "Coalition"], ["wallet", "Wallet"],
          ["points", "Evaluation points"], ["cursus", "Cursus"], ["grade", "Grade"], ["place", "Seat"],
          ["level", "Level"], ["contact", "Contact details"], ["actions", "Shortcuts"],
        ],
      },
    ],
  };
})();
