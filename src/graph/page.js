// Holy Graph : ce que montre la page (attente, graphe d'un cursus, retour au graphe d'origine).
(() => {
  const G = I42.graph;
  if (!G) return;
  const { el, svg: shape } = I42.dom;
  const S = G.state;
  const { STATES, TRUNKS, linkOf, stateOf, arrange, makePlan, hideCard, draw, fit, filter, read, save } = G;

  function tab(key, text, count, pick) {
    const dot = STATES.some(([s]) => s === key) ? [el("i", key)] : [];
    const node = el("button", "", [...dot, text, ...(count === null ? [] : [el("span", "", String(count))])], { type: "button", "data-key": key });
    node.addEventListener("click", pick);
    return node;
  }

  function show(raw) {
    hideCard();
    const { ui } = S;
    const { list, rings, version: shown } = arrange(raw, { cursus: S.store.picked, version: S.version, quest: S.quest });
    const of = `${S.store.picked} ${shown}`;
    const first = !S.plan?.svg || S.plan.of !== of;
    const plan = S.plan = { ...makePlan(list, rings), of, raw };
    if (!ui.panel.hidden) G.fillPanel();
    ui.version.hidden = !shown;
    if (shown) ui.version.value = shown;
    ui.stage.replaceChildren(plan.svg ?? el("p", "i42-map-note", "No project has a place on this graph."));
    ui.stage.removeAttribute("aria-busy");
    ui.zoomer.hidden = !plan.svg;
    ui.all.hidden = !plan.core;
    ui.home.textContent = plan.core ? "Common core" : "Reset";
    showLoose(plan.loose);
    showStates(list);
    filter();
    if (first) fit(false); else draw();
  }
  // Projets que le site ne place nulle part sur le graphe : listés dessous.
  function showLoose(all) {
    const order = (p) => { const i = STATES.findIndex(([key]) => key === p.state); return i < 0 ? 9 : i; };
    const loose = [...all].sort((a, b) => order(a) - order(b) || a.name.localeCompare(b.name, "en", { numeric: true }));
    S.ui.loose.replaceChildren(el("span", "", "Not placed on the graph"), ...loose.map((p) => {
      const node = el("a", "", [el("i", stateOf(p)), p.name], { href: linkOf(p) });
      node.spot = { p, others: [] };
      return node;
    }));
  }
  // Un onglet par état présent dans ce cursus. Le même bouton remet tout.
  function showStates(list) {
    const has = STATES.filter(([key]) => list.some((p) => p.state === key));
    if (!has.some(([key]) => key === S.status)) S.status = "";
    const pick = (key) => () => { S.status = S.status === key ? "" : key; filter(); };
    S.ui.states.replaceChildren(
      tab("", "All", null, pick("")),
      ...has.map(([key, text]) => tab(key, text, list.filter((p) => p.state === key).length, pick(key))),
    );
    S.ui.states.hidden = false;
  }

  function wait() {
    const { ui } = S;
    S.plan = null;
    hideCard();
    ui.states.hidden = ui.loose.hidden = ui.zoomer.hidden = true;
    ui.status.textContent = "Loading the projects…";
    ui.stage.setAttribute("aria-busy", "true");
    const dots = [[0, 1], [70, 5], [130, 8], [190, 12]].flatMap(([d, n]) => Array.from({ length: n }, (_, i) => shape("circle", {
      cx: d * Math.cos((i / n) * 6.283 + d), cy: d * Math.sin((i / n) * 6.283 + d), r: 13,
    })));
    ui.stage.replaceChildren(shape("svg", { class: "i42-graph-wait", viewBox: "-230 -230 460 460", "aria-hidden": "true" }, dots));
  }
  // Le graphe d'origine reprend la place, et refait sa taille.
  function giveUp() {
    hideCard();
    document.documentElement.classList.remove("i42-graphing");
    S.ui?.box.remove();
    S.ui = null;
    dispatchEvent(new Event("resize"));
  }

  // La copie gardée d'abord, puis ce que répond le site. Une réponse qui arrive après un autre choix est ignorée.
  let turn = 0;
  async function open(id) {
    const { store, ui } = S;
    const mine = ++turn;
    if (store.picked !== id) S.version = "";
    store.picked = id;
    for (const node of ui.cursus.children) node.setAttribute("aria-selected", String(node.dataset.key === id));
    if (ui.pick) ui.pick.value = id;
    ui.version.hidden = !TRUNKS[id];
    const kept = store.lists[id];
    S.stale = false;
    if (kept) show(kept); else wait();
    try {
      const list = await read(id);
      if (mine !== turn || !S.ui) return;
      if (!list.length) throw 0;
      const changed = JSON.stringify(list) !== JSON.stringify(kept);
      store.lists = Object.fromEntries([...Object.entries(store.lists).filter(([key]) => key !== id).slice(-2), [id, list]]);
      save();
      if (changed || !S.plan) show(list);
    } catch {
      if (mine !== turn || !S.ui) return;
      if (kept) { S.stale = true; filter(); return; }
      giveUp();
    }
  }

  Object.assign(G, { tab, show, wait, open });
})();
