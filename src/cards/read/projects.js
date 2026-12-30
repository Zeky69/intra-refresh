// Cartes : lecture des projets en cours et des notes d'un profil, avec leurs étoiles et leurs essais.
(() => {
  const I42 = globalThis.I42;
  const { $, $$, text } = I42.kit;
  const { stampOf } = I42.cardMath;
  const D = I42.cardData;

  function readProjects(root) {
    const list = $$("a.project-item, .project-item", $(".overflowable-item", root) ?? root).map((item) => {
      const anchor = item.matches("a") ? item : $(".marked-title a", item) ?? $("a", item);
      const status = text($(".status, .pull-right", item));
      const name = text(item).replace(status, "").trim();
      return name ? { name, href: anchor?.href ?? "", status } : null;
    }).filter(Boolean);
    return list.length || $(".overflowable-item", root) ? list : null;
  }

  // Étoiles : ajoutées par Improved Intra 42 sur la note.
  function starsOf(result) {
    const said = parseInt((result?.title || result?.dataset.originalTitle || "").match(/(\d+) outstanding/)?.[1], 10);
    const has = (name) => result?.classList.contains(name);
    return said || (has("icon-star-8") ? 3 : has("icon-2stars") ? 2 : has("icon-star-1") ? 1 : 0);
  }

  // Essais : lignes repliées sous le projet (« Libft #0 », « Libft #1 »).
  // Improved Intra 42 trie les projets : le bloc des essais se retrouve par le nom du projet, sinon juste en dessous.
  function foldsOf(item) {
    const { project, cursus } = item.dataset;
    const ours = (node) =>
      node.classList.contains(project) && ($(".block-item", node)?.dataset.cursus ?? cursus) === cursus;
    const folds = project ? $$(".collapsable", item.closest("#marks")).filter(ours) : [];
    if (folds.length) return folds;
    for (let node = item.nextElementSibling; node && !node.matches(".main-project-item"); node = node.nextElementSibling) {
      folds.push(node);
    }
    return folds;
  }
  function triesOf(item) {
    const list = [];
    for (const node of foldsOf(item)) {
      for (const one of node.matches(".block-item") ? [node] : $$(".block-item", node)) {
        const turn = text($(".marked-title a", one)).match(/#(\d+)$/)?.[1];
        if (turn) list.push([Number(turn), text($(".pull-right", one))]);
      }
    }
    if (!list.length) return [text($(".pull-right", item)) || "–"];
    return list.sort(([a], [b]) => a - b).map(([, mark]) => mark || "–");
  }

  // Une ligne de la liste des notes, telle que la page la montre.
  function readMark(item) {
    const result = $(".pull-right", item);
    const anchor = $(".marked-title a", item);
    const mark = parseInt(text(result), 10);
    return {
      id: anchor?.getAttribute("href").match(/projects_users\/(\d+)/)?.[1] ?? "",
      name: text($(".marked-title", item)), href: anchor?.href ?? "",
      at: stampOf($("[data-long-date]", item)?.dataset.longDate), ago: text($(".project-item-lighteable", item)),
      mark: Number.isNaN(mark) ? null : mark,
      good: result?.classList.contains("text-success") ?? false,
      bad: result?.classList.contains("text-danger") ?? false,
      stars: starsOf(result), tries: triesOf(item),
    };
  }
  function readMarks(root) {
    const list = $$("#marks .main-project-item:not(.hidden)", root).map((item) => D.readMark(item)).filter((p) => p.name);
    if (!list.length) return null;
    if (!I42.onMyProfile()) return list;
    return list.map((p) => ({ ...p, stars: Math.max(p.stars, D.own.stars[p.id] || 0) }));
  }

  Object.assign(D, { readProjects, readMark, readMarks });
})();
