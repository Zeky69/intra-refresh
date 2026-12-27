// Clusters : assemble la carte dans la page, la tient à jour et démarre le tout.
(() => {
  const C = I42.clusters;
  if (!C) return;
  const { el } = I42.dom;
  const { CAMPUSES, state, withoutMap, load, choose, smoothZoom, fit, hover, showCard, hideCard } = C;
  const root = document.documentElement;
  const POLL = 6e4;

  // ---------- Assemblage ----------
  function button(label, content, action) {
    const node = I42.dom.button("", content, action, label);
    node.title = label;
    return node;
  }

  function buildTabs() {
    const tabs = el("div", "i42-floors", "");
    tabs.setAttribute("role", "tablist");
    tabs.addEventListener("keydown", (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      const { floors, floor } = state;
      const next = floors[(floors.indexOf(floor) + step + floors.length) % floors.length];
      next.tab.click();
      next.tab.focus();
    });
    return tabs;
  }

  function buildFrame(ui) {
    ui.out = button("Zoom out", "−", () => smoothZoom(1 / 1.6));
    ui.in = button("Zoom in", "+", () => smoothZoom(1.6));
    const reset = button("Back to the main rows", "Reset", () => fit());
    const frame = el("div", "i42-frame", [ui.stage, el("div", "i42-zoom", [ui.out, ui.percent, ui.in, reset])]);
    frame.tabIndex = 0;
    frame.setAttribute("role", "group");
    frame.setAttribute("aria-label", "Cluster map. Scroll to zoom, drag to move.");
    return frame;
  }

  function buildZones() {
    const zones = el("div", "i42-zones", "");
    zones.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse") hover(e.target.closest(".i42-face")); });
    zones.addEventListener("pointerleave", () => hover(null));
    zones.addEventListener("focusin", (e) => {
      const face = e.target.closest(".i42-face");
      if (face?.matches(":focus-visible")) showCard(face);
    });
    zones.addEventListener("focusout", hideCard);
    return zones;
  }

  function fillPick(pick) {
    const { homeId, choice } = state;
    const off = withoutMap();
    const option = (value, name) => { const node = el("option", "", name); node.value = value; return node; };
    pick.append(option("", CAMPUSES[homeId] ?? "Your campus"), ...Object.entries(CAMPUSES)
      .filter(([id]) => id !== homeId && (id === choice || !off[id]))
      .sort((a, b) => a[1].localeCompare(b[1], "en")).map(([id, name]) => option(id, name)));
    pick.value = choice;
    pick.addEventListener("change", () => {
      // Sans ça, le lien vers ta place reviendrait au rechargement.
      if (location.hash) history.replaceState(history.state, "", location.pathname + location.search);
      C.rememberChoice(pick.value);
      choose(pick.value);
    });
  }

  function build(host) {
    const list = C.findFloors(host);
    if (!list.length) return false;
    state.homeId = host.dataset.campusId ?? "";
    if (state.choice && state.choice === state.homeId) { // le campus gardé est devenu le tien
      state.choice = "";
      C.recallPeople();
      load();
    }
    C.maps.set("", list);
    const ui = {
      tabs: buildTabs(),
      pick: el("select", "", ""),
      status: el("p", "i42-map-status", ""),
      stage: el("div", "i42-stage", ""),
      percent: el("span", "", "100%"),
    };
    ui.frame = buildFrame(ui);
    ui.zones = buildZones();
    const campus = el("label", "i42-campus", [el("span", "", "Campus"), ui.pick]);
    const head = el("div", "i42-map-head", [el("div", "i42-map-choice", [campus, ui.tabs]), ui.status]);
    ui.map = el("div", "i42-map", [head, ui.frame, ui.zones]);
    state.ui = ui;
    host.append(ui.map);
    C.listen(ui.frame);
    new ResizeObserver(C.draw).observe(ui.frame);
    fillPick(ui.pick);
    C.openCampus();
    return true;
  }

  // ---------- Démarrage ----------
  let started = false;
  function start() {
    if (started || !root.classList.contains("i42")) return;
    started = true;
    if (!state.choice) load(); // tout de suite, sans attendre les scripts du site
    // Le script du site, plus bas dans la page, n'a pas besoin d'avoir tourné : il suffit que tous les étages soient écrits.
    const ready = () => {
      const host = document.querySelector("#cluster-map");
      return Boolean(host && (host.nextSibling || document.readyState !== "loading") && build(host));
    };
    if (!ready()) {
      const wait = new MutationObserver(() => { if (ready()) wait.disconnect(); });
      wait.observe(root, { childList: true, subtree: true });
      // Rien ne change forcément après la dernière ligne de la page : sa fin est un signal à part, sinon la carte peut ne jamais venir.
      document.addEventListener("DOMContentLoaded", () => { if (!state.ui && ready()) wait.disconnect(); });
      addEventListener("load", () => setTimeout(() => wait.disconnect(), 5000));
    }
    const refresh = (age) => {
      if (document.hidden || !root.classList.contains("i42") || state.trouble) return;
      if (Date.now() - state.updated > age) load();
    };
    setInterval(() => refresh(POLL - 1000), POLL);
    document.addEventListener("visibilitychange", () => refresh(POLL / 2));
    addEventListener("hashchange", () => {
      if (state.ui && state.choice && location.hash.length > 1) choose("");
      C.goToHash();
    });
    addEventListener("scroll", hideCard, { passive: true });
  }
  start();
  new MutationObserver(start).observe(root, { attributes: true, attributeFilter: ["class"] });
})();
