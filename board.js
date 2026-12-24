// Page à la carte : placer, agrandir, masquer et changer de style chaque carte de l'accueil et du profil.
// Tant que rien n'a été personnalisé, ce fichier ne touche pas à la page : la vue par défaut reste celle d'intra.css.
(() => {
  const I42 = globalThis.I42;
  const page = location.pathname === "/" ? "home" : /^\/users\/[^/]+\/?$/.test(location.pathname) ? "profile" : "";
  if (!I42?.CARDS || !page) return;

  const { CARDS, WIDGETS, el: h } = I42;
  const COLUMNS = 24;
  const ROW = 10; // hauteur d'une rangée, en pixels
  const WIDE = 1000; // en dessous, les cartes se rangent seules (deux colonnes, puis une)
  const KEY = `board-${page}`;
  const MIRROR = "intra-refresh-board"; // copie lue avant le premier affichage, comme pour les réglages
  const html = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const copy = (value) => JSON.parse(JSON.stringify(value));

  let guest = null; // { login, items } : profil affiché avec le style choisi par cette personne
  let saved = null; // liste enregistrée ; null = vue par défaut
  let edit = null; // { items, skin, pristine, undo, redo, selected, panel }
  let boxes = new Map(); // id -> { x, y, w, h } réellement affichés
  const needs = new Map(); // id -> rangées nécessaires pour tout montrer
  const widgets = new Map(); // id -> <section>
  const drawn = new WeakMap(); // carte -> clé de la dernière vue dessinée

  const typeOf = (id) => id.split("-")[0];
  const defOf = (id) => CARDS[typeOf(id)] ?? WIDGETS[typeOf(id)];
  const isWidget = (id) => typeOf(id) in WIDGETS;
  const optionsOf = (item) => item.o ?? {};
  const styleOf = (item) => (defOf(item.id).styles[item.s] ? item.s : Object.keys(defOf(item.id).styles)[0]);
  const floats = (item) => Boolean(defOf(item.id).styles[styleOf(item)].floats);
  const grows = (item) => optionsOf(item).grow ?? defOf(item.id).grow ?? false;
  const nameOf = (item) => optionsOf(item).label || defOf(item.id).name;
  const known = (list) => (Array.isArray(list) ? list.filter((item) => item && defOf(item.id) && (defOf(item.id).pages ?? [page]).includes(page)) : null);

  // Ta disposition ne vaut que sur ton accueil et ton profil. Celui de quelqu'un d'autre a la sienne, ou celle par défaut, et ne se personnalise pas.
  const ME = "intra-refresh-me"; // ton login, connu avant que la barre du haut soit là
  const owner = page === "profile" ? location.pathname.split("/")[2].toLowerCase() : "";
  const mine = I42.mine = () => {
    if (!owner) return true;
    let last = "";
    try { last = JSON.parse(localStorage.getItem(ME)) ?? ""; } catch {}
    const me = I42.myLogin().toLowerCase();
    if (me && last !== me) try { localStorage.setItem(ME, JSON.stringify(me)); } catch {}
    return (me || last) === owner;
  };
  const shownItems = () => edit?.items ?? (guest ? guest.items : mine() ? saved : null);

  function container() { return $(".container-item.profile-item")?.parentElement ?? null; }
  // Une carte masquée depuis le popup reste masquée.
  const switchedOff = (id) => (typeOf(id) === "logtime" && !I42.state.calendar) || (typeOf(id) === "skills" && page === "profile" && !I42.state.skills);
  const elementOf = (item) => (isWidget(item.id) ? widgets.get(item.id) ?? null : switchedOff(item.id) ? null : defOf(item.id).find(page));

  // ---------- Placement ----------
  const beside = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w;
  const crosses = (a, b) => beside(a, b) && a.y < b.y + b.h && b.y < a.y + a.h;
  const inOrder = (list) => [...list].sort((a, b) => a.y - b.y || a.x - b.x);
  const heightOf = (item) => (grows(item) ? Math.max(item.h, needs.get(item.id) ?? 0) : item.h);

  // Dans l'ordre donné, chaque carte remonte jusqu'à toucher celle du dessus.
  function stack(ordered) {
    const placed = [];
    for (const item of ordered) {
      const box = { ...item, h: heightOf(item) };
      box.y = Math.max(0, ...placed.filter((other) => beside(other, box)).map((other) => other.y + other.h));
      placed.push(box);
    }
    return new Map(placed.map(({ id, x, y, w, h: height }) => [id, { x, y, w, h: height }]));
  }
  // Même calcul, mais rend la liste avec ses nouvelles positions (les hauteurs choisies ne changent pas).
  function settle(ordered) {
    const flat = ordered.filter((item) => !floats(item));
    const spots = stack(flat);
    return ordered.map((item) => (spots.has(item.id) ? { ...item, x: spots.get(item.id).x, y: spots.get(item.id).y, w: spots.get(item.id).w } : item));
  }

  // Écran étroit : une ou deux colonnes, dans le même ordre de lecture.
  function narrow(list, width) {
    const columns = width >= 640 ? 2 : 1;
    const levels = [0, 0];
    return new Map(inOrder(list).map((item) => {
      const full = columns === 1 || item.w > COLUMNS / 2;
      const side = full || levels[0] <= levels[1] ? 0 : 1;
      const tall = Math.max(item.h, Math.min(needs.get(item.id) ?? 0, 56));
      const box = { x: side * 12, w: full ? 24 : 12, y: full ? Math.max(...levels) : levels[side], h: tall };
      if (full) levels.fill(box.y + tall); else levels[side] = box.y + tall;
      return [item.id, box];
    }));
  }

  // ---------- Dessin d'une carte ----------
  const LISTS = ".overflowable-item, .i42-friends > ul, .i42-skills, .i42-view, .tab-pane.active";
  function setData(node, name, value) {
    if (value === "" || value === undefined || value === null || value === false) { if (name in node.dataset) delete node.dataset[name]; } else if (node.dataset[name] !== String(value)) node.dataset[name] = value;
  }
  function setStyle(node, name, value) {
    if (value) { if (node.style.getPropertyValue(name) !== value) node.style.setProperty(name, value); } else if (node.style.getPropertyValue(name)) node.style.removeProperty(name);
  }
  function dress(node, item) {
    const o = optionsOf(item);
    setData(node, "i42Card", item.id);
    setData(node, "i42Bg", o.bg);
    setData(node, "i42Size", o.size);
    setData(node, "i42Title", o.title === false ? "off" : "");
    setData(node, "i42Tone", Boolean(o.color));
    setStyle(node, "--i-seed", o.color);
    if (typeOf(item.id) === "banner") {
      setData(node, "i42Photo", o.photo);
      setData(node, "i42Hide", (o.hide ?? []).join(" "));
      setStyle(node, "--b-dim", o.dim === undefined ? "" : `${o.dim}%`);
      setStyle(node, "--b-blur", o.blur ? `${o.blur}px` : "");
      setData(node, "i42Position", o.position);
    }
  }
  function strip(node) {
    for (const name of ["i42Card", "i42Bg", "i42Size", "i42Title", "i42Tone", "i42Photo", "i42Hide", "i42Position", "i42Float", "i42Wait", "i42Off"]) delete node.dataset[name];
    for (const name of ["--i-seed", "--b-dim", "--b-blur", "grid-area"]) node.style.removeProperty(name);
    const mount = $("[data-i42-view]", node) ?? node;
    delete mount.dataset.i42View;
    drawn.delete(mount);
    for (const view of $$(".i42-view", node)) view.remove();
  }

  function buildView(def, type, style, data, item) {
    const view = h("div", `i42-view w-${type} s-${style}`, def.styles[style].draw(data, optionsOf(item), item.id).filter(Boolean));
    def.tick?.(view, optionsOf(item), item.id);
    return view;
  }
  function read(def, node, item) {
    try { return isWidget(item.id) ? def.read(optionsOf(item), item.id) : def.read(node); } catch { return null; }
  }

  function paint(node, item) {
    const def = defOf(item.id);
    const type = typeOf(item.id);
    const style = styleOf(item);
    const mount = def.mount?.(node) ?? node;
    dress(node, item);
    const plain = !isWidget(item.id) && style === "classic";
    const data = plain ? null : read(def, node, item);
    // Donnée pas encore arrivée : on attend un peu avant de se rabattre sur la vue d'origine.
    setData(node, "i42Wait", !plain && !data && performance.now() < 6000);
    if (!data) {
      if ("i42View" in mount.dataset) { delete mount.dataset.i42View; $(":scope > .i42-view", mount)?.remove(); drawn.delete(mount); }
      if (isWidget(item.id) && !$(".v-empty", mount)) mount.prepend(h("div", "i42-view", [h("p", "v-empty", "Not available on this page.")]));
      return;
    }
    let key = "";
    try { key = JSON.stringify([style, optionsOf(item), def.key ? def.key(data) : data]); } catch { key = `${style} ${Date.now()}`; }
    const old = $(":scope > .i42-view", mount);
    if (old && drawn.get(mount) === key) return;
    let view;
    try { view = buildView(def, type, style, data, item); } catch (error) { console.debug("Intra Refresh", type, style, error); return; }
    const scroll = old?.scrollTop ?? 0;
    setData(mount, "i42View", def.own ? "own" : "on");
    if (old) old.replaceWith(view);
    else mount.append(view);
    view.scrollTop = scroll;
    drawn.set(mount, key);
  }

  // Rangées nécessaires pour que rien ne défile dans la carte.
  function measureNeed(node, item) {
    // Les poignées dépassent un peu de la carte : on mesure la liste qu'elle contient, pas la carte elle-même.
    const inside = $$(LISTS, node);
    const lists = inside.length ? inside : [node];
    const extra = Math.max(0, ...lists.map((list) => list.scrollHeight - list.clientHeight));
    return Math.ceil((node.offsetHeight + extra + gap()) / ROW);
  }
  const gap = () => parseFloat(getComputedStyle(html).getPropertyValue("--i-d") || "1") * 14;

  function place(node, box) {
    const area = box ? `${box.y + 2} / ${box.x + 1} / span ${box.h} / span ${box.w}` : "";
    if (node.style.gridArea.replace(/\s+/g, " ") === area) return;
    if (area) node.style.setProperty("grid-area", area, "important");
    else node.style.removeProperty("grid-area");
  }

  // ---------- Rendu de la page ----------
  // Calendrier plus haut que sa carte : il s'ouvre sur la semaine en cours. Une seule fois par taille, pour laisser défiler.
  let calendar = "";
  function showToday(root) {
    const area = $(".i42-logtime", root);
    const today = area && $(".i42-days .today", area);
    if (!today || !area.clientHeight) return;
    const size = `${area.clientHeight}/${area.scrollHeight}/${area.clientWidth}`;
    if (size === calendar) return;
    calendar = size;
    const below = today.getBoundingClientRect().bottom - area.getBoundingClientRect().bottom + area.scrollTop;
    area.scrollTop = Math.max(0, below + 4);
  }

  function render() {
    const root = container();
    if (!root) return;
    const list = shownItems();
    if (!list || !I42.state.on) return clear(root);
    root.classList.add("i42-board");

    // Nouvelles cartes : créées ici, retirées dès qu'elles quittent la liste.
    for (const item of list) {
      if (!isWidget(item.id)) continue;
      let node = widgets.get(item.id);
      if (!node) widgets.set(item.id, node = h("section", `i42-widget${defOf(item.id).bare ? " bare" : ""}`));
      if (node.getAttribute("aria-label") !== nameOf(item)) node.setAttribute("aria-label", nameOf(item));
      if (node.parentElement !== root) root.append(node);
    }
    for (const [id, node] of widgets) if (!list.some((item) => item.id === id)) { node.remove(); widgets.delete(id); }

    const nodes = new Map(list.map((item) => [item.id, elementOf(item)]));
    for (const type in CARDS) {
      if (!CARDS[type].pages.includes(page)) continue;
      const node = CARDS[type].find(page);
      if (node) { const off = !list.some((item) => item.id === type); if (off) strip(node); setData(node, "i42Off", off); }
    }
    for (const item of list) { const node = nodes.get(item.id); if (node) paint(node, item); }

    // Une carte absente garde sa place pendant le chargement, puis les autres remontent.
    const loaded = document.readyState === "complete";
    const flow = list.filter((item) => !floats(item) && (nodes.get(item.id) || !loaded));
    const width = root.clientWidth;
    const wide = width >= WIDE;
    const arrange = () => (wide ? stack(inOrder(flow)) : narrow(flow, width));
    const measured = flow.filter((item) => nodes.get(item.id) && (!wide || grows(item)));
    for (const item of measured) needs.delete(item.id);
    boxes = arrange();
    const apply = () => { for (const item of flow) { const node = nodes.get(item.id); if (node) place(node, boxes.get(item.id)); } };
    apply();
    if (measured.length) {
      for (const item of measured) needs.set(item.id, measureNeed(nodes.get(item.id), item));
      boxes = arrange();
      apply();
    }
    showToday(root);
    for (const item of list) {
      const node = nodes.get(item.id);
      if (!node) continue;
      if (floats(item)) place(node, null);
      setData(node, "i42Float", floats(item) ? optionsOf(item).side || "right" : "");
    }

    const rows = Math.max(1, ...[...boxes.values()].map((box) => box.y + box.h));
    setStyle(root, "grid-template-rows", `auto repeat(${rows}, ${ROW}px) auto`);
    // Le reste de la page (menu du haut, mentions légales) se met au-dessus ou en dessous des cartes.
    let after = false;
    for (const node of gridChildren(root)) {
      if (node.dataset.i42Card || "i42Off" in node.dataset) { after = true; continue; }
      if (node.matches(".i42-slot, script, style, #link-skill-chart")) continue;
      const area = after ? `${rows + 2} / 1 / auto / -1` : "1 / 1 / auto / -1";
      if (node.dataset.i42Rest !== area) { node.dataset.i42Rest = area; node.style.setProperty("grid-area", area, "important"); }
    }
    if (edit) equip(list, nodes);
    if (I42.focusAfter) { const target = $(I42.focusAfter); I42.focusAfter = ""; target?.focus(); }
  }
  function gridChildren(root) {
    return [...root.children].flatMap((node) => (node.matches(".container-fullsize, .container-fullsize > .row") ? gridChildren(node) : [node]));
  }

  function clear(root) {
    if (!root.classList.contains("i42-board")) return;
    root.classList.remove("i42-board");
    root.style.removeProperty("grid-template-rows");
    for (const node of widgets.values()) node.remove();
    widgets.clear();
    for (const node of $$("[data-i42-card], [data-i42-off]", root)) strip(node);
    for (const node of $$("[data-i42-rest]", root)) { delete node.dataset.i42Rest; node.style.removeProperty("grid-area"); }
    boxes = new Map();
  }

  let queued = false;
  I42.refresh = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; render(); addButton(); });
  };

  // ---------- Enregistrement ----------
  function mirror(list) {
    try { localStorage.setItem(MIRROR, JSON.stringify({ ...JSON.parse(localStorage.getItem(MIRROR) || "{}"), [page]: list })); } catch {}
  }
  function store(list) {
    saved = list;
    mirror(list);
    if (!list) { chrome.storage.sync.remove(KEY); chrome.storage.local.remove(KEY); return; }
    chrome.storage.sync.set({ [KEY]: list }, () => {
      // Trop gros pour la synchronisation : gardé dans ce navigateur.
      if (chrome.runtime.lastError) { chrome.storage.sync.remove(KEY); chrome.storage.local.set({ [KEY]: list }); } else chrome.storage.local.remove(KEY);
    });
  }
  try { saved = known(JSON.parse(localStorage.getItem(MIRROR) || "{}")[page]); } catch {}
  chrome.storage.sync.get({ [KEY]: null }, (sync) => {
    chrome.storage.local.get({ [KEY]: null }, (local) => {
      saved = known(sync[KEY] ?? local[KEY]);
      mirror(saved);
      I42.refresh();
    });
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (changes[KEY]?.newValue && !edit) { saved = known(changes[KEY].newValue); mirror(saved); }
    else if (area === "sync" && changes[KEY] && !changes[KEY].newValue && !edit) chrome.storage.local.get({ [KEY]: null }, (local) => { saved = known(local[KEY]); mirror(saved); I42.refresh(); });
    if ("on" in changes && changes.on.newValue === false && edit) leave(false);
    setTimeout(I42.refresh);
  });

  // ======================================================================
  // Mode personnalisation
  // ======================================================================
  const button = (className, content, onClick, label) => {
    const node = h("button", className, content);
    node.type = "button";
    if (label) { node.setAttribute("aria-label", label); node.title = label; }
    node.addEventListener("click", onClick);
    return node;
  };
  const ICONS = {
    grid: "M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z", close: "M6 6l12 12M18 6L6 18", plus: "M12 5v14M5 12h14",
    undo: "M8 5L4 9l4 4M4 9h10a6 6 0 010 12h-4", redo: "M16 5l4 4-4 4M20 9H10a6 6 0 000 12h4",
    left: "M14 6l-6 6 6 6", right: "M10 6l6 6-6 6", up: "M6 14l6-6 6 6", down: "M6 10l6 6 6-6",
  };
  const icon = (name) => I42.svg("svg", { class: "i42-icon", viewBox: "0 0 24 24", "aria-hidden": "true" }, [I42.svg("path", { d: ICONS[name] })]);

  // Bouton « Customize » dans la barre du haut.
  function addButton() {
    const nav = $(".main-navbar-user-nav");
    if (!mine()) return $(".i42-customize")?.remove();
    if (!nav || !container() || $(".i42-customize", nav)) return;
    nav.prepend(button("i42-customize", [icon("grid")], () => (edit ? leave(true) : enter()), "Customize this page"));
  }

  // Appelé par account.js : null pour revenir à ta propre vue.
  I42.setGuest = (profile) => {
    if (edit) return false;
    guest = profile && { login: profile.login, items: known(profile.items) };
    I42.dressAs(profile?.skin ?? null);
    I42.refresh();
    return true;
  };

  let live = null;
  let bar = null;
  function say(message) {
    if (!live) { live = h("div", "i42-live"); live.setAttribute("aria-live", "polite"); document.body.append(live); }
    live.textContent = message;
  }

  // Vue par défaut → liste de cartes, d'après ce qui est à l'écran.
  function measure() {
    const root = container();
    const origin = root.getBoundingClientRect();
    const g = gap();
    if (root.clientWidth < WIDE) return copy(PRESETS[page][0].items);
    const unit = (root.clientWidth - g) / COLUMNS;
    const list = [];
    for (const [type, def] of Object.entries(CARDS)) {
      if (!def.pages.includes(page) || switchedOff(type)) continue;
      const node = def.find(page);
      const box = (type === "banner" ? $(".profile-banner", node) : node)?.getBoundingClientRect();
      if (!box?.width) continue;
      const x = Math.min(COLUMNS - def.min[0], Math.max(0, Math.round((box.left - origin.left - g) / unit)));
      list.push({ id: type, x, top: box.top - origin.top, bottom: box.bottom - origin.top + g, w: Math.min(COLUMNS - x, Math.max(def.min[0], Math.round((box.right - origin.left) / unit) - x)) });
    }
    // Des bords alignés à l'écran restent alignés dans la grille, et aucune carte ne perd de hauteur.
    const lines = [];
    for (const px of list.flatMap((item) => [item.top, item.bottom]).sort((a, b) => a - b)) {
      const last = lines.at(-1);
      if (!last || px - last.px > 4) lines.push({ px, row: last ? last.row + Math.max(1, Math.ceil((px - last.px - 1) / ROW)) : 0 });
    }
    const rowOf = (px) => lines.reduce((best, line) => (Math.abs(line.px - px) < Math.abs(best.px - px) ? line : best)).row;
    return settle(inOrder(list.map(({ top, bottom, ...item }) => ({ ...item, y: rowOf(top), h: rowOf(bottom) - rowOf(top) }))));
  }

  function enter() {
    const root = container();
    if (edit || !root || !I42.state.on || !mine()) return;
    if (guest) { I42.setGuest(null); I42.guestLeft?.(); } // on personnalise toujours sa propre vue
    const items = saved ? copy(saved) : measure();
    edit = { items, worn: JSON.stringify(skin()), start: JSON.stringify(items), pristine: saved ? null : JSON.stringify(items), undo: [], redo: [], selected: "", mode: "", settings: {} };
    html.classList.add("i42-editing");
    bar = h("div", "i42-toolbar");
    bar.setAttribute("role", "toolbar");
    bar.setAttribute("aria-label", "Customize this page");
    document.body.append(bar);
    drawBar();
    render();
    say("Customizing. Use Tab to reach a card, arrow keys to move it, Shift and arrow keys to resize it, Enter to change its style.");
    $(".i42-main", bar).focus({ preventScroll: true });
  }

  function leave(keep) {
    if (!edit) return;
    const now = JSON.stringify(edit.items);
    if (JSON.stringify(skin()) !== edit.worn) { if (keep) chrome.storage.sync.set(skin()); else I42.wear(JSON.parse(edit.worn)); }
    if (keep) { if (now === edit.pristine) { if (saved) store(null); } else if (now !== edit.start || !saved) store(edit.items); }
    // Cartes réactivées pendant l'édition puis annulées : le réglage d'origine revient.
    if (!keep && Object.keys(edit.settings).length) chrome.storage.sync.set(edit.settings);
    edit = null;
    html.classList.remove("i42-editing");
    bar.remove();
    panel?.remove();
    panel = null;
    for (const node of $$(".i42-tools, .i42-slot")) node.remove();
    for (const node of $$("[inert]", container())) node.inert = false;
    render();
    say(keep ? "Page saved." : "Changes discarded.");
    $(".i42-customize")?.focus({ preventScroll: true });
  }
  const dirty = () => edit && (JSON.stringify(edit.items) !== edit.start || JSON.stringify(skin()) !== edit.worn);
  addEventListener("beforeunload", (event) => { if (dirty()) event.preventDefault(); });

  function drawBar() {
    const canMove = container().clientWidth >= WIDE;
    const undo = button("icon", [icon("undo")], () => travel("undo", "redo"), "Undo");
    const redo = button("icon", [icon("redo")], () => travel("redo", "undo"), "Redo");
    undo.disabled = !edit.undo.length;
    redo.disabled = !edit.redo.length;
    const active = document.activeElement?.closest?.(".i42-toolbar") ? document.activeElement.getAttribute("data-key") : "";
    const add = button("i42-main", [icon("plus"), "Add a card"], () => openPanel(edit.mode === "add" ? "" : "add"));
    const layouts = button("", "Layouts", () => openPanel(edit.mode === "layouts" ? "" : "layouts"));
    const looks = button("", "Site style", () => openPanel(edit.mode === "looks" ? "" : "looks"));
    const cancel = button("", "Cancel", () => leave(false));
    const done = button("i42-done", "Done", () => leave(true));
    [add, layouts, looks, undo, redo, cancel, done].forEach((node, i) => { node.dataset.key = String(i); });
    const back = button("", "Reset page", () => { reset(); if (panel) drawPanel(); say("The page is back to its default view. Choose Done to keep it."); });
    back.dataset.key = "reset";
    back.title = "Put every card back to its default place and look";
    add.setAttribute("aria-expanded", String(edit.mode === "add"));
    layouts.setAttribute("aria-expanded", String(edit.mode === "layouts"));
    looks.setAttribute("aria-expanded", String(edit.mode === "looks"));
    bar.replaceChildren(
      h("p", "", canMove ? "Drag a card to move it. Pull its edges to resize it. Click it to change its style." : "Click a card to change its style. Widen the window to move and resize cards."),
      h("div", "", [add, layouts, looks, back, h("i", ""), undo, redo, h("i", ""), cancel, done]),
    );
    if (active) $(`[data-key="${active}"]`, bar)?.focus({ preventScroll: true });
  }

  // ---------- Historique ----------
  // Style du site porté en ce moment. Il fait partie de l'historique, comme les cartes.
  const skin = () => Object.fromEntries(Object.keys(I42.SKIN).map((key) => [key, I42.state[key]]));
  const snapshot = () => JSON.stringify([edit.items, skin()]);
  function commit(items, tag = "") {
    if (JSON.stringify(items) === JSON.stringify(edit.items)) return;
    if (!tag || tag !== edit.tag || Date.now() - edit.at > 1500) edit.undo.push(snapshot());
    edit.undo.splice(0, edit.undo.length - 80);
    Object.assign(edit, { tag, at: Date.now(), redo: [] });
    show(items);
  }
  function travel(from, to) {
    const state = edit[from].pop();
    if (!state) return;
    edit[to].push(snapshot());
    edit.tag = "";
    const [items, worn] = JSON.parse(state);
    if (JSON.stringify(worn) !== JSON.stringify(skin())) I42.wear(worn);
    show(items);
    if (edit.mode) drawPanel();
    say(from === "undo" ? "Undone." : "Redone.");
  }
  // Affiche une liste ; les cartes glissent vers leur nouvelle place.
  function show(items, moving = "") {
    const before = new Map([...boxes.keys()].map((id) => [id, elementOf({ id })?.getBoundingClientRect()]));
    edit.items = items;
    render();
    drawBar();
    if (calm.matches) return;
    for (const [id, was] of before) {
      const node = id === moving || !boxes.has(id) ? null : elementOf({ id });
      const now = node?.getBoundingClientRect();
      if (!was || !now || (Math.abs(was.left - now.left) < 1 && Math.abs(was.top - now.top) < 1)) continue;
      node.animate([{ translate: `${was.left - now.left}px ${was.top - now.top}px` }, { translate: "0 0" }], { duration: 180, easing: "cubic-bezier(.2, .7, .3, 1)" });
    }
  }
  const change = (id, patch, tag) => commit(edit.items.map((item) => (item.id === id ? { ...item, ...patch } : item)), tag);
  function setOption(id, key, value, tag) {
    const o = { ...optionsOf(edit.items.find((item) => item.id === id)) };
    if (value === undefined || value === "" || (Array.isArray(value) && !value.length && key !== "links")) delete o[key];
    else o[key] = value;
    change(id, { o: Object.keys(o).length ? o : undefined }, tag);
  }

  // ---------- Poignées posées sur chaque carte ----------
  function equip(list, nodes) {
    const canMove = container().clientWidth >= WIDE;
    for (const item of list) {
      const node = nodes.get(item.id);
      if (!node) continue;
      let tools = $(":scope > .i42-tools", node);
      if (!tools) node.append(tools = buildTools(item.id));
      const grip = tools.firstElementChild;
      const label = `${nameOf(item)}, ${defOf(item.id).styles[styleOf(item)].name}`;
      if (grip.getAttribute("aria-label") !== label) { grip.setAttribute("aria-label", label); grip.firstElementChild.textContent = nameOf(item); }
      tools.classList.toggle("on", item.id === edit.selected);
      tools.classList.toggle("still", !canMove || floats(item));
      for (const child of node.children) if (child !== tools && !child.inert) child.inert = true;
    }
    for (const node of $$("[data-i42-off] > .i42-tools")) node.remove();
  }

  function buildTools(id) {
    const grip = button("i42-grip", [h("span", "", "")], () => {});
    grip.setAttribute("aria-roledescription", "movable card");
    const hide = button("i42-hide", [icon("close")], () => remove(id), isWidget(id) ? "Remove" : "Hide");
    const handles = ["w", "e", "s", "se"].map((side) => { const node = h("i", `i42-handle ${side}`); node.addEventListener("pointerdown", (event) => resize(event, id, side)); return node; });
    grip.addEventListener("pointerdown", (event) => drag(event, id));
    grip.addEventListener("keydown", (event) => keys(event, id));
    grip.addEventListener("click", (event) => { if (event.detail === 0) select(id, true); }); // Entrée ou Espace
    return h("div", "i42-tools", [grip, ...handles, hide]);
  }

  function select(id, focus = false) {
    edit.selected = id;
    openPanel("card");
    if (focus) $("button, input", panel)?.focus();
  }
  function remove(id) {
    const name = nameOf(edit.items.find((item) => item.id === id));
    if (edit.selected === id) openPanel("");
    commit(settle(inOrder(withRows(edit.items)).filter((item) => item.id !== id)));
    say(`${name} hidden. Find it again in Add a card.`);
    $(".i42-main", bar)?.focus({ preventScroll: true });
  }
  // Liste dont les rangées sont celles affichées (des cartes ont pu grandir avec leur contenu).
  const withRows = (list) => list.map((item) => (boxes.has(item.id) ? { ...item, y: boxes.get(item.id).y } : item));

  // ---------- Déplacer ----------
  const metrics = () => { const g = gap(); return { g, unit: (container().clientWidth - g) / COLUMNS }; };
  const minOf = (item) => { const def = defOf(item.id); const own = def.styles[styleOf(item)].min ?? def.min; return [Math.max(own[0], def.min[0]), Math.max(own[1], def.min[1])]; };

  // Échange de place : chaque carte prend la taille de l'emplacement de l'autre.
  function exchange(list, a, b) {
    const fit = (item, slot) => { const w = Math.max(minOf(item)[0], slot.w); return { ...item, x: Math.min(slot.x, COLUMNS - w), y: slot.y, w, h: Math.max(minOf(item)[1], slot.h) }; };
    return settle(inOrder(list.map((item) => (item.id === a.id ? fit(a, b) : item.id === b.id ? fit(b, a) : item))));
  }

  // Où irait la carte « id » si on la lâchait au point (px, py), en colonnes et en rangées.
  function target(base, id, px, py, x) {
    const me = base.find((item) => item.id === id);
    const others = inOrder(base.filter((item) => item.id !== id && !floats(item)));
    const box = (item) => ({ ...item, h: boxesAtStart.get(item.id)?.h ?? item.h });
    const over = others.find((item) => { const b = box(item); return px >= b.x && px < b.x + b.w && py >= b.y && py < b.y + b.h; });
    if (over) {
      const b = box(over);
      const [rx, ry] = [(px - b.x) / b.w, (py - b.y) / b.h];
      const [mine, theirs] = [minOf(me)[0], minOf(over)[0]];
      if ((rx < 0.2 || rx > 0.8) && ry > 0.2 && ry < 0.8 && over.w >= mine + theirs) {
        // Sur le côté d'une carte : les deux se partagent la largeur.
        const w = Math.max(mine, Math.min(me.w, over.w - theirs, Math.round(over.w / 2)));
        const left = rx < 0.2;
        const moved = { ...me, x: left ? over.x : over.x + over.w - w, y: over.y, w, h: over.h };
        const kept = { ...over, x: left ? over.x + w : over.x, w: over.w - w };
        return { label: `Next to ${nameOf(over)}`, items: settle(inOrder([...others.filter((item) => item !== over), moved, kept])).concat(base.filter(floats)) };
      }
      if (rx >= 0.2 && rx <= 0.8 && ry > 0.25 && ry < 0.75) return { label: `Swap with ${nameOf(over)}`, items: exchange(base, me, over) };
      const above = ry < 0.5;
      const w = Math.max(mine, over.w);
      const moved = { ...me, x: Math.min(over.x, COLUMNS - w), w };
      const index = others.indexOf(over) + (above ? 0 : 1);
      return { label: `${above ? "Above" : "Below"} ${nameOf(over)}`, items: settle([...others.slice(0, index), moved, ...others.slice(index)]).concat(base.filter(floats)) };
    }
    // Espace libre : la carte prend au plus la largeur disponible à cette hauteur.
    const level = others.map(box).filter((b) => py >= b.y && py < b.y + b.h);
    const from = Math.max(0, ...level.filter((b) => b.x + b.w <= px).map((b) => b.x + b.w));
    const to = Math.min(COLUMNS, ...level.filter((b) => b.x > px).map((b) => b.x));
    const w = to - from >= minOf(me)[0] ? Math.min(me.w, to - from) : me.w;
    const moved = { ...me, w, x: Math.max(Math.min(from, COLUMNS - w), Math.min(x, Math.max(from, to - w), COLUMNS - w)) };
    let index = 0;
    others.forEach((item, i) => { const b = box(item); if (beside(b, moved) && b.y + b.h / 2 < py) index = i + 1; });
    return { label: "Move here", items: settle([...others.slice(0, index), moved, ...others.slice(index)]).concat(base.filter(floats)) };
  }
  let boxesAtStart = new Map();

  function drag(event, id) {
    if (event.button !== 0) return;
    const node = elementOf({ id });
    const item = edit.items.find((other) => other.id === id);
    const root = container();
    const canMove = root.clientWidth >= WIDE && !floats(item);
    const start = { x: event.pageX, y: event.pageY, clientX: event.clientX, clientY: event.clientY };
    const history = JSON.stringify(edit.items);
    const base = withRows(edit.items);
    boxesAtStart = new Map(boxes);
    const home = boxes.get(id);
    const { g, unit } = metrics();
    const rect = node.getBoundingClientRect();
    const slot = h("div", "i42-slot");
    let started = false;
    let last = "";
    let pointer = event;
    let frame = 0;
    const grip = event.currentTarget;
    grip.setPointerCapture(event.pointerId);

    const follow = () => {
      const scrolled = scrollY;
      const [dx, dy] = [pointer.clientX - start.clientX, pointer.clientY + scrolled - start.y];
      const px = home.x + (start.clientX - rect.left + dx) / unit;
      const py = home.y + (start.clientY - rect.top + dy) / ROW;
      const next = target(base, id, px, py, home.x + Math.round(dx / unit));
      const spot = JSON.stringify(next.items.map((other) => [other.id, other.x, other.y, other.w, other.h]));
      if (spot !== last) { last = spot; show(next.items, id); grip.firstElementChild.textContent = next.label; }
      const now = boxes.get(id);
      place(slot, now);
      node.style.translate = `${dx - (now.x - home.x) * unit}px ${dy - (now.y - home.y) * ROW}px`;
    };
    const roll = () => { // défile près des bords
      const speed = pointer.clientY < 90 ? pointer.clientY - 90 : pointer.clientY > innerHeight - 110 ? pointer.clientY - innerHeight + 110 : 0;
      if (speed) { scrollBy(0, Math.max(-18, Math.min(18, speed / 4))); follow(); }
      frame = requestAnimationFrame(roll);
    };
    const move = (e) => {
      pointer = e;
      if (!started) {
        if (!canMove || Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) < 6) return;
        started = true;
        openPanel("");
        html.classList.add("i42-dragging");
        node.classList.add("i42-lifted");
        Object.assign(node.style, { width: `${rect.width}px`, height: `${rect.height}px` });
        root.append(slot);
        frame = requestAnimationFrame(roll);
      }
      follow();
    };
    const end = (cancelled) => {
      grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", up);
      grip.removeEventListener("pointercancel", abort);
      removeEventListener("keydown", escape, true);
      cancelAnimationFrame(frame);
      if (!started) { if (!cancelled) select(id); return; }
      const from = node.getBoundingClientRect();
      slot.remove();
      html.classList.remove("i42-dragging");
      node.classList.remove("i42-lifted");
      grip.firstElementChild.textContent = nameOf(item);
      for (const name of ["width", "height", "translate"]) node.style.removeProperty(name);
      const result = edit.items;
      edit.items = JSON.parse(history);
      if (cancelled) show(edit.items); else commit(result);
      const to = node.getBoundingClientRect();
      if (!calm.matches) node.animate([{ translate: `${from.left - to.left}px ${from.top - to.top}px` }, { translate: "0 0" }], { duration: 180, easing: "cubic-bezier(.2, .7, .3, 1)" });
      if (!cancelled) tell(id);
    };
    const up = () => end(false);
    const abort = () => end(true);
    const escape = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); end(true); } };
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", up);
    grip.addEventListener("pointercancel", abort);
    addEventListener("keydown", escape, true);
  }

  // ---------- Redimensionner ----------
  // En largeur, la voisine cède ou reprend la place : la ligne reste pleine.
  function sized(base, id, side, dw, dh) {
    const me = base.find((item) => item.id === id);
    const [minW, minH] = minOf(me);
    const rows = (item) => boxesAtStart.get(item.id) ?? item;
    const level = base.filter((item) => item.id !== id && !floats(item) && rows(item).y < rows(me).y + rows(me).h && rows(me).y < rows(item).y + rows(item).h);
    let next = { ...me };
    let list = base;
    if (dw) {
      const right = side !== "w";
      const edge = right ? me.x + me.w : me.x;
      const near = level.filter((item) => (right ? item.x === edge : item.x + item.w === edge));
      const room = right ? COLUMNS - edge : edge;
      const give = near.length ? Math.min(...near.map((item) => item.w - minOf(item)[0])) : room;
      const grow = Math.max(minW - me.w, Math.min(right ? dw : -dw, Math.min(room, Math.max(0, give))));
      next = { ...next, w: me.w + grow, x: right ? me.x : me.x - grow };
      list = list.map((item) => (near.includes(item) ? { ...item, w: item.w - grow, x: right ? item.x + grow : item.x } : item));
    }
    if (dh) {
      const shown = rows(me).h;
      next.h = Math.max(minH, shown + dh);
      if (grows(me) && next.h < shown) next.o = { ...optionsOf(me), grow: false };
    }
    return settle(inOrder(list.map((item) => (item.id === id ? next : item))));
  }

  function resize(event, id, side) {
    if (event.button !== 0) return;
    event.preventDefault();
    const handle = event.currentTarget;
    const history = JSON.stringify(edit.items);
    const base = withRows(edit.items);
    boxesAtStart = new Map(boxes);
    const { unit } = metrics();
    const start = { x: event.clientX, y: event.clientY + scrollY };
    handle.setPointerCapture(event.pointerId);
    html.classList.add("i42-resizing");
    let last = "";
    const move = (e) => {
      const dw = side === "s" ? 0 : Math.round((e.clientX - start.x) / unit);
      const dh = side.includes("s") ? Math.round((e.clientY + scrollY - start.y) / ROW) : 0;
      if (`${dw} ${dh}` === last) return;
      last = `${dw} ${dh}`;
      show(sized(base, id, side, dw, dh), id);
    };
    const end = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", end);
      handle.removeEventListener("pointercancel", end);
      html.classList.remove("i42-resizing");
      const result = edit.items;
      edit.items = JSON.parse(history);
      commit(result);
      if (edit.mode === "card") drawPanel();
      tell(id);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  }

  // ---------- Clavier et boutons du panneau ----------
  function tell(id) {
    const item = edit.items.find((other) => other.id === id);
    const box = boxes.get(id);
    if (box) say(`${nameOf(item)}: column ${box.x + 1}, ${box.w} of ${COLUMNS} wide, ${box.h} rows high.`);
  }
  function step(id, direction) {
    const base = withRows(edit.items);
    const me = base.find((item) => item.id === id);
    if (floats(me) || !boxes.has(id)) return;
    const mine = boxes.get(id);
    const others = inOrder(base.filter((item) => item.id !== id && boxes.has(item.id) && !floats(item)));
    let next = null;
    if (direction === "left" || direction === "right") {
      const x = me.x + (direction === "left" ? -1 : 1);
      if (x < 0 || x + me.w > COLUMNS) return say("Already at the edge.");
      const hits = others.filter((item) => crosses(boxes.get(item.id), { ...mine, x }));
      if (!hits.length) next = settle(inOrder(base.map((item) => (item.id === id ? { ...item, x } : item))));
      else {
        const shared = (item) => { const b = boxes.get(item.id); return Math.min(b.y + b.h, mine.y + mine.h) - Math.max(b.y, mine.y); };
        next = exchange(base, me, hits.sort((a, b) => shared(b) - shared(a))[0]);
      }
    } else {
      const column = others.filter((item) => beside(item, me));
      const near = direction === "up" ? column.filter((item) => item.y < me.y).at(-1) : column.find((item) => item.y > me.y);
      if (!near) return say(direction === "up" ? "Already at the top." : "Already at the bottom.");
      const index = others.indexOf(near) + (direction === "up" ? 0 : 1);
      next = [...settle([...others.slice(0, index), me, ...others.slice(index)]), ...base.filter(floats)];
    }
    commit(next, `move ${id}`);
    tell(id);
  }
  function grow(id, dw, dh) {
    boxesAtStart = new Map(boxes);
    const base = withRows(edit.items);
    const me = base.find((item) => item.id === id);
    if (floats(me)) return;
    let next = sized(base, id, "e", dw, dh);
    // Déjà collée à droite : elle grandit vers la gauche.
    if (dw && next.find((item) => item.id === id).w === me.w) next = sized(base, id, "w", -dw, 0);
    commit(next, `size ${id}`);
    tell(id);
  }
  function keys(event, id) {
    const direction = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" }[event.key];
    if (direction && container().clientWidth >= WIDE) {
      event.preventDefault();
      if (event.shiftKey) grow(id, { left: -1, right: 1 }[direction] ?? 0, { up: -2, down: 2 }[direction] ?? 0);
      else step(id, direction);
      elementOf({ id })?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Delete" || event.key === "Backspace") { event.preventDefault(); remove(id); }
  }
  document.addEventListener("keydown", (event) => {
    if (!edit) return;
    const writing = event.target.matches?.("input:not([type=checkbox], [type=radio], [type=range]), textarea");
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z" && !writing) { event.preventDefault(); travel(...(event.shiftKey ? ["redo", "undo"] : ["undo", "redo"])); }
    if (event.key === "Escape" && edit.mode) { const id = edit.selected; openPanel(""); $(`[data-i42-card="${id}"] .i42-grip`)?.focus({ preventScroll: true }); }
  });

  // ---------- Panneau ----------
  let panel = null;
  function openPanel(mode) {
    edit.mode = mode;
    if (mode !== "card") edit.selected = "";
    for (const node of $$(".i42-tools")) node.classList.toggle("on", node.parentElement.dataset.i42Card === edit.selected);
    if (!mode) { panel?.remove(); panel = null; } else {
      if (!panel) { panel = h("aside", "i42-panel"); document.body.append(panel); }
      panel.scrollTop = 0;
      drawPanel();
    }
    drawBar();
  }
  function drawPanel() {
    if (!panel) return;
    const active = panel.contains(document.activeElement) ? document.activeElement.dataset.key : "";
    const scroll = panel.scrollTop;
    const item = edit.items.find((other) => other.id === edit.selected);
    if (edit.mode === "card" && !item) return openPanel("");
    const [title, content] = edit.mode === "add" ? ["Add a card", gallery()] : edit.mode === "layouts" ? ["Layouts", layouts()] : edit.mode === "looks" ? ["Site style", looks()] : [nameOf(item), settings(item)];
    // Le panneau se met du côté où il ne cache pas la carte choisie.
    const box = item && elementOf(item)?.getBoundingClientRect();
    if (!panel.dataset.side || edit.mode !== "card" || panel.dataset.for !== edit.selected) panel.classList.toggle("left", Boolean(box) && box.left + box.width / 2 > innerWidth / 2 && box.width < innerWidth * 0.6);
    Object.assign(panel.dataset, { side: "set", for: edit.selected });
    panel.setAttribute("aria-label", title);
    panel.replaceChildren(h("header", "", [h("h2", "", title), button("i42-close", [icon("close")], () => { const id = edit.selected; openPanel(""); $(`[data-i42-card="${id}"] .i42-grip`)?.focus({ preventScroll: true }); }, "Close")]), ...content);
    panel.scrollTop = scroll;
    if (active) $(`[data-key="${CSS.escape(active)}"]`, panel)?.focus({ preventScroll: true });
  }

  // Aperçu : la vraie carte, en plus petit. Avec un exemple si elle est vide chez la personne.
  function preview(item, style) {
    const def = defOf(item.id);
    const type = typeOf(item.id);
    const node = elementOf(item);
    const box = h("div", `i42-preview${def.wide ? " wide" : ""}`);
    box.inert = true;
    const fake = h("div", `i42-fake${def.bare ? " bare" : ""}`);
    dress(fake, { ...item, s: style, o: { ...optionsOf(item), size: "" } });
    delete fake.dataset.i42Card;
    let data = node || isWidget(item.id) ? read(def, node, item) : null;
    if (def.sample && (!data || data.none || data.wait || (Array.isArray(data) && !data.length) || data.list?.length === 0)) data = def.sample();
    if (!isWidget(item.id) && style === "classic") {
      const original = node?.cloneNode(true);
      if (original) {
        strip(original);
        for (const inner of $$(".i42-tools, .i42-view, #attendance_container", original)) inner.remove();
        for (const inner of [original, ...$$("[id]", original)]) if (inner.id !== "skill-chart") inner.removeAttribute("id");
        for (const inner of $$("[inert]", original)) inner.inert = false;
        original.removeAttribute("style");
        fake.classList.add("bare");
        fake.append(original);
      }
    } else if (data) {
      const banner = type === "banner" && node && $(".profile-banner", node);
      if (banner) { fake.classList.add("profile-banner"); fake.style.backgroundImage = banner.style.backgroundImage; const photo = $(".improved-intra-banner", banner)?.cloneNode(); if (photo) fake.append(photo); }
      try { fake.append(buildView(def, type, style, data, item)); } catch {}
    }
    box.append(fake);
    return box;
  }

  const section = (title, content) => h("section", "", [h("h3", "", title), ...content]);

  function settings(item) {
    const { id } = item;
    const def = defOf(id);
    const o = optionsOf(item);
    const current = styleOf(item);
    const styles = h("div", `i42-styles${def.wide ? " wide" : ""}`, Object.entries(def.styles).map(([style, { name }]) => {
      const choice = button("", [preview(item, style), h("span", "", name)], () => {
        // Certains styles ont besoin de plus (ou de bien moins) de hauteur : la carte s'y adapte.
        const next = { ...item, s: style };
        const [w, tall] = minOf(next);
        change(id, { s: style, h: Math.max(tall, def.styles[style].tall ?? item.h), w: Math.max(w, item.w), x: Math.min(item.x, COLUMNS - Math.max(w, item.w)) });
        drawPanel();
        say(`${name} style.`);
      });
      choice.setAttribute("aria-pressed", String(style === current));
      choice.dataset.key = `style-${style}`;
      return choice;
    }));
    const fields = (def.fields ?? []).filter((f) => !f.when || f.when(o, current)).map((f) => field(id, f, o));
    const looks = [
      ...(def.plain || def.bare ? [] : [field(id, { key: "bg", label: "Background", type: "choice", options: [["", "Filled"], ["tint", "Tinted"], ["line", "Outline"], ["none", "None"]] }, o)]),
      field(id, { key: "size", label: "Text size", type: "choice", options: [["s", "Small"], ["", "Normal"], ["l", "Large"]] }, o),
      field(id, { key: "color", label: "Colour", type: "color" }, o),
      ...(def.plain || def.bare ? [] : [field(id, { key: "title", label: "Show the title", type: "on" }, o)]),
      ...(def.styles[current].floats || def.bare ? [] : [field(id, { key: "grow", label: "Grow to fit its content", type: "check", base: def.grow ?? false }, o)]),
    ];
    const move = (name, label) => { const node = button("", [icon(name)], () => step(id, name), label); node.dataset.key = `move-${name}`; return node; };
    const size = (text, label, dw, dh) => { const node = button("", text, () => grow(id, dw, dh), label); node.dataset.key = label; return node; };
    const canMove = container().clientWidth >= WIDE && !def.styles[current].floats;
    return [
      section("Style", [styles]),
      ...(fields.length ? [section("Content", fields)] : []),
      section("Look", looks),
      ...(canMove ? [section("Position and size", [
        h("div", "i42-pad", [h("span", "", "Move"), h("div", "", [move("left", "Move left"), move("right", "Move right"), move("up", "Move up"), move("down", "Move down")])]),
        h("div", "i42-pad", [h("span", "", "Width"), h("div", "", [size("−", "Narrower", -1, 0), size("+", "Wider", 1, 0)])]),
        h("div", "i42-pad", [h("span", "", "Height"), h("div", "", [size("−", "Shorter", 0, -2), size("+", "Taller", 0, 2)])]),
      ])] : []),
      ...(worn(item) ? [h("div", "i42-end", [button("i42-reset", "Reset this card", () => resetCard(id))])] : []),
      h("div", "i42-end", [
        ...(isWidget(id) ? [button("", "Duplicate", () => add(typeOf(id), item))] : []),
        button("", isWidget(id) ? "Remove card" : "Hide card", () => remove(id)),
      ]),
    ];
  }

  let fieldCount = 0;
  function field(id, f, o) {
    const key = `field-${f.key}`;
    const name = `i42-field-${++fieldCount}`;
    const value = o[f.key] ?? f.base ?? "";
    const set = (next, tag, redraw = true) => { setOption(id, f.key, next, tag); if (redraw) drawPanel(); };
    const label = (node) => { node.id = name; node.dataset.key = key; const text = h("label", "", f.label); text.htmlFor = name; return text; };
    const input = (type, extra) => { const node = h("input", ""); Object.assign(node, { type, ...extra }); return node; };

    if (f.type === "choice") {
      const group = h("div", "i42-choice", f.options.map(([v, text]) => {
        const choice = button("", text, () => set(v));
        choice.setAttribute("aria-pressed", String((o[f.key] ?? "") === v));
        choice.dataset.key = `${key}-${v}`;
        return choice;
      }));
      group.setAttribute("role", "group");
      group.setAttribute("aria-label", f.label);
      return h("div", "i42-field", [h("span", "", f.label), group]);
    }
    if (f.type === "check" || f.type === "on") {
      const box = input("checkbox", { checked: f.type === "on" ? o[f.key] !== false : Boolean(value) });
      const text = label(box);
      box.addEventListener("change", () => setOption(id, f.key, f.type === "on" ? (box.checked ? undefined : false) : box.checked === Boolean(f.base) ? undefined : box.checked));
      return h("div", "i42-field row", [text, box]);
    }
    if (f.type === "range") {
      const range = input("range", { min: f.min, max: f.max, value });
      const text = label(range);
      const shown = h("span", "", `${value} ${f.unit}`);
      range.addEventListener("input", () => { shown.textContent = `${range.value} ${f.unit}`; set(Number(range.value), key + id, false); });
      return h("div", "i42-field", [h("div", "i42-field row", [text, shown]), range]);
    }
    if (f.type === "parts") {
      const hidden = o.hide ?? [];
      return h("fieldset", "i42-parts", [h("legend", "", f.label), ...f.options.map(([part, text]) => {
        const box = input("checkbox", { checked: !hidden.includes(part) });
        box.dataset.key = `${key}-${part}`;
        box.addEventListener("change", () => set(box.checked ? (o.hide ?? []).filter((p) => p !== part) : [...(o.hide ?? []), part]));
        return h("label", "", [box, h("span", "", text)]);
      })]);
    }
    if (f.type === "color") {
      const swatches = [["", "Same as the page"], ["#3b82e0", "Blue"], ["#e0574f", "Red"], ["#e08a2e", "Orange"], ["#3fa65a", "Green"], ["#d1579b", "Pink"], ["#8b6fe0", "Purple"]].map(([v, text]) => {
        const dot = button("", "", () => set(v), text);
        dot.setAttribute("aria-pressed", String((o.color ?? "") === v));
        dot.dataset.key = `${key}-${v}`;
        dot.style.setProperty("--c", v || "var(--i-seed)");
        return dot;
      });
      const custom = input("color", { value: o.color || "#7c9cf0" });
      custom.setAttribute("aria-label", "Another colour");
      custom.dataset.key = `${key}-custom`;
      custom.addEventListener("input", () => set(custom.value, key + id, false));
      return h("div", "i42-field", [h("span", "", f.label), h("div", "i42-dots", [...swatches, custom])]);
    }
    if (f.type === "links") {
      const list = o.links ?? defOf(id).read({}, id).map((pair) => [...pair]);
      const write = (next, redraw, tag) => { setOption(id, "links", next, tag); if (redraw) drawPanel(); };
      return h("div", "i42-field i42-links", [...list.map(([text, url], i) => {
        const patch = (j, v) => { const now = copy(optionsOf(edit.items.find((item) => item.id === id)).links ?? list); now[i][j] = v; write(now, false, `link ${i} ${j}`); };
        const nameInput = input("text", { value: text, placeholder: "Name", maxLength: 30 });
        const urlInput = input("url", { value: url, placeholder: "https://" });
        nameInput.setAttribute("aria-label", `Name of shortcut ${i + 1}`);
        urlInput.setAttribute("aria-label", `Address of shortcut ${i + 1}`);
        nameInput.addEventListener("input", () => patch(0, nameInput.value));
        urlInput.addEventListener("change", () => { if (urlInput.value && !/^https?:\/\//i.test(urlInput.value)) urlInput.value = `https://${urlInput.value}`; patch(1, urlInput.value); });
        return h("div", "", [nameInput, urlInput, button("", [icon("close")], () => write(list.filter((_, j) => j !== i), true), `Remove ${text || "shortcut"}`)]);
      }), button("i42-wide", "Add a shortcut", () => write([...list, ["", ""]], true))]);
    }
    if (f.type === "area") {
      const area = h("textarea", "");
      Object.assign(area, { value, maxLength: f.max, rows: 6, placeholder: f.placeholder });
      area.dataset.key = key;
      area.id = `i42-${key}`;
      const name = h("label", "", f.label);
      name.htmlFor = area.id;
      area.addEventListener("input", () => setOption(id, f.key, area.value.trim() ? area.value : undefined, key + id));
      return h("div", "i42-field", [name, area]);
    }
    const line = input(f.type, { value, ...(f.placeholder ? { placeholder: f.placeholder } : {}), ...(f.type === "number" ? { min: f.min, max: f.max } : {}), ...(f.type === "text" ? { maxLength: 60 } : {}) });
    const text = label(line);
    line.addEventListener("input", () => {
      const next = f.type === "number" ? (line.value ? Math.max(f.min, Math.min(f.max, Number(line.value))) : undefined) : line.value.trimStart();
      setOption(id, f.key, next, key + id);
      // Le compteur part du jour où la date est choisie : c'est ce qui remplit son anneau.
      if (f.type === "date") setOption(id, "from", new Date().setHours(0, 0, 0, 0), key + id);
    });
    return h("div", `i42-field${f.type === "number" ? " row" : ""}`, [text, line]);
  }

  // ---------- Ajouter une carte ----------
  function gallery() {
    const entry = (type, item, hint, text) => {
      const node = button("i42-entry", [preview(item, styleOf(item)), h("div", "", [h("strong", "", defOf(type).name), h("span", "", hint)])], () => add(type), `${text} ${defOf(type).name}`);
      node.removeAttribute("title");
      node.dataset.key = `add-${type}`;
      return node;
    };
    const gone = Object.keys(CARDS).filter((type) => CARDS[type].pages.includes(page) && !edit.items.some((item) => item.id === type && (elementOf(item) || !CARDS[type].setting)));
    const fresh = Object.keys(WIDGETS).filter((type) => (WIDGETS[type].pages ?? [page]).includes(page));
    return [
      ...(gone.length ? [section("Hidden cards", [h("div", "i42-gallery", gone.map((type) => entry(type, { id: type }, "Put it back on the page", "Show")))])] : []),
      section("New cards", [h("div", "i42-gallery", fresh.map((type) => entry(type, { id: type }, WIDGETS[type].hint, "Add")))]),
    ];
  }
  const SIZES = { banner: [24, 20], milestone: [24, 21], agenda: [9, 44], evals: [8, 22], projects: [8, 22], friends: [6, 44], logtime: [24, 30], wins: [8, 26], skills: [8, 40], expertises: [8, 16], marks: [12, 46] };
  function add(type, like = null) {
    const def = defOf(type);
    const id = isWidget(type) ? `${type}-${Date.now().toString(36)}` : type;
    if (def.setting && I42.state[def.setting] !== true) {
      if (!(def.setting in edit.settings)) edit.settings[def.setting] = false;
      chrome.storage.sync.set({ [def.setting]: true });
    }
    const [w, height] = like ? [like.w, like.h] : def.size ?? SIZES[type];
    const base = withRows(edit.items).filter((item) => item.id !== id);
    // Première place libre assez large, de haut en bas ; sinon en bas de page.
    const taken = [...boxes].filter(([other]) => other !== id).map(([, box]) => box);
    const bottom = Math.max(0, ...taken.map((box) => box.y + box.h));
    let spot = { x: 0, y: bottom };
    search: for (const y of [...new Set([0, ...taken.map((box) => box.y + box.h)])].sort((a, b) => a - b)) {
      for (let x = 0; x + w <= COLUMNS; x += 1) if (!taken.some((box) => crosses(box, { x, y, w, h: height }))) { spot = { x, y }; break search; }
    }
    const item = { ...(like ? copy(like) : {}), id, ...spot, w, h: height };
    commit(settle(inOrder([...base, item])));
    edit.selected = id;
    requestAnimationFrame(() => {
      if (!edit) return;
      select(id);
      const node = elementOf(item);
      node?.scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" });
    });
    say(`${def.name} added.`);
  }

  // ---------- Mises en page toutes prêtes ----------
  const layout = (text) => text.trim().split("\n").map((line) => {
    const [id, x, y, w, height, s] = line.trim().split(/\s+/);
    return { id, x: +x, y: +y, w: +w, h: +height, ...(s ? { s } : {}) };
  });
  const PRESETS = {
    home: [
      { name: "Default", hint: "The page as it was", items: layout("banner 0 0 24 20\nmilestone 0 20 24 21\nagenda 0 41 9 44\nevals 9 41 8 22\nprojects 9 63 8 22\nfriends 17 41 7 44\nlogtime 0 85 24 32\nwins 0 117 9 26\nskills 9 117 8 34\nexpertises 17 117 7 16") },
      { name: "Compact", hint: "Everything on one screen", items: layout("banner 0 0 24 12 slim\nmilestone 0 12 8 17 count\nevals 8 12 8 17\nprojects 16 12 8 17 chips\nagenda 0 29 9 31 rows\nlogtime 9 29 9 31 week\nfriends 18 29 6 31 rows") },
      { name: "Focus", hint: "Your work first, nothing else", items: layout("banner 0 0 24 12 slim\nprojects 0 12 12 24 focus\nevals 12 12 12 24 next\ntodo-focus 0 36 8 30\ntimer-focus 8 36 8 30\nmilestone 16 36 8 30 dial") },
      { name: "Together", hint: "Your friends and the clusters first", items: layout("banner 0 0 24 26 cover\nfriends 0 26 16 22 faces\nfloors-together 16 26 8 22\nagenda 0 48 12 44 line\nevals 12 48 12 21 tiles\nprojects 12 69 12 23 tiles\nmilestone 0 92 24 20 path") },
    ],
    profile: [
      { name: "Default", hint: "The page as it was", items: layout("banner 0 0 24 27\nmilestone 0 27 24 21\nlogtime 0 48 12 29\nmarks 12 48 12 48\nskills 0 77 12 50\nprojects 12 96 12 31") },
      { name: "Portrait", hint: "Centred, one thing at a time", items: layout("banner 2 0 20 44 center\nmilestone 2 44 20 20 path\nskills 2 64 10 40 radar\nmarks 12 64 10 40\nlogtime 2 104 20 34") },
      { name: "Dashboard", hint: "All the figures at a glance", items: layout("banner 0 0 24 14 slim\nmilestone 0 14 7 30 dial\nlogtime 7 14 10 30 bars\nskills 17 14 7 60\nmarks 0 44 10 30 bars\nprojects 10 44 7 30") },
    ],
  };
  function layouts() {
    return [h("div", "i42-gallery", PRESETS[page].map(({ name, hint, items }, i) => {
      const rows = Math.max(...items.map((item) => item.y + item.h));
      const plan = h("div", "i42-plan", items.map((item) => {
        const box = h("i", "");
        Object.assign(box.style, { left: `${(item.x / 24) * 100}%`, top: `${(item.y / rows) * 100}%`, width: `${(item.w / 24) * 100}%`, height: `${(item.h / rows) * 100}%` });
        return box;
      }));
      const node = button("i42-entry", [plan, h("div", "", [h("strong", "", name), h("span", "", hint)])], () => {
        if (i === 0) reset(); else commit(copy(items));
        drawPanel();
        say(`${name} layout.`);
      }, `${name} layout`);
      node.removeAttribute("title");
      node.dataset.key = `layout-${i}`;
      return node;
    }))];
  }
  // ---------- Style du site ----------
  // tag : les pas d'un même curseur ne comptent que pour une annulation, et ne redessinent pas le panneau sous la souris.
  function wear(change, tag = "") {
    if (Object.entries(change).every(([key, value]) => JSON.stringify(I42.state[key]) === JSON.stringify(value))) return;
    if (!tag || tag !== edit.tag || Date.now() - edit.at > 1500) edit.undo.push(snapshot());
    Object.assign(edit, { tag, at: Date.now(), redo: [] });
    I42.wear(change);
    drawBar();
    if (!tag) drawPanel();
  }
  const COLORS = [["#d4d4d8", "Neutral"], ["#3b82e0", "Blue"], ["#e0574f", "Red"], ["#e08a2e", "Orange"], ["#3fa65a", "Green"], ["#d1579b", "Pink"]];
  function pick(key, label, options, value, set) {
    const group = h("div", `i42-choice${options.length > 4 ? " many" : ""}`, options.map(([v, text]) => {
      const node = button("", text, () => set(v));
      node.setAttribute("aria-pressed", String(v === value));
      node.dataset.key = `${key}-${v}`;
      return node;
    }));
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", label);
    return h("div", "i42-field", [h("span", "", label), group]);
  }
  function slide(key, label, { min, max, value, text }, set) {
    const range = Object.assign(h("input", ""), { type: "range", min, max, value, id: `i42-tune-${key}` });
    range.dataset.key = key;
    const shown = h("span", "", text(null));
    range.addEventListener("input", () => { shown.textContent = text(Number(range.value)); set(Number(range.value)); });
    range.addEventListener("change", () => drawPanel());
    const name = h("label", "", label);
    name.htmlFor = range.id;
    return h("div", "i42-field", [h("div", "i42-field row", [name, shown]), range]);
  }
  function colours(key, label, first, value, set) {
    const dots = [first, ...COLORS].map(([v, text]) => {
      const dot = button("", "", () => set(v), text);
      dot.setAttribute("aria-pressed", String(v === value));
      dot.dataset.key = `${key}-${v}`;
      dot.style.setProperty("--c", v.startsWith("#") ? v : "var(--i-seed)");
      return dot;
    });
    const custom = Object.assign(h("input", ""), { type: "color", value: value.startsWith("#") ? value : "#7c9cf0" });
    custom.setAttribute("aria-label", `${label}: another colour`);
    custom.dataset.key = `${key}-custom`;
    custom.addEventListener("input", () => set(custom.value, key));
    return h("div", "i42-field", [h("span", "", label), h("div", "i42-dots", [...dots, custom])]);
  }
  function looks() {
    const { LOOKS, MINI } = { LOOKS: globalThis.I42_LOOKS, MINI: globalThis.I42_MINI };
    const { look, shade } = I42.state;
    const now = LOOKS[look] ? look : "";
    const light = html.classList.contains("i42-light");
    const tabs = h("div", "i42-choice i42-tabs", [["", "Styles"], ["adjust", "Adjust"]].map(([tab, name]) => {
      const node = button("", name, () => { edit.tab = tab; panel.scrollTop = 0; drawPanel(); });
      node.setAttribute("aria-pressed", String((edit.tab ?? "") === tab));
      node.dataset.key = `tab-${tab}`;
      return node;
    }));
    if (edit.tab === "adjust") return [tabs, ...adjust(now)];
    const grid = h("div", "i42-styles i42-looks", Object.entries(LOOKS).map(([key, { en, shade: own }]) => {
      const node = button("", [MINI(key, key === now ? light : own === "light"), h("span", "", en)], () => { wear({ look: key, shade: shade === "system" ? shade : "" }); say(`${en} style.`); });
      node.setAttribute("aria-pressed", String(key === now));
      node.dataset.key = `look-${key}`;
      return node;
    }));
    return [
      tabs,
      h("p", "i42-note", now ? `${LOOKS[now].hint}. Your cards stay where they are.` : "Changes the look of the whole site. Your cards stay where they are."),
      grid,
    ];
  }
  // Réglages du style porté. Chaque style garde les siens.
  function adjust(now) {
    const { LOOKS, TUNES } = { LOOKS: globalThis.I42_LOOKS, TUNES: globalThis.I42_TUNES };
    const { state } = I42;
    const slot = now || "base";
    const tune = state.tunes?.[slot] ?? {};
    const set = (change, tag) => {
      const next = { ...(I42.state.tunes?.[slot] ?? {}), ...change };
      for (const key in next) if (next[key] === "" || next[key] === undefined || (key === "tint" && !next[key])) delete next[key];
      const tunes = { ...I42.state.tunes, [slot]: next };
      if (!Object.keys(next).length) delete tunes[slot];
      wear({ tunes }, tag);
    };
    const list = (keys) => TUNES.filter(({ key }) => keys.includes(key)).map(({ key, en, options }) => pick(key, en, options.map(([v, , text]) => [v, text]), tune[key] ?? "", (v) => set({ [key]: v })));
    const bright = now
      ? pick("shade", "Brightness", [["dark", "Dark"], ["light", "Light"], ["system", "System"]], state.shade || LOOKS[now].shade, (v) => wear({ shade: v === LOOKS[now].shade ? "" : v }))
      : pick("theme", "Brightness", [["dark", "Black"], ["gray", "Grey"], ["light", "Light"], ["system", "System"]], state.theme, (v) => wear({ theme: v }));
    const corners = now
      ? slide("r", "Corners", { min: 0, max: 32, value: tune.r ?? 14, text: (v) => (v ?? tune.r) === undefined ? "Style's own" : `${v ?? tune.r} px` }, (v) => set({ r: v }, "r"))
      : slide("r", "Corners", { min: 0, max: 32, value: state.radius, text: (v) => `${v ?? state.radius} px` }, (v) => wear({ radius: v }, "r"));
    const back = button("i42-wide", "Reset this style", () => { set(Object.fromEntries(Object.keys(tune).map((key) => [key, ""]))); say("This style is back to its own look."); });
    back.dataset.key = "tune-reset";
    back.disabled = !Object.keys(tune).length;
    return [
      h("p", "i42-note", `For the ${LOOKS[now].en} style. Each style keeps its own adjustments.`),
      section("Colours", [
        bright,
        colours("accent", "Main colour", ["auto", "My coalition"], state.accent, (v, tag) => wear({ accent: v }, tag)),
        ...(LOOKS[now].seeded ? [] : [
          slide("tint", "Background tint", { min: 0, max: 100, value: tune.tint ?? 0, text: (v) => `${v ?? tune.tint ?? 0} %` }, (v) => set({ tint: v }, "tint")),
          ...(tune.tint ? [colours("hue", "Tint colour", ["", "Same as the main colour"], tune.hue ?? "", (v, tag) => set({ hue: v }, tag))] : []),
        ]),
        ...list(["page"]),
      ]),
      section("Shapes", [...list(["cards"]), corners, pick("density", "Spacing", [["0.75", "Compact"], ["1", "Normal"], ["1.25", "Airy"]], state.density, (v) => wear({ density: v }))]),
      section("Text", list(["text", "titles", "head", "weight"])),
      section("Charts", list(["bars", "fill", "paint", "days"])),
      h("div", "i42-end", [back]),
    ];
  }

  // Retour exact à la vue par défaut : on la réaffiche, puis on la mesure.
  function reset() {
    const items = edit.items;
    for (const node of $$(".i42-tools")) node.remove();
    clear(container());
    needs.clear();
    const fresh = measure();
    edit.pristine = JSON.stringify(fresh);
    edit.items = items;
    commit(fresh);
  }

  // Une seule carte : son style, ses couleurs et sa hauteur d'origine. Elle garde sa place, et ce que la personne y a écrit.
  const LOOK = ["bg", "size", "color", "title", "grow"];
  const plainOptions = (item) => (isWidget(item.id) ? Object.fromEntries(Object.entries(optionsOf(item)).filter(([key]) => !LOOK.includes(key))) : {});
  const firstStyle = (id) => Object.keys(defOf(id).styles)[0];
  const worn = (item) => styleOf(item) !== firstStyle(item.id) || Object.keys(optionsOf(item)).length > Object.keys(plainOptions(item)).length;
  function resetCard(id) {
    const item = edit.items.find((one) => one.id === id);
    const o = plainOptions(item);
    const h0 = isWidget(id) ? defOf(id).size?.[1] : PRESETS[page][0].items.find((one) => one.id === id)?.h;
    change(id, { s: firstStyle(id), o: Object.keys(o).length ? o : undefined, h: h0 ?? item.h });
    drawPanel();
    say(`${defOf(id).name} is back to its default look.`);
  }

  // ---------- Démarrage ----------
  new MutationObserver(() => I42.refresh()).observe(html, { childList: true, subtree: true });
  addEventListener("resize", () => { I42.refresh(); if (edit) drawBar(); });
  document.addEventListener("readystatechange", I42.refresh);
  setTimeout(I42.refresh, 6100); // fin de l'attente des données
  setInterval(() => {
    if (document.hidden) return;
    for (const item of shownItems() ?? []) {
      const def = defOf(item.id);
      const node = def.tick && widgets.get(item.id);
      const view = node && $(".i42-view", node);
      if (view) def.tick(view, optionsOf(item), item.id);
    }
  }, 1000);
  setInterval(() => { if (!document.hidden) I42.refresh(); }, 3e4);
  document.addEventListener("visibilitychange", I42.refresh);

  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (message !== "customize") return;
    const me = I42.myLogin();
    reply(mine() ? Boolean(container()) : me && `/users/${encodeURIComponent(me)}`); // chez quelqu'un d'autre : le popup ouvre ton profil
    enter();
  });
  const fromLink = () => {
    if (location.hash !== "#customize") return;
    history.replaceState(null, "", location.pathname);
    if (!edit) setTimeout(enter, 600);
  };
  if (document.readyState === "complete") fromLink(); else addEventListener("load", fromLink);
  addEventListener("hashchange", fromLink);
})();
