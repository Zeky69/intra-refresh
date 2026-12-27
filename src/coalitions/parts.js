// Pages de coalition : les morceaux communs aux quatre pages. Drapeau, image, personne, barre, tableau des points.
(() => {
  const C = I42.coalitions;
  const { el, svg } = I42.dom;
  const { number } = I42.format;
  // L'image que 42 donne à toute coalition qui n'a pas la sienne : on la teinte, sinon trois coalitions se ressemblent.
  const COMMON_COVER = /background_login-a4e0666f/;
  const FLAG = "M0 0H68V76Q68 79.5 65 81.6L37.6 101.6Q34 104 30.4 101.6L3 81.6Q0 79.5 0 76Z"; // le fanion de l'intra, coins adoucis

  // Deux écritures d'une même couleur : « #20A39E » et « rgb(32, 163, 158) ».
  function rgb(color) {
    const node = el("i");
    node.style.color = color;
    return node.style.color;
  }
  const mine = (color) => Boolean(I42.state.coalition) && rgb(color) === rgb(I42.state.coalition);

  // Un bloc aux couleurs d'une coalition : --i-accent y est calculé depuis cette couleur (styles/pages/coalitions.css).
  function tinted(node, color) {
    node.dataset.i42Tone = "";
    node.style.setProperty("--i-seed", rgb(color));
    return node;
  }
  const card = (tag, className, content, attributes) => el(tag, `i42-co-card container-inner-item boxed ${className}`, content.filter(Boolean), attributes);

  function flag({ icon }, className = "") {
    const picture = icon?.cloneNode(true);
    for (const node of picture ? [picture, ...picture.querySelectorAll("[id]")] : []) node.removeAttribute("id");
    picture?.removeAttribute("class");
    picture?.removeAttribute("style");
    return el("span", `i42-co-flag ${className}`, [
      svg("svg", { viewBox: "0 0 68 104", "aria-hidden": "true" }, [svg("path", { d: FLAG })]), ...(picture ? [picture] : []),
    ], { "aria-hidden": "true" });
  }
  // L'image de la coalition, son fanion accroché en haut, et ce qu'on écrit dessus.
  function banner(coalition, content, className = "") {
    const cover = el("div", "i42-co-cover");
    if (coalition.cover) {
      cover.style.backgroundImage = coalition.cover;
      cover.classList.toggle("tint", COMMON_COVER.test(coalition.cover));
    }
    return el("div", `i42-co-banner ${className}`, [cover, flag(coalition), el("div", "i42-co-name", content.filter(Boolean))]);
  }

  function face(photo) {
    const node = el("span", "i42-co-face", "", { "aria-hidden": "true" });
    if (photo) node.style.backgroundImage = photo;
    return node;
  }
  // « Master », « My rank », « Manual points given »… : une personne ou une valeur, selon ce que le site donne.
  function fact({ title, person, value }) {
    const amount = C.amount(value);
    return el("div", person ? "i42-co-fact who" : "i42-co-fact", [
      ...(person ? [face(person.photo)] : []),
      el("dt", "", title),
      el("dd", "", person ? [el("a", "", person.login, { href: person.href })] : amount === null ? value : number(amount)),
    ]);
  }
  const bar = (share) => {
    const fill = el("i");
    fill.style.width = `${Math.max(share > 0 ? 1.5 : 0, share * 100).toFixed(2)}%`;
    return el("div", "i42-co-bar", [fill], { "aria-hidden": "true" });
  };

  // links : [nom, adresse, est-ce la page ouverte ?]
  const nav = (links) => el("nav", "i42-co-nav", links.map(([name, href, here]) => el("a", "", name, { href, ...(here && { "aria-current": "page" }) })), { "aria-label": "Coalitions" });

  // ---------- Tableau des points ----------
  function pointRow(row) {
    const me = I42.myLogin();
    const who = row.href ? el("a", "", row.login, { href: row.href }) : el("span", "", row.hidden ? "Hidden" : row.login, row.hidden ? { title: row.hidden } : {});
    return el("tr", me && row.login === me ? "me" : "", [
      el("td", "i42-co-when", [el("time", "", row.time, { datetime: `${row.day}T${row.time}`, title: row.full })]),
      el("td", "i42-co-who", [who]),
      el("td", "i42-co-why", row.reason),
      el("td", `i42-co-points ${row.score < 0 ? "bad" : "good"}`, C.signed(row.score)),
    ]);
  }
  // Un groupe par jour : la date n'est écrite qu'une fois, et l'heure se lit sans survoler.
  const table = (rows) => el("table", "i42-co-table", [
    el("thead", "", [el("tr", "", ["Time", "User", "Reason", "Score"].map((name) => el("th", "", name, { scope: "col" })))]),
    ...C.byDay(rows).map(({ day, rows: list }) => el("tbody", "", [
      el("tr", "i42-co-day", [el("th", "", C.dayName(day), { colspan: 4, scope: "rowgroup" })]), ...list.map(pointRow),
    ])),
  ]);

  Object.assign(C, { rgb, mine, tinted, card, flag, banner, face, fact, bar, nav, table });
})();
