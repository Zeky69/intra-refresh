// Pages de coalition : les trois pages faites de textes et de tableaux. La quatrième, « Compare », est dans compare.js.
// Chaque fonction reçoit ce que read.js a lu et rend le contenu de la page.
(() => {
  const C = I42.coalitions;
  const { el } = I42.dom;
  const { number, parseDate, showDate } = I42.format;
  const { card, tinted } = C;

  const listUrl = (at) => `/blocs/${at.bloc}/coalitions`;
  const compareUrl = (at) => `/blocs/${at.bloc}/scores`;
  const head = (title, note, links) => el("header", "i42-co-head", [
    ...(title ? [el("div", "", [el("h1", "", title), ...(note ? [el("p", "", note)] : [])])] : []), C.nav(links),
  ]);

  // ---------- Toutes les coalitions ----------
  function row(coalition) {
    const { name, href, rank, score, bonus, share, gap, facts, color } = coalition;
    return tinted(card("li", "i42-co-row", [
      C.banner(coalition, [
        el("small", "", C.place(rank)),
        el("h2", "", [el("a", "", name, { href })]),
        C.mine(color) && el("span", "i42-co-mine", "Your coalition"),
      ]),
      el("div", "i42-co-score", [
        el("p", "", ["Score", ...(bonus ? [el("span", "", bonus)] : [])]),
        el("strong", "", number(score)), C.bar(share), el("p", "", gap),
      ]),
      el("dl", "i42-co-facts", facts.map(C.fact)),
    ]), color);
  }
  function list({ end, coalitions }, at) {
    const note = end ? `${C.ending(end.day)}, ${showDate(`${end.day}T12:00`)}` : "";
    return [
      head("Coalitions", note, [["All coalitions", listUrl(at), true], ["Compare", compareUrl(at)]]),
      el("ol", "i42-co-list", C.ranking(coalitions).map(row)),
    ];
  }

  // ---------- Une coalition ----------
  function top({ title, people }) {
    const best = Math.max(1, ...people.map(({ score }) => score));
    const me = I42.myLogin();
    return card("section", "i42-co-top", [
      el("h2", "", title),
      people.length ? el("ol", "", people.map((p, i) => el("li", me && p.login === me ? "me" : "", [
        el("span", "i42-co-rank", String(i + 1)), C.face(p.photo),
        el("div", "", [el("a", "", p.name, { href: p.href }), el("small", "", p.login)]),
        C.bar(Math.max(0, p.score) / best), el("b", "", number(p.score)),
      ]))) : el("p", "i42-co-none", "No points yet."),
    ]);
  }
  function one(data, at) {
    const all = data.links.find(({ href }) => /\/coalitions\/[^/]+\/scores$/.test(href));
    return [
      head("", "", [["All coalitions", listUrl(at)], [data.name, location.pathname, true], ...data.links.map(({ name, href }) => [name, href])]),
      card("section", "i42-co-hero", [
        C.banner(data, [el("h1", "", data.name), C.mine(data.color) && el("span", "i42-co-mine", "Your coalition")]),
        el("dl", "i42-co-facts", data.facts.map(C.fact)),
      ]),
      ...(data.tops.length ? [el("div", "i42-co-tops", data.tops.map(top))] : []),
      card("section", "i42-co-points-card", [
        el("header", "", [el("h2", "", data.title), ...(all ? [el("a", "", all.name, { href: all.href })] : [])]),
        data.rows.length ? C.table(data.rows) : el("p", "i42-co-none", "No points yet."),
      ]),
    ];
  }

  // ---------- Tous les points d'une coalition ----------
  function search({ name, value, hint }) {
    return el("form", "i42-co-search", [
      el("input", "form-control", null, { type: "search", name, value, placeholder: hint, "aria-label": hint }),
      el("button", "btn btn-primary", "Search", { type: "submit" }),
    ], { method: "get", action: location.pathname, role: "search" });
  }
  function pager({ range, total, previous, next }) {
    const step = (name, href, rel) => (href ? el("a", "btn btn-default", name, { href, rel }) : el("span", "btn btn-default off", name, { "aria-disabled": "true" }));
    return el("footer", "i42-co-pager", [el("p", "", [el("b", "", range.replace(/\s*-\s*/, " to ")), ` of ${total}`]), ...(previous || next ? [step("Previous", previous, "prev"), step("Next", next, "next")] : [])]);
  }
  function scores(data, at) {
    const period = data.period.map(parseDate);
    const note = period.length === 2 && period.every(Boolean) ? `${showDate(period[0])} to ${showDate(period[1])}` : data.period.join(" to ");
    return [
      head("", "", [["All coalitions", listUrl(at)], [data.name, data.href], ["All scores", location.pathname, true], ["Compare", compareUrl(at)]]),
      card("section", "i42-co-points-card", [
        el("header", "i42-co-title", [
          C.flag(data, "small"), el("div", "", [el("h1", "", ["Scores for ", el("a", "", data.name, { href: data.href })]), el("p", "", note)]), search(data.search),
        ]),
        ...(data.rows.length ? [C.table(data.rows), pager(data)]
          : [el("p", "i42-co-none", data.search.value ? [`Nothing matches “${data.search.value}”. `, el("a", "", "Show all scores", { href: location.pathname })] : "No points yet.")]),
      ]),
    ];
  }

  Object.assign(C, { head, listUrl, compareUrl, pages: { list, one, scores } });
})();
