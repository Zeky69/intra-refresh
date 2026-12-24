// Liste des projets (projects.intra.42.fr/#projects). La page d'origine met 8 s à répondre pour 20 projets ;
// celle-ci prend les données du Holy Graph : tous les projets du cursus en une seule lecture, gardés en mémoire pour la fois d'après.
// rules.json envoie /projects/list ici. La liste d'origine reste accessible avec « ?page=1 ».
(() => {
  const root = document.documentElement;
  const CACHE = "i42-projects";
  const LIST = "/#projects";
  const ORIGINAL = "/projects/list?page=1";
  const here = () => location.pathname === "/" && location.hash === "#projects";
  const STATES = [["in_progress", "In progress"], ["available", "Available"], ["fail", "Failed"], ["done", "Done"], ["unavailable", "Locked"]];
  const SORTS = [["state", "Status"], ["name", "Name"], ["xp", "XP"], ["time", "Duration"], ["mark", "Mark"]];
  const HOURS = { minute: 1 / 60, hour: 1, day: 24, month: 720, year: 8760 };

  function el(tag, className, content, attributes) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof content === "string") node.textContent = content;
    else if (content) node.append(...content);
    for (const key in attributes) node.setAttribute(key, attributes[key]);
    return node;
  }

  // ---------- Données ----------
  let store = { login: "", campus: "", cursus: [], lists: {}, picked: "", sort: "state" };
  try { store = { ...store, ...JSON.parse(localStorage.getItem(CACHE)) }; } catch {}
  const save = () => { try { localStorage.setItem(CACHE, JSON.stringify(store)); } catch {} };
  const read = (url) => fetch(url, { credentials: "same-origin" }).then((r) => (r.ok ? r : Promise.reject(r.status)));

  // Le cursus et le campus de la personne sont écrits dans la page du Holy Graph.
  async function readCursus() {
    const page = new DOMParser().parseFromString(await (await read("/projects/graph")).text(), "text/html");
    const campus = page.querySelector("#graph_campus")?.value ?? "";
    const options = [...page.querySelectorAll("#graph_cursus option")].filter((o) => /^\d+$/.test(o.value));
    if (!/^\d+$/.test(campus) || !options.length) throw 0;
    store.campus = campus;
    store.cursus = options.map((o) => [o.value, o.textContent.trim()]);
    if (!store.cursus.some(([id]) => id === store.picked)) store.picked = (options.find((o) => o.hasAttribute("selected")) ?? options[0]).value;
  }

  const running = new Map();
  const failed = new Set();
  const fresh = new Set(); // cursus déjà relus depuis l'ouverture de la page
  function load(id) {
    if (!running.has(id)) running.set(id, (async () => {
      if (!store.campus || !store.cursus.length) await readCursus();
      const cursus = id || store.picked;
      const list = await (await read(`/project_data.json?cursus_id=${cursus}&campus_id=${store.campus}`)).json();
      if (!Array.isArray(list)) throw 0;
      store.lists[cursus] = list.filter((p) => p && p.name && p.slug)
        .map((p) => ({ name: String(p.name).trim(), slug: String(p.slug), state: p.state, mark: p.final_mark ?? null, xp: Number(p.difficulty) || 0, time: /[1-9]/.test(p.duration ?? "") || /^(an? |half)/.test(p.duration ?? "") ? p.duration : "", kind: p.kind, rules: p.rules || "" }));
      fresh.add(cursus);
      failed.clear();
      save();
    })().catch(() => { failed.add(id || store.picked); }).finally(() => { running.delete(id); draw(); }));
    return running.get(id);
  }

  // Étoiles et essais : lus sur le profil par views.js, rangés par adresse de projet.
  let past = {};
  chrome.storage.local.get({ stars: {}, doneProjects: null }, ({ stars, doneProjects }) => {
    for (const { id, href, stars: own, tries, at } of doneProjects?.list ?? []) {
      const slug = decodeURIComponent(href.match(/\/projects\/([^/]+)/)?.[1] ?? "");
      if (slug) past[slug] = { stars: Math.max(own ?? 0, stars[id] ?? 0), tries: tries ?? [], at };
    }
    if (ui) { ui.print = ""; draw(); }
  });

  // ---------- Affichage ----------
  let ui = null;
  let state = "";
  const hours = (text) => (Number(text.match(/\d+/)?.[0]) || 1) * (HOURS[text.match(/minute|hour|day|month|year/)?.[0]] ?? 0);
  const rank = (p) => { const i = STATES.findIndex(([key]) => key === p.state); return i < 0 ? STATES.length : i; };
  const simple = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const byName = (a, b) => a.name.trim().localeCompare(b.name.trim(), "en", { numeric: true });
  const ORDER = {
    state: (a, b) => rank(a) - rank(b) || byName(a, b), name: byName,
    xp: (a, b) => b.xp - a.xp || byName(a, b), time: (a, b) => hours(a.time) - hours(b.time) || byName(a, b),
    mark: (a, b) => (b.mark ?? -1) - (a.mark ?? -1) || byName(a, b),
  };

  // L'accueil des projets précise où en est chaque équipe (« Evaluation needed »).
  const teamText = (slug) => [...document.querySelectorAll("#project-show a.simple-link")]
    .find((a) => a.getAttribute("href")?.split("/")[1] === slug)?.querySelector("small")?.textContent.trim() ?? "";

  function row(p, titled) {
    const label = STATES.find(([key]) => key === p.state)?.[1] ?? "";
    const link = el("a", "", p.name, { href: `/projects/${encodeURIComponent(p.slug)}` });
    const name = el("span", "i42-p-name", [link]);
    if (p.kind && p.kind !== "project" && !simple(p.name).includes(p.kind)) name.append(el("small", "", p.kind[0].toUpperCase() + p.kind.slice(1)));
    const known = p.mark === null ? null : past[p.slug];
    const note = known ? [known.at ? new Date(known.at).toLocaleDateString("en-GB", { month: "short", year: "numeric" }) : "", known.tries.length ? `${known.tries.length} ${known.tries.length === 1 ? "try" : "tries"}` : ""].filter(Boolean).join(", ") : "";
    if (note) name.append(el("small", "", note, known.tries.length > 1 ? { title: `Marks of each try: ${known.tries.join(", ")}` } : {}));
    const stars = known?.stars ? [el("i", "", "★".repeat(Math.min(3, known.stars)), { role: "img", "aria-label": `${known.stars} outstanding${known.stars > 1 ? "s" : ""}` })] : [];
    const item = el("li", `i42-p ${p.state}`, [
      name,
      el("span", "i42-p-state", (p.state === "in_progress" && teamText(p.slug)) || (titled ? "" : label)),
      el("span", "i42-p-mark", p.mark === null ? "" : [...stars, String(p.mark)]),
      el("span", "i42-p-xp", p.xp ? `${p.xp.toLocaleString("en-US")} XP` : ""),
      el("span", "i42-p-time", p.time.replace(/^about /, "")),
    ]);
    if (p.state === "unavailable" && p.rules) item.title = p.rules.split(/(?<=\.)\s+/).join("\n");
    return item;
  }

  function tabs(node, list, current, pick) {
    const focused = node.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    node.replaceChildren(...list.map(([key, text, count]) => {
      const button = el("button", "", [text, ...(count === undefined ? [] : [el("span", "", String(count))])], { type: "button", "aria-pressed": key === current, "data-key": key });
      button.addEventListener("click", () => pick(key));
      return button;
    }));
    if (focused !== null) [...node.children].find((b) => b.dataset.key === focused)?.focus();
  }

  function draw() {
    if (!ui || !here()) return;
    const list = store.lists[store.picked];
    const words = simple(ui.search.value.trim()).split(/\s+/).filter(Boolean);
    const found = (list ?? []).filter((p) => { const text = simple(`${p.name} ${p.slug}`); return words.every((w) => text.includes(w)); });
    const count = (key) => found.filter((p) => p.state === key).length;
    const has = STATES.filter(([key]) => (list ?? []).some((p) => p.state === key));
    if (state && !has.some(([key]) => key === state)) state = "";
    ui.cursus.hidden = store.cursus.length < 2;
    tabs(ui.cursus, store.cursus, store.picked, (id) => { store.picked = id; save(); draw(); if (!fresh.has(id)) load(id); });
    tabs(ui.states, [["", "All", found.length], ...has.map(([key, text]) => [key, text, count(key)])], state, (key) => { state = key; draw(); });
    ui.states.hidden = !list;
    const shown = found.filter((p) => !state || p.state === state).sort(ORDER[store.sort] ?? ORDER.state);
    const broken = failed.has(store.picked) || failed.has("");
    ui.note.textContent = list ? (broken ? "Couldn't refresh. This is the last saved list." : shown.length ? "" : "No project matches your search.") : broken ? "Couldn't load the projects. Reload the page to try again." : "";
    ui.box.setAttribute("aria-busy", String(!list && !broken));
    if (!list) { ui.list.replaceChildren(...(broken ? [] : Array.from({ length: 14 }, () => el("li", "i42-p i42-p-wait", [el("span")])))); return; }
    const print = JSON.stringify([shown, state, store.sort]);
    if (print === ui.print) return; // rien de nouveau : la liste ne bouge pas pendant la lecture
    ui.print = print;
    const grouped = store.sort === "state" && !state;
    ui.list.replaceChildren(...shown.flatMap((p, i) => (grouped && p.state !== shown[i - 1]?.state
      ? [el("li", "i42-p-group", [STATES.find(([key]) => key === p.state)?.[1] ?? "Other", el("span", "", String(count(p.state)))]), row(p, true)] : [row(p, grouped || Boolean(state))])));
  }

  function build(host) {
    const search = el("input", "form-control", null, { type: "search", placeholder: "Find a project", "aria-label": "Find a project", autocomplete: "off", spellcheck: "false" });
    const sort = el("select", "form-control", SORTS.map(([key, text]) => el("option", "", text, { value: key })), { "aria-label": "Sort by" });
    sort.value = SORTS.some(([key]) => key === store.sort) ? store.sort : "state";
    ui = {
      search, sort, print: "",
      cursus: el("div", "i42-floors", null, { role: "group", "aria-label": "Cursus" }),
      states: el("div", "i42-floors", null, { role: "group", "aria-label": "Status" }),
      note: el("p", "i42-p-note", null, { role: "status" }),
      list: el("ul", "i42-p-list"),
    };
    ui.box = el("section", "i42-projects", [
      el("header", "", [el("h2", "", "Projects"), ui.cursus, search]),
      el("div", "i42-p-tools", [ui.states, el("label", "", ["Sort by", sort])]),
      ui.note, ui.list,
      el("p", "i42-p-foot", ["Exercises inside piscines are only in the ", el("a", "", "original list", { href: ORIGINAL }), ", which is slow to open."]),
    ]);
    search.addEventListener("input", draw);
    search.addEventListener("keydown", (e) => { if (e.key === "Escape" && search.value) { search.value = ""; draw(); } });
    sort.addEventListener("change", () => { store.sort = sort.value; save(); draw(); });
    host.append(ui.box);
  }

  let on = true;
  function show() {
    root.classList.toggle("i42-listing", on && here());
    if (!here()) return;
    if (!on) return location.replace(ORIGINAL);
    const host = document.querySelector("#project-show");
    if (!host) return document.readyState === "loading" ? undefined : location.replace(ORIGINAL); // page inattendue : la liste d'origine
    document.title = "Projects";
    // Autre compte sur ce navigateur : on n'affiche pas ses projets.
    const login = globalThis.I42?.myLogin?.() ?? "";
    if (login && store.login !== login) { if (store.login) store = { ...store, campus: "", cursus: [], lists: {}, picked: "" }; store.login = login; }
    if (!ui) build(host);
    draw();
    if (!fresh.has(store.picked)) load(store.picked);
  }

  // Les liens du site vont droit à la nouvelle liste, sans passer par la redirection.
  function relink() {
    for (const a of document.querySelectorAll('a[href$="/projects/list"]')) if (a.origin === location.origin) a.setAttribute("href", LIST);
  }

  if (here()) root.classList.add("i42-listing"); // avant le premier affichage : l'accueil n'apparaît pas une fraction de seconde
  chrome.storage.sync.get({ on: true }, (saved) => {
    on = saved.on;
    const start = () => { if (on) relink(); show(); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  });
  chrome.storage.onChanged.addListener((changes) => { if (changes.on) { on = changes.on.newValue ?? true; if (on || !here()) show(); } });
  addEventListener("hashchange", show);
})();
