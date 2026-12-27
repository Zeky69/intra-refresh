// Pages de coalition : lecture de ce que le site a écrit. Rien n'est modifié.
// Une information qui manque ou qu'on ne reconnaît pas arrête la lecture (« Unknown ») : la page d'origine reste.
(() => {
  const C = I42.coalitions;
  const { $, $$ } = I42.dom;

  class Unknown extends Error {}
  const text = (node) => (node?.textContent ?? "").replace(/\s+/g, " ").trim();
  function need(value, what) {
    if (value === null || value === undefined || value === "" || value === false) throw new Unknown(what);
    return value;
  }
  const amount = (node, what) => need(C.amount(text(node)), what);
  const picture = (node) => (node?.style.backgroundImage.startsWith("url(") ? node.style.backgroundImage : "");

  // box : le drapeau du site, avec sa couleur et son écusson.
  function flag(box) {
    need(box, "flag");
    return { color: need($(".coalition-flag--flag", box)?.style.fill, "color"), icon: $(".coalition-flag--icon", box) };
  }
  function person(link, photo) {
    return { login: need(link.getAttribute("href").match(/\/users\/([\w-]+)\/?$/)?.[1], "login"), href: link.getAttribute("href"), photo: picture(photo) };
  }
  // Une case « titre, puis une personne ou une valeur » : Score, Master, My rank, Manual points given…
  function fact(box) {
    const title = need(text($("h4", box)), "fact title");
    const link = $('a[href*="/users/"]', box);
    if (link) return { title, person: person(link, $(".bg-image-item", box)) };
    return { title, value: need(text($("h2, #coalition-global-data", box)), "fact value") };
  }

  // Le tableau des points, sur deux pages.
  function points(root) {
    const table = need($("#coalition-scores table", root), "table");
    return $$("tbody > tr", table).map((row) => {
      const [when, who, why, score, arrow, more] = row.cells;
      const date = $("[data-long-date]", when);
      const stamp = need(C.stamp(date?.dataset.longDate), "date");
      need(!text(arrow) && !text(more), "unknown column");
      const link = $('a[href*="/users/"]', who);
      const hidden = $(".icon-hide", who);
      return {
        ...stamp, full: date.dataset.originalTitle || date.title, reason: text(why), score: amount(score, "points"),
        login: link ? text(link) : text(who), href: link?.getAttribute("href") ?? "", hidden: hidden ? hidden.dataset.title || "Hidden" : "",
      };
    });
  }

  // ---------- Les quatre pages ----------
  // Chacune rend ce qu'elle a lu, et « gone » : les blocs du site que notre page remplace. Un bloc inconnu reste donc affiché.
  function list(root) {
    const rows = $$(".coalitions-index-banner", root);
    need(rows.length > 0, "coalitions");
    const end = $(".big-title", root);
    return {
      end: C.stamp($("[data-long-date]", end ?? root)?.dataset.longDate),
      coalitions: rows.map((row) => {
        const side = need($(".coalition-index-bg", row), "side");
        const titles = $$("h4", side);
        const link = need(side.closest("a"), "link");
        return {
          ...flag($(".coalition-flag", side)), cover: picture(side), href: link.getAttribute("href"), name: need(text(titles[0]), "name"),
          score: amount($("h2", side), "score"), bonus: text($("small", titles[1] ?? side)),
          facts: [...need(link.nextElementSibling, "facts").children].map(fact),
        };
      }),
      gone: [end?.closest(".row"), ...rows],
    };
  }

  function one(root) {
    const page = need($("#coalition-page", root), "page");
    const cover = need($("#coalition-cover", page), "cover");
    const scores = need($("#coalition-scores", page), "scores");
    const tops = $$(".container-fluid > .col-sm-6", page);
    const more = $$('a[href$="/scores"]', page); // « All scores / Compare », sous le tableau
    const links = more.map((a) => ({ name: text(a), href: a.getAttribute("href") }));
    return {
      ...flag($(".coalition-flag", cover)), cover: picture(cover), name: need(text($("h3", cover)), "name"),
      facts: [...need($("#global-infos", page), "infos").children].map(fact),
      tops: tops.map((box) => ({
        title: need(text($("h4", box)), "top title"),
        people: $$("#coalition-top-user", box).map((row) => {
          const link = need($("a", row), "person");
          return { ...person(link, $(".user-image", row)), name: text(link), score: amount($(".pull-right", row), "points") };
        }),
      })),
      title: text($("h4", scores.parentElement)) || "Last scores", rows: points(page), links,
      gone: [cover.parentElement, $("hr.coalition-hr", page), tops[0]?.parentElement, scores.parentElement, more[0]?.parentElement],
    };
  }

  function scores(root) {
    const box = need($(".container-item", root), "box");
    const name = need($("h3 a", box), "name");
    const pager = need($$(":scope > .text-center", box).filter((node) => node.localName === "div").at(-1), "pager");
    const link = (rel) => $(`a[rel="${rel}"]`, pager)?.getAttribute("href") ?? "";
    const field = need($('form input[type="search"]', box), "search");
    const [range, total] = $$("b", pager).map(text);
    return {
      ...flag($(".coalition-flag", root)), name: text(name), href: name.getAttribute("href"), period: $$(".title-surline b", box).map(text),
      search: { name: field.name, value: field.getAttribute("value") ?? "", hint: field.placeholder },
      rows: points(box), range: range ?? "", total: total ?? "", previous: link("previous"), next: link("next"),
      gone: [$(".coalition-flag", root), box],
    };
  }

  function compare(root) {
    const graph = need($("#bloc-graph", root), "graph");
    const box = need(graph.closest(".container-item"), "box");
    const flags = $$(".coalition-flag", root);
    return { flags: flags.map(flag), gone: [flags[0]?.parentElement, box] };
  }

  Object.assign(C, { read: { list, one, scores, compare }, Unknown });
})();
