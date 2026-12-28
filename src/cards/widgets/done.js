// Nouvelle carte « Finished projects » : les projets terminés, avec leurs notes et leurs étoiles.
(() => {
  const I42 = globalThis.I42;
  const { h, head, empty, markNode, markLink, markTiles, STARS, withStars } = I42.kit;
  const { doneProjects } = I42.cardData;
  const { DAY, day, whenDone, triesText, moodOf } = I42.cardMath;
  const TITLE = "Finished projects";

  const guard = (draw) => (d, o) => {
    if (d.wait) return [head(TITLE), empty("Checking")];
    return d.length ? draw(withStars(d, o), o) : [head(TITLE), empty("No finished project yet.")];
  };
  const counted = (d) => head(TITLE, String(d.length));

  // Rangés par mois, le jour suffit : le mois est déjà dans le titre.
  function row(p, o, inMonth = false) {
    const date = inMonth ? p.at ? day(p.at, { day: "numeric", month: "short" }) : "" : whenDone(p);
    const note = [date, o.tries === false ? "" : triesText(p)].filter(Boolean).join(", ");
    return markLink(p, `v-done ${moodOf(p)}`, [h("strong", "", p.name), note && h("span", "", note), markNode(p)]);
  }
  const rows = (d, o) => h("div", "v-rows", d.map((p) => row(p, o)));

  function months(d, o) {
    const groups = new Map();
    for (const p of [...d].sort((a, b) => b.at - a.at)) {
      const key = p.at ? day(p.at, { month: "long", year: "numeric" }) : "Earlier";
      groups.set(key, [...(groups.get(key) ?? []), p]);
    }
    return [counted(d), ...[...groups].map(([title, list]) => h("div", "v-month-of", [
      h("h3", "", title),
      h("div", "v-rows", list.map((p) => row(p, o, true))),
    ]))];
  }
  function figures(d, o) {
    const stars = d.reduce((sum, p) => sum + p.stars, 0);
    const mean = Math.round(d.reduce((sum, p) => sum + p.mark, 0) / d.length);
    const figure = (label, value) => h("div", "", [h("span", "", label), h("strong", "", String(value))]);
    return [
      head(TITLE),
      h("div", "v-numbers left", [
        figure("Finished", d.length), figure("Average mark", mean), ...(stars ? [figure("Stars", stars)] : []),
      ]),
      rows(d, o),
    ];
  }
  const tiles = (d, o) => [counted(d), markTiles(o.tries === false ? d.map((p) => ({ ...p, tries: null })) : d)];

  // Nom, note, étoiles, nombre de jours depuis la fin.
  const SAMPLE = [
    ["Agent Smith", 91, 0, 1], ["Inception", 125, 2, 170], ["Fly-in", 125, 3, 250],
    ["A-Maze-ing", 125, 2, 260], ["Born2beroot", 115, 0, 380], ["Libft", 125, 3, 410],
  ];
  const sample = () => SAMPLE.map(([name, mark, stars, days]) => ({
    id: "", name, href: "#", mark, stars, tries: name === "Libft" ? ["0", "125"] : [String(mark)],
    good: true, at: Date.now() - days * DAY, ago: "",
  }));

  I42.WIDGETS.done = {
    name: TITLE, hint: "Your projects, with their marks and stars", min: [5, 12], size: [8, 34],
    sample,
    fields: [
      {
        key: "order", label: "Order", type: "choice", options: [["", "Newest"], ["mark", "Best mark"], ["name", "Name"]],
        when: (o, style) => style !== "months",
      },
      STARS,
      { key: "tries", label: "Show the number of tries", type: "on" },
      { key: "pool", label: "Include the Piscine", type: "check" },
      { key: "failed", label: "Include failed projects", type: "check" },
    ],
    read: doneProjects,
    styles: {
      list: { name: "List", draw: guard((d, o) => [counted(d), rows(d, o)]) },
      tiles: { name: "Tiles", draw: guard(tiles) },
      months: { name: "By month", draw: guard(months) },
      figures: { name: "Summary", draw: guard(figures) },
    },
  };
})();
