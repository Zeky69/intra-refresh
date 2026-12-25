// Holy Graph : recherche et filtres (état, thème). Rien ne disparaît : ce qui ne correspond pas s'efface à moitié.
(() => {
  const G = I42.graph;
  if (!G) return;
  const S = G.state;
  const { goTo, showCard } = G;
  const simple = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  let found = [];
  let step = -1;
  function filter() {
    const { ui, plan, status } = S;
    if (!plan) return;
    const words = simple(ui.search.value.trim()).split(/\s+/).filter(Boolean);
    const inside = S.layers.find(([name]) => name === S.layer)?.[1];
    const fits = (p) => (!status || p.state === status) && (!inside || inside.has(p.project))
      && words.every((word) => simple(`${p.name} ${p.slug}`).includes(word));
    const active = Boolean(words.length || status || inside);
    found = [];
    for (const spot of plan.spots) {
      const ok = active && [spot.p, ...spot.others].some(fits);
      spot.node.classList.toggle("i42-off", active && !ok);
      if (ok) found.push(spot);
    }
    for (const node of ui.loose.querySelectorAll("a")) node.hidden = active && !fits(node.spot.p);
    const loose = [...ui.loose.querySelectorAll("a")].filter((node) => !node.hidden).length;
    ui.loose.hidden = !loose;
    plan.svg?.classList.toggle("i42-sorting", active);
    // Le plus proche du nom cherché d'abord.
    const typed = words.join(" ");
    const later = (spot) => Number(!simple(spot.p.name).startsWith(typed));
    if (typed) found.sort((a, b) => later(a) - later(b) || a.p.name.length - b.p.name.length);
    step = -1;
    ui.status.textContent = summary(active, active ? plan.list.filter(fits).length : 0, words.length && found.length);
    for (const tab of ui.states.children) tab.setAttribute("aria-pressed", String(tab.dataset.key === status));
  }
  function summary(active, total, enter) {
    if (active) return total ? `${total} project${total === 1 ? "" : "s"}${enter ? ". Press Enter to go to it." : ""}` : "No project matches.";
    if (S.stale) return "Couldn't refresh. This is the last saved graph.";
    const { list } = S.plan;
    return `${list.filter((p) => p.state === "done").length} of ${list.length} done`;
  }
  function nextFound(back) {
    if (!found.length) return;
    step = (step + (back ? -1 : 1) + found.length) % found.length;
    goTo(found[step]);
    showCard(found[step].node);
  }

  Object.assign(G, { filter, nextFound });
})();
