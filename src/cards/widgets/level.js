// Nouvelle carte « Level » : le niveau, et ce qui manque pour le suivant.
(() => {
  const I42 = globalThis.I42;
  const { h, ring, bar, head } = I42.kit;
  const { readBanner } = I42.cardData;
  const { number } = I42.cardMath;
  const toNext = (d) => (d.level % 1) * 100;

  function read() {
    const d = readBanner();
    return d?.level ? { level: d.level, left: d.left } : null;
  }
  function road(d) {
    const base = Math.floor(d.level + 1e-6);
    return [
      head(`Level ${d.level.toFixed(2)}`, `${number(I42.levelToXp(d.level))} XP`),
      h("div", "v-road", [h("b", "", String(base)), bar(toNext(d)), h("b", "", String(base + 1))]),
      h("p", "v-foot", d.left),
    ];
  }

  I42.WIDGETS.level = {
    name: "Level", hint: "Your level and the XP to the next one", min: [4, 9], size: [6, 20],
    read,
    styles: {
      ring: { name: "Ring", draw: (d) => [
        h("div", "v-center", [ring(toNext(d), d.level.toFixed(2), "level"), h("p", "v-sub", d.left)]),
      ] },
      number: { name: "Number", draw: (d) => [
        h("div", "v-center", [h("div", "v-big", d.level.toFixed(2)), h("p", "v-sub", d.left), bar(toNext(d))]),
      ] },
      road: { name: "Road", draw: road },
    },
  };
})();
