// Holy Graph : la barre du haut, le cadre et le panneau, posés à la place du graphe d'origine.
(() => {
  const G = I42.graph;
  if (!G) return;
  const { el } = I42.dom;
  const S = G.state;
  const { VERSIONS, faceOf, smoothZoom, fit, fitAll, draw, filter, nextFound, hideCard, hover, listen, listenCards, tab, show, open, dress, toggle } = G;
  const OLD = "#graph_cursus, #graph_cursus_versions, .graph-elem, #graph_description, #graph_help, .graph-legend"; // réglages du graphe d'origine

  function build(canvas) {
    const ui = S.ui = {
      stage: el("div", "i42-stage"), percent: el("span", "", "100%"),
      status: el("p", "i42-map-status", null, { role: "status" }),
      cursus: el("div", "i42-floors", null, { role: "tablist", "aria-label": "Cursus" }),
      states: el("div", "i42-floors i42-graph-states", null, { role: "group", "aria-label": "Status" }),
      loose: el("div", "i42-loose"),
    };
    buildFrame(ui);
    const left = buildPicks(ui);
    buildSearch(ui);
    ui.panel = el("aside", "i42-graph-panel", null, { "aria-label": "Customize graph", id: "i42-graph-panel" });
    ui.panel.hidden = true;
    ui.panel.addEventListener("keydown", (e) => { if (e.key === "Escape") toggle(false); });
    ui.tune = el("button", "i42-graph-tune", "Customize graph", { type: "button", "aria-expanded": "false", "aria-controls": "i42-graph-panel" });
    ui.tune.addEventListener("click", () => toggle(ui.panel.hidden));
    ui.box = el("section", "i42-map i42-graph container-inner-item boxed", [
      el("div", "i42-map-head", [el("div", "i42-graph-picks", left), el("div", "i42-graph-picks", [ui.search, ui.tune])]),
      el("div", "i42-map-head", [ui.states, ui.status]),
      el("div", "i42-graph-view", [ui.frame, ui.panel]), ui.loose,
    ], { "aria-label": "Holy Graph" });
    // Les raccourcis du graphe d'origine (s, c, h…) écoutent toute la page : ils ne doivent pas gêner la frappe ici.
    for (const type of ["keydown", "keypress", "keyup"]) ui.box.addEventListener(type, (e) => e.stopPropagation());

    canvas.before(ui.box);
    document.fonts.load(faceOf(getComputedStyle(ui.frame).fontFamily)).catch(() => {}); // prête avant le premier dessin
    for (const node of [canvas, ...document.querySelectorAll(OLD)]) (node.closest(".twitter-typeahead") ?? node).classList.add("i42-graph-old");
    canvas.parentElement.classList.add("i42-graph-host");
    listen(ui.frame);
    listenCards(ui.frame);
    listenCards(ui.loose);
    ui.loose.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse") hover(e.target.closest("a")); });
    ui.loose.addEventListener("pointerleave", () => hover(null));
    new ResizeObserver(() => { if (S.early) fit(false); draw(); }).observe(ui.frame);
    dress();
  }

  function buildFrame(ui) {
    const button = (label, content, action) => {
      const node = el("button", "", content, { type: "button", "aria-label": label, title: label });
      node.addEventListener("click", action);
      return node;
    };
    ui.out = button("Zoom out", "−", () => smoothZoom(1 / 1.6));
    ui.in = button("Zoom in", "+", () => smoothZoom(1.6));
    ui.home = button("Back to the first view", "Reset", () => fit());
    ui.all = button("Show every project", "Everything", fitAll);
    ui.zoomer = el("div", "i42-zoom", [ui.out, ui.percent, ui.in, ui.home, ui.all]);
    ui.frame = el("div", "i42-frame", [ui.stage, ui.zoomer], {
      tabindex: "0", role: "group", "aria-label": "Holy Graph. Scroll to zoom, drag to move, arrow keys to look around.",
    });
  }

  // Cursus (des onglets, ou une liste s'il y en a beaucoup), version du tronc commun, thème.
  function buildPicks(ui) {
    const { cursus, layers } = S;
    const left = [];
    if (cursus.length > 1 && cursus.length <= 4) {
      ui.cursus.append(...cursus.map(([id, name]) => {
        const node = tab(id, name, null, () => open(id));
        node.setAttribute("role", "tab");
        return node;
      }));
      ui.cursus.addEventListener("keydown", (e) => {
        const move = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        const all = [...ui.cursus.children];
        const next = move && all[(all.indexOf(document.activeElement) + move + all.length) % all.length];
        if (next) { next.click(); next.focus(); }
      });
      left.push(ui.cursus);
    } else if (cursus.length > 4) {
      ui.pick = el("select", "form-control", cursus.map(([id, name]) => el("option", "", name, { value: id })), { "aria-label": "Cursus" });
      ui.pick.addEventListener("change", () => open(ui.pick.value));
      left.push(ui.pick);
    }
    ui.version = el("select", "form-control", VERSIONS.map(([key, name]) => el("option", "", name, { value: key })), { "aria-label": "Common core version" });
    ui.version.addEventListener("change", () => { S.version = ui.version.value; if (S.plan?.raw) show(S.plan.raw); });
    left.push(ui.version);
    if (layers.length) {
      const topics = [el("option", "", "All topics", { value: "" }), ...layers.map(([name]) => el("option", "", name, { value: name }))];
      const select = el("select", "form-control", topics, { "aria-label": "Topic" });
      select.addEventListener("change", () => { S.layer = select.value; filter(); });
      left.push(select);
    }
    return left;
  }

  function buildSearch(ui) {
    const search = ui.search = el("input", "form-control", null, {
      type: "search", placeholder: "Find a project", "aria-label": "Find a project", autocomplete: "off", spellcheck: "false",
    });
    search.addEventListener("input", () => { hideCard(); filter(); });
    search.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); nextFound(e.shiftKey); }
      else if (e.key === "Escape") { if (search.value) { search.value = ""; hideCard(); filter(); } else search.blur(); }
    });
  }

  Object.assign(G, { build });
})();
