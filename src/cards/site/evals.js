// Carte « Evaluations » : les évaluations prévues, à donner ou à recevoir.
(() => {
  const I42 = globalThis.I42;
  const { h, link, image, empty, proxy, HOME, block, boxed } = I42.kit;
  const { readEvals } = I42.cardData;
  const { DAY, part, day, clock, minutesLate, dueText, dayTitle, byDay } = I42.cardMath;
  const soon = (e) => (e.about ? e.about[0].toUpperCase() + e.about.slice(1) : ""); // la v3 ne dit parfois que « in about 3 hours »
  const none = () => [empty("No evaluation scheduled")];

  // Le texte du site, avec ses liens, et un de plus sur le projet.
  const evalText = (item) => h("div", "v-eval", I42.evals.linkProject(item.body.cloneNode(true), item.said).childNodes);
  // Suivi de copies de ses boutons.
  function evalBody(item) {
    const copy = evalText(item);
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
        h("div", `v-big${stateOf(first)}`, first.at ? dueText(first.at) : soon(first) || "Next"),
        evalBody(first),
        h("p", "v-sub", first.at ? `${dayTitle(first.at)} at ${clock(first.at)}` : ""),
      ]),
      ...(others.length
        ? [h("div", "v-more", others.map((e) => h("div", "", [h("span", "v-when", when(e)), evalBody(e)])))]
        : []),
    ];
  }
  const tiles = (d) => (d.length ? [h("div", "v-tiles", d.map((e) => h("div", "", [
    h("strong", "", e.at ? clock(e.at) : soon(e) || "Soon"),
    h("span", "", e.at ? dayTitle(e.at) : ""),
    evalBody(e),
  ])))] : none());
  const line = (d) => (d.length ? byDay(d).map(([at, list]) => h("div", "v-day", [
    h("strong", "", at ? dayTitle(at) : "To plan"),
    ...list.map((e) => h("div", "v-point", [h("span", "v-when", e.at ? clock(e.at) : soon(e)), evalBody(e)])),
  ])) : none());

  // ---------- Variantes de la ligne ----------
  // Les mêmes morceaux dans chacune : le projet (toute la ligne l'ouvre), la personne, l'heure, le temps restant, les boutons du site.
  const isLate = (e) => Boolean(e.at) && minutesLate(e.at) > 0;
  const stateOf = (e) => (isLate(e) ? " late" : e.at && e.at - Date.now() < 36e5 ? " near" : "");
  const when = (e) => (e.at ? `${I42.evals.shortDay(e.at)} at ${clock(e.at)}` : "");
  const at = (e) => when(e).replace(/^To/, "to"); // au milieu d'une phrase
  const project = (e) => link(e.said.href, "v-ev-name", e.said.project);
  // Une copie du lien du site, réduite au login : elle garde la bulle de la personne.
  function person({ link: original, login }) {
    if (!original) return h("b", "", login);
    const copy = original.cloneNode(false);
    copy.textContent = login;
    return copy;
  }
  // « pgalet evaluates you », « You evaluate pgalet ».
  function role(e) {
    const by = I42.evals.who(e.body);
    if (e.said.mine) return by.login ? [person(by), " evaluates you"] : ["You are evaluated"];
    return by.login ? ["You evaluate ", person(by)] : ["You evaluate"];
  }
  // Phrase que l'extension ne sait pas lire : celle du site, telle quelle.
  const row = (e, content, { lead = [], foot = [] } = {}) => h("div", `v-ev${stateOf(e)}`, [
    ...lead,
    h("div", "v-ev-what", e.said ? content(e) : [evalText(e), h("span", "", when(e))]),
    h("div", "v-ev-side", [
      h("span", "v-ev-in", e.at ? dueText(e.at) : soon(e)),
      ...(e.actions.length ? [h("div", "v-actions", e.actions.map(proxy))] : []),
    ]),
    ...foot,
  ]);
  const rows = (draw) => (d) => (d.length ? [h("div", "v-evs", d.map(draw))] : none());

  const compact = rows((e) => row(e, () => [project(e), h("span", "", [...role(e), e.at ? `, ${at(e)}` : ""])]));

  const faces = rows((e) => {
    const by = I42.evals.who(e.body);
    I42.evals.askPhoto(by);
    return row(e, () => [project(e), h("span", "", role(e)), h("span", "", when(e))], { lead: [image(by.photo, "v-ev-face", by.login || "?")] });
  });

  // La barre se remplit pendant les 24 heures qui précèdent l'évaluation ; pleine, c'est l'heure.
  const countdown = rows((e) => {
    const fill = h("i", "");
    fill.style.width = `${e.at ? part(100 - ((e.at - Date.now()) / DAY) * 100) : 0}%`;
    return row(e, () => [project(e), h("span", "", [...role(e), e.at ? `, ${at(e)}` : ""])], { foot: [h("div", "v-ev-bar", [fill])] });
  });

  function roles(d) {
    if (!d.length) return none();
    const groups = [["You evaluate", d.filter((e) => e.said && !e.said.mine)], ["You are evaluated", d.filter((e) => e.said?.mine)], ["Other", d.filter((e) => !e.said)]];
    return groups.filter(([, list]) => list.length).map(([title, list]) => h("div", "v-ev-group", [
      h("strong", "", title),
      h("div", "v-evs", list.map((e) => row(e, () => {
        const by = I42.evals.who(e.body);
        return [project(e), h("span", "", [...(by.login ? [...(e.said.mine ? ["by "] : []), person(by), ", "] : []), by.login ? at(e) : when(e)])];
      }))),
    ]));
  }

  const SAMPLE = [
    ["You will evaluate mleroy on ft_printf", 0.6],
    ["You will be evaluated on Agent Smith", 26],
    ["You will evaluate tnguyen on Libft", 50],
  ];
  const sample = () => SAMPLE.map(([line, hours]) => {
    const body = h("div", "", line);
    return { at: Math.round((Date.now() + hours * 36e5) / 9e5) * 9e5, body, text: line, said: I42.evals.read(body), actions: [] };
  });

  I42.CARDS.evals = {
    name: "Evaluations", pages: HOME, min: [6, 9], grow: true,
    find: block("evals"), mount: boxed, sample,
    // « In 12 min » change avec le temps : la vue est refaite chaque minute.
    read: readEvals, key: (d) => [d.map((e) => [e.at, e.text, e.said?.href, I42.evals.who(e.body).photo]), Math.floor(Date.now() / 6e4)],
    styles: {
      classic: { name: "List" },
      compact: { name: "Compact", draw: compact },
      faces: { name: "Faces", draw: faces },
      countdown: { name: "Countdown", draw: countdown },
      roles: { name: "By role", draw: roles },
      next: { name: "Next up", draw: next },
      tiles: { name: "Tiles", draw: tiles },
      line: { name: "Timeline", draw: line },
    },
  };
})();
