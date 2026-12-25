// Nouvelle carte « Clusters » : combien de personnes sont connectées à chaque étage.
(() => {
  const I42 = globalThis.I42;
  const { h, ring, bar, link, head, empty } = I42.kit;
  const { readFloors } = I42.cardData;

  const sum = (d) => d.reduce((all, [, count]) => all + count, 0);
  const title = (d) => head("Clusters", `${sum(d)} connected`);
  const floorLink = (content) => link("https://meta.intra.42.fr/clusters", "", content);
  function guard(draw) {
    return (d) => {
      if (d.wait) return [head("Clusters"), empty("Checking")];
      return d.length ? draw(d) : [head("Clusters"), empty("Nobody is connected right now.")];
    };
  }

  function bars(d) {
    const top = Math.max(...d.map(([, count]) => count));
    return [title(d), h("div", "v-chart", d.map(([floor, count]) => (
      floorLink([h("span", "", floor), bar((count / top) * 100), h("b", "", String(count))])
    )))];
  }
  const rings = (d) => [title(d), h("div", "v-rings", d.map(([floor, count]) => (
    floorLink([ring((count / sum(d)) * 100, String(count), floor, "small")])
  )))];
  const numbers = (d) => [title(d), h("div", "v-numbers", d.map(([floor, count]) => (
    floorLink([h("strong", "", String(count)), h("span", "", floor)])
  )))];

  I42.WIDGETS.floors = {
    name: "Clusters", hint: "How many people are in each cluster", min: [5, 9], size: [7, 18],
    sample: () => [["k0", 14], ["k1", 38], ["k2", 27]],
    read: () => readFloors() ?? { wait: true },
    styles: {
      bars: { name: "Bars", draw: guard(bars) },
      rings: { name: "Rings", draw: guard(rings) },
      numbers: { name: "Numbers", draw: guard(numbers) },
    },
  };
})();
