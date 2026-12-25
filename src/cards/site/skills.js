// Carte « Skills » : les compétences, de la plus forte à la plus faible ([[nom, niveau], …]).
(() => {
  const I42 = globalThis.I42;
  const { h, svg, bar, empty, BOTH, column, either, boxed } = I42.kit;
  const { part } = I42.cardMath;

  function radar(skills) {
    const list = skills.slice(0, 10);
    const top = Math.ceil(list[0][1]);
    const point = (i, r) => {
      const a = (i / list.length) * 2 * Math.PI - Math.PI / 2;
      return [Math.cos(a) * r, Math.sin(a) * r];
    };
    const outline = (radius) => list.map((skill, i) => point(i, radius(skill)).map((n) => n.toFixed(1)).join()).join(" ");
    const labels = list.map(([name, level], i) => {
      const [x, y] = point(i, 101);
      const short = name.length > 19 ? name.split(/ & | /)[0] : name;
      const anchor = Math.abs(x) < 12 ? "middle" : x > 0 ? "start" : "end";
      const label = svg("text", { x: x.toFixed(1), y: (y + 3.5).toFixed(1), "text-anchor": anchor }, [short]);
      label.append(svg("title", {}, [`${name} ${level.toFixed(2)}`]));
      return label;
    });
    const said = list.map(([name, level]) => `${name} ${level.toFixed(2)}`).join(", ");
    return svg("svg", { class: "v-radar", viewBox: "-190 -122 380 244", role: "img", "aria-label": said }, [
      ...[25, 50, 75, 100].map((r) => svg("polygon", { class: "grid", points: outline(() => r * 0.88) })),
      svg("polygon", { class: "area", points: outline(([, level]) => (level / top) * 88) }),
      ...labels,
    ]);
  }

  function blocks(d) {
    const top = Math.ceil(d[0][1]);
    const cells = (level) => Array.from({ length: top }, (_, i) => {
      const fill = h("i", "");
      fill.style.setProperty("--p", `${part((level - i) * 100)}%`);
      return fill;
    });
    return [h("div", "v-blocks", d.map(([name, level]) => h("div", "", [
      h("span", "", name),
      h("div", "", cells(level)),
      h("b", "", level.toFixed(1)),
    ])))];
  }
  const top3 = (d) => [
    h("div", "v-top3", d.slice(0, 3).map(([name, level]) => h("div", "", [
      h("strong", "", level.toFixed(2)),
      h("span", "", name),
      bar((level / d[0][1]) * 100),
    ]))),
    h("div", "v-pairs", d.slice(3).map(([name, level]) => h("div", "", [h("span", "", name), h("b", "", level.toFixed(2))]))),
  ];

  I42.CARDS.skills = {
    name: "Skills", pages: BOTH, min: [6, 14], setting: "skills",
    find: either("skills", column("#skill-chart")), mount: boxed,
    read: () => I42.skills,
    styles: {
      classic: { name: "Bars" },
      radar: {
        name: "Radar",
        draw: (d) => (d.length > 2 ? [radar(d)] : [empty("Three skills are needed to draw the radar.")]),
      },
      blocks: { name: "Blocks", draw: blocks },
      top: { name: "Top 3", draw: top3 },
    },
  };
})();
