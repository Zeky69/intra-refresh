// Carte « Evaluations » : les évaluations prévues, à donner ou à recevoir.
(() => {
  const I42 = globalThis.I42;
  const { h, empty, proxy, HOME, block, boxed } = I42.kit;
  const { readEvals } = I42.cardData;
  const { day, clock, whenText, dayTitle, byDay } = I42.cardMath;
  const none = () => [empty("No evaluation scheduled")];

  // Le texte du site (avec ses liens), suivi de copies de ses boutons.
  function evalBody(item) {
    const copy = h("div", "v-eval");
    copy.append(...[...item.body.cloneNode(true).childNodes]);
    if (item.actions.length) copy.append(h("div", "v-actions", item.actions.map(proxy)));
    return copy;
  }

  function next(d) {
    if (!d.length) {
      return [h("div", "v-next none", [h("div", "v-big", "Free"), h("p", "v-sub", "No evaluation scheduled")])];
    }
    const [first, ...others] = d;
    const when = (e) => (e.at ? `${day(e.at, { weekday: "short" })} ${clock(e.at)}` : "");
    return [
      h("div", "v-next", [
        h("div", "v-big", first.at ? whenText(first.at) : "Next"),
        evalBody(first),
        h("p", "v-sub", first.at ? `${dayTitle(first.at)} at ${clock(first.at)}` : ""),
      ]),
      ...(others.length
        ? [h("div", "v-more", others.map((e) => h("div", "", [h("span", "v-when", when(e)), evalBody(e)])))]
        : []),
    ];
  }
  const tiles = (d) => (d.length ? [h("div", "v-tiles", d.map((e) => h("div", "", [
    h("strong", "", e.at ? clock(e.at) : "Soon"),
    h("span", "", e.at ? dayTitle(e.at) : ""),
    evalBody(e),
  ])))] : none());
  const line = (d) => (d.length ? byDay(d).map(([at, list]) => h("div", "v-day", [
    h("strong", "", at ? dayTitle(at) : "To plan"),
    ...list.map((e) => h("div", "v-point", [h("span", "v-when", e.at ? clock(e.at) : ""), evalBody(e)])),
  ])) : none());

  const SAMPLE = [
    ["You will evaluate mleroy on ft_printf", 0.6],
    ["You will be evaluated on Agent Smith", 26],
    ["You will evaluate tnguyen on Libft", 50],
  ];
  const sample = () => SAMPLE.map(([line, hours]) => ({
    at: Math.round((Date.now() + hours * 36e5) / 9e5) * 9e5, body: h("div", "", line), text: line, actions: [],
  }));

  I42.CARDS.evals = {
    name: "Evaluations", pages: HOME, min: [6, 9], grow: true,
    find: block("evals"), mount: boxed, sample,
    // « In 12 min » change avec le temps : la vue est refaite chaque minute.
    read: readEvals, key: (d) => [d.map((e) => [e.at, e.text]), Math.floor(Date.now() / 6e4)],
    styles: {
      classic: { name: "List" },
      next: { name: "Next up", draw: next },
      tiles: { name: "Tiles", draw: tiles },
      line: { name: "Timeline", draw: line },
    },
  };
})();
