// Liste des projets (projects.intra.42.fr/#projects) : affichage, recherche, filtres et tri.
// rules.json envoie /projects/list ici. La liste d'origine reste accessible avec « ?page=1 ».
(() => {
  const L = I42.projectList;
  const { el } = I42.dom;
  const { STATES, SORTS, ORDER, stateName, simple, search, state, save, load, failed, fresh } = L;
  const root = document.documentElement;
  const LIST = "/#projects";
  const ORIGINAL = "/projects/list?page=1";
  const here = () => location.pathname === "/" && location.hash === "#projects";

  let ui = null;
  let filter = ""; // statut montré, "" = tous

  // ---------- Une ligne ----------
  // L'accueil des projets précise où en est chaque équipe (« Evaluation needed »).
  const teamText = (slug) => [...document.querySelectorAll("#project-show a.simple-link")]
    .find((a) => a.getAttribute("href")?.split("/")[1] === slug)?.querySelector("small")?.textContent.trim() ?? "";

  // Mois de validation et nombre d'essais, quand le profil les a donnés.
  function noteText(known) {
    const month = known.at ? new Date(known.at).toLocaleDateString("en-GB", { month: "short", year: "numeric" }) : "";
    const tries = known.tries.length ? `${known.tries.length} ${known.tries.length === 1 ? "try" : "tries"}` : "";
    return [month, tries].filter(Boolean).join(", ");
  }
  const starsNode = (stars) => el("i", "", "★".repeat(Math.min(3, stars)), {
    role: "img", "aria-label": `${stars} outstanding${stars > 1 ? "s" : ""}`,
  });

  // titled : le statut est déjà écrit au-dessus, on ne le répète pas.
  function row(p, titled) {
    const link = el("a", "", p.name, { href: `/projects/${encodeURIComponent(p.slug)}` });
    const name = el("span", "i42-p-name", [link]);
    if (p.kind && p.kind !== "project" && !simple(p.name).includes(p.kind)) {
      name.append(el("small", "", p.kind[0].toUpperCase() + p.kind.slice(1)));
    }
    const known = p.mark === null ? null : state.past[p.slug];
    const note = known ? noteText(known) : "";
    if (note) name.append(el("small", "", note, known.tries.length > 1 ? { title: `Marks of each try: ${known.tries.join(", ")}` } : {}));
    const item = el("li", `i42-p ${p.state}`, [
      name,
      el("span", "i42-p-state", (p.state === "in_progress" && teamText(p.slug)) || (titled ? "" : stateName(p.state) ?? "")),
      el("span", "i42-p-mark", p.mark === null ? "" : [...(known?.stars ? [starsNode(known.stars)] : []), String(p.mark)]),
      el("span", "i42-p-xp", p.xp ? `${p.xp.toLocaleString("en-US")} XP` : ""),
      el("span", "i42-p-time", p.time.replace(/^about /, "")),
    ]);
    if (p.state === "unavailable" && p.rules) item.title = p.rules.split(/(?<=\.)\s+/).join("\n");
    return item;
  }

  // ---------- La liste ----------
  function tabs(node, list, current, pick) {
    const focused = node.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    node.replaceChildren(...list.map(([key, text, count]) => {
      const button = el("button", "", [text, ...(count === undefined ? [] : [el("span", "", String(count))])],
        { type: "button", "aria-pressed": key === current, "data-key": key });
      button.addEventListener("click", () => pick(key));
      return button;
    }));
    if (focused !== null) [...node.children].find((b) => b.dataset.key === focused)?.focus();
  }

  function pickCursus(id) {
    state.store.picked = id;
    save();
    draw();
    if (!fresh.has(id)) load(id);
  }

  function noteLine(list, broken, shown) {
    if (!list) return broken ? "Couldn't load the projects. Reload the page to try again." : "";
    if (broken) return "Couldn't refresh. This is the last saved list.";
    return shown.length ? "" : "No project matches your search.";
  }

  function draw() {
    if (!ui || !here()) return;
    const { store } = state;
    const list = store.lists[store.picked];
    const found = search(list ?? [], ui.search.value);
    const count = (key) => found.filter((p) => p.state === key).length;
    const has = STATES.filter(([key]) => (list ?? []).some((p) => p.state === key));
    if (filter && !has.some(([key]) => key === filter)) filter = "";
    ui.cursus.hidden = store.cursus.length < 2;
    tabs(ui.cursus, store.cursus, store.picked, pickCursus);
    const choices = [["", "All", found.length], ...has.map(([key, text]) => [key, text, count(key)])];
    tabs(ui.states, choices, filter, (key) => { filter = key; draw(); });
    ui.states.hidden = !list;
    const shown = found.filter((p) => !filter || p.state === filter).sort(ORDER[store.sort] ?? ORDER.state);
    const broken = failed.has(store.picked) || failed.has("");
    ui.note.textContent = noteLine(list, broken, shown);
    ui.box.setAttribute("aria-busy", String(!list && !broken));
    if (!list) {
      ui.list.replaceChildren(...(broken ? [] : Array.from({ length: 14 }, () => el("li", "i42-p i42-p-wait", [el("span")]))));
      return;
    }
    const print = JSON.stringify([shown, filter, store.sort]);
    if (print === ui.print) return; // rien de nouveau : la liste ne bouge pas pendant la lecture
    ui.print = print;
    const grouped = store.sort === "state" && !filter;
    const title = (key) => el("li", "i42-p-group", [stateName(key) ?? "Other", el("span", "", String(count(key)))]);
    ui.list.replaceChildren(...shown.flatMap((p, i) => [
      ...(grouped && p.state !== shown[i - 1]?.state ? [title(p.state)] : []),
      row(p, grouped || Boolean(filter)),
    ]));
  }
  // Les étoiles et les essais viennent d'arriver : les lignes changent, même si la liste est la même.
  function redraw() {
    if (!ui) return;
    ui.print = "";
    draw();
  }

  function build(host) {
    const field = el("input", "form-control", null, {
      type: "search", placeholder: "Find a project", "aria-label": "Find a project", autocomplete: "off", spellcheck: "false",
    });
    const sort = el("select", "form-control", SORTS.map(([key, text]) => el("option", "", text, { value: key })), { "aria-label": "Sort by" });
    sort.value = SORTS.some(([key]) => key === state.store.sort) ? state.store.sort : "state";
    ui = {
      search: field, sort, print: "",
      cursus: el("div", "i42-floors", null, { role: "group", "aria-label": "Cursus" }),
      states: el("div", "i42-floors", null, { role: "group", "aria-label": "Status" }),
      note: el("p", "i42-p-note", null, { role: "status" }),
      list: el("ul", "i42-p-list"),
    };
    const original = el("a", "", "original list", { href: ORIGINAL });
    ui.box = el("section", "i42-projects", [
      el("header", "", [el("h2", "", "Projects"), ui.cursus, field]),
      el("div", "i42-p-tools", [ui.states, el("label", "", ["Sort by", sort])]),
      ui.note, ui.list,
      el("p", "i42-p-foot", ["Exercises inside piscines are only in the ", original, ", which is slow to open."]),
    ]);
    field.addEventListener("input", draw);
    field.addEventListener("keydown", (e) => { if (e.key === "Escape" && field.value) { field.value = ""; draw(); } });
    sort.addEventListener("change", () => { state.store.sort = sort.value; save(); draw(); });
    host.append(ui.box);
  }

  // ---------- Démarrage ----------
  let { on } = I42.state;
  let listed = false; // la liste gardée d'origine : les liens du site ne bougent pas
  function show() {
    root.classList.toggle("i42-listing", on && here());
    if (!here()) return;
    if (!on) return location.replace(ORIGINAL);
    const host = document.querySelector("#project-show");
    if (!host) return document.readyState === "loading" ? undefined : location.replace(ORIGINAL); // page inattendue : la liste d'origine
    document.title = "Projects";
    L.setLogin(I42.myLogin?.() ?? "");
    if (!ui) build(host);
    draw();
    if (!fresh.has(state.store.picked)) load(state.store.picked);
  }

  // Les liens du site vont droit à la nouvelle liste, sans passer par la redirection.
  function relink() {
    for (const a of document.querySelectorAll('a[href$="/projects/list"]')) if (a.origin === location.origin) a.setAttribute("href", LIST);
  }

  Object.assign(L, { draw, redraw });

  if (here()) root.classList.add("i42-listing"); // avant le premier affichage : l'accueil n'apparaît pas une fraction de seconde
  chrome.storage.sync.get({ on: true, plain: {} }, (saved) => {
    on = I42.settings.isOn(saved);
    listed = I42.settings.isOn(saved, "list");
    I42.state.plain = saved.plain;
    const start = () => { if (listed) relink(); show(); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  });
  chrome.storage.onChanged.addListener((changes) => {
    if (!changes.on && !changes.plain) return;
    on = I42.state.on; // déjà relu par core/settings.js
    if (on || !here() || changes.plain) show(); // « page d'origine » : la liste du site s'ouvre à la place
  });
  addEventListener("hashchange", () => { on = I42.state.on; show(); });
})();
