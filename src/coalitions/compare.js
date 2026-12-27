// Page « Compare » : les coalitions côte à côte, puis leur courbe. Les nombres viennent de /blocs/<n>/stats, comme pour le graphique du site.
(() => {
  const C = I42.coalitions;
  const { el } = I42.dom;
  const { number } = I42.format;
  const { card, tinted } = C;
  const SAVED = "intra-refresh-coalitions"; // la dernière courbe lue : la page s'affiche avec elle, puis se met à jour

  function saved(bloc) {
    try {
      const kept = JSON.parse(localStorage.getItem(SAVED));
      return kept?.bloc === bloc && C.history(kept.list) ? kept.list : null;
    } catch { return null; }
  }
  // Demandé dès l'ouverture de la page, avant même que le site l'ait écrite.
  let asked = null;
  const ask = (bloc) => (asked ??= fetch(`/blocs/${encodeURIComponent(bloc)}/stats`, { credentials: "same-origin", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(20000) })
    .then(async (reply) => {
      const list = reply.ok ? C.history(await reply.json()) : null;
      if (!list) throw new C.Unknown("stats");
      try { localStorage.setItem(SAVED, JSON.stringify({ bloc, list })); } catch {}
      return list;
    }));

  function tile(flags, c) {
    return tinted(card("li", "", [
      C.flag(flags.find(({ color }) => C.rgb(color) === C.rgb(c.color)) ?? {}, "small"),
      el("div", "", [el("small", "", C.place(c.rank)), el("h2", "", c.name), el("strong", "", number(c.score)), el("p", "", [el("b", "", C.signed(c.week)), " in the last 7 days"])]),
    ]), c.color);
  }
  const waiting = (flags) => flags.map((flag) => tinted(card("li", "wait", [
    C.flag(flag, "small"), el("div", "", [el("small", "", " "), el("h2", "", " "), el("strong", "", " "), el("p", "", " ")]),
  ]), flag.color));

  // fail : rend la page au site quand rien n'a pu être lu.
  function compare({ flags }, at, fail) {
    const tiles = el("ul", "i42-co-tiles");
    const holder = card("section", "i42-co-history", [el("h2", "", "Score history")]);
    const show = (list) => {
      const ranked = C.ranking(list);
      tiles.replaceChildren(...ranked.map((c) => tile(flags, c)));
      holder.replaceChildren(holder.firstChild, C.chart(ranked));
    };
    const kept = saved(at.bloc);
    if (kept) show(kept);
    else {
      tiles.replaceChildren(...waiting(flags));
      holder.append(el("div", "i42-co-chart wait"));
    }
    ask(at.bloc).then((list) => { if (JSON.stringify(list) !== JSON.stringify(kept)) show(list); }).catch(() => {
      if (!kept) return fail();
      holder.append(el("p", "i42-co-none", "Couldn't refresh. This is the last saved chart."));
    });
    return [C.head("Compare", "", [["All coalitions", C.listUrl(at)], ["Compare", C.compareUrl(at), true]]), tiles, holder];
  }

  C.pages.compare = compare;
  C.ask = ask;
})();
