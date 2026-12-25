// Clusters : changer de campus. Lit la page du campus choisi, ouvre ses étages, ou dit pourquoi il n'y a rien à voir.
(() => {
  const C = I42.clusters;
  if (!C) return;
  const { el } = I42.dom;
  const { CAMPUSES, state, remember, recall } = C;
  const FLOOR = "i42-floor"; // dernier étage ouvert, par campus
  const maps = new Map(); // campus -> ses étages, déjà lus
  const floorKey = () => (state.choice ? `${FLOOR}-${state.choice}` : FLOOR);

  // Étages écrits dans une page de clusters, avec leurs onglets.
  function findFloors(host) {
    return [...host.querySelectorAll(".map-container[data-image]")].map((box) => {
      const entry = { name: box.dataset.floor || "Map", url: box.dataset.image, count: el("span", "", "") };
      entry.tab = el("button", "", [entry.name, entry.count]);
      entry.tab.type = "button";
      entry.tab.setAttribute("role", "tab");
      entry.tab.addEventListener("click", () => { remember(floorKey(), entry.name); C.openFloor(entry); });
      return entry;
    });
  }

  // Lit la page d'un autre campus. [] : ce campus n'a pas de plan ; une erreur : pas de réponse.
  async function readCampus(id) {
    const answer = await fetch(`/campus/${id}/clusters`, { credentials: "include", headers: { Accept: "text/html" } });
    if (answer.status === 403 || answer.status === 404) return [];
    if (!answer.ok) throw 0;
    const host = new DOMParser().parseFromString(await answer.text(), "text/html").querySelector("#cluster-map");
    return host?.dataset.campusId === id ? findFloors(host) : []; // un autre campus que celui demandé ne compte pas
  }

  function choose(id) {
    state.choice = id;
    state.turn++;
    state.loading = null;
    state.broken = false;
    state.updated = 0;
    state.hash = null;
    C.recallPeople();
    state.ui.pick.value = id;
    openCampus(200); // au clavier, on peut passer plusieurs campus d'affilée : seul le dernier est demandé
  }

  function openCampus(delay = 0) {
    const mine = state.turn;
    const list = maps.get(state.choice);
    state.trouble = "";
    if (list) {
      if (delay) C.load();
      return openFloors(list);
    }
    blank(`Loading the ${CAMPUSES[state.choice]} map…`);
    setTimeout(() => {
      if (mine !== state.turn) return;
      C.load();
      const id = state.choice;
      readCampus(id).then((found) => {
        if (found.length) maps.set(id, found);
        else C.rememberNoMap(id);
        if (mine !== state.turn) return;
        if (found.length) return openFloors(found);
        state.trouble = "none";
        C.rememberChoice("");
        blank(`${CAMPUSES[id]} has no cluster map on the intra.`);
      }).catch(() => {
        if (mine !== state.turn) return;
        state.trouble = "silent";
        const again = el("button", "", "Try again");
        again.type = "button";
        again.addEventListener("click", () => { state.ui.pick.focus(); choose(id); });
        blank(`${CAMPUSES[id]} did not answer.`, again);
      });
    }, delay);
  }

  // Le cadre garde sa place, sans plan.
  function blank(message, button) {
    const { ui, trouble } = state;
    C.hideCard();
    C.stopGlide();
    state.floors = [];
    state.floor = null;
    ui.tabs.replaceChildren();
    ui.tabs.classList.toggle("i42-none", Boolean(trouble));
    ui.zones.hidden = true;
    const note = el("div", "i42-map-note", [el("p", "", message), ...(button ? [button] : [])]);
    if (trouble) note.setAttribute("role", "alert");
    ui.stage.replaceChildren(note);
    C.showPeople();
  }

  function openFloors(list) {
    const { ui } = state;
    state.floors = list;
    ui.tabs.classList.remove("i42-none");
    ui.tabs.replaceChildren(...list.map((entry) => entry.tab));
    for (const entry of list) if (entry.failed) entry.failed = entry.reading = null; // on retente
    const saved = recall(floorKey());
    C.openFloor(list.find((f) => f.name === saved) ?? list[0]);
    for (const entry of list) {
      entry.reading ??= C.readFloor(entry)
        .catch(() => { entry.failed = true; })
        .then(() => { if (state.floor === entry) C.openFloor(entry); else C.showPeople(); });
    }
  }

  Object.assign(C, { maps, findFloors, choose, openCampus });
})();
