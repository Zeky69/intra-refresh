// Nouvelle carte « Key figures » : wallet, points d'évaluation, grade, score de la coalition.
(() => {
  const I42 = globalThis.I42;
  const { h } = I42.kit;
  const { readBanner } = I42.cardData;
  const { number } = I42.cardMath;

  function read() {
    const d = readBanner();
    if (!d) return d;
    const score = d.coalition?.score;
    return [...d.stats.map((s) => [s.label, s.value]), ...(score ? [["Coalition score", number(score)]] : [])];
  }
  const row = (d) => [h("div", "v-numbers left", d.map(([label, value]) => (
    h("div", "", [h("span", "", label), h("strong", "", value)])
  )))];
  const list = (d) => [h("div", "v-pairs one", d.map(([label, value]) => (
    h("div", "", [h("span", "", label), h("b", "", value)])
  )))];
  const tiles = (d) => [h("div", "v-tiles", d.map(([label, value]) => (
    h("div", "", [h("strong", "", value), h("span", "", label)])
  )))];

  I42.WIDGETS.stats = {
    name: "Key figures", hint: "Wallet, evaluation points, grade", grow: true, min: [5, 7], size: [8, 12],
    read,
    styles: {
      row: { name: "Row", draw: row },
      list: { name: "List", draw: list },
      tiles: { name: "Tiles", draw: tiles },
    },
  };
})();
