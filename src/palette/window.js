// Recherche rapide (Cmd+K, Ctrl+K ailleurs que sur Mac) : la fenêtre et le clavier.
// Avant la première ouverture, il n'y a qu'un écouteur de touches et la lecture d'un réglage.
(() => {
  const { palette: P } = I42;
  const { el, svg, button } = I42.dom;
  const MAC = /Mac|iP(hone|ad|od)/.test(navigator.platform);
  const CODE = ".ace_editor, .CodeMirror, .cm-editor, .monaco-editor"; // Cmd+K y a déjà un sens
  const ICONS = {
    home: "M4 11l8-7 8 7v8a1 1 0 01-1 1h-4v-6H9v6H5a1 1 0 01-1-1z", user: "M12 11.5a4 4 0 100-8 4 4 0 000 8zM4.5 20.5a7.5 7.5 0 0115 0",
    list: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01", graph: "M12 14.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM12 21a9 9 0 100-18 9 9 0 000 18z",
    clock: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3.5 2", map: "M9 4L3.5 6.5v13L9 17l6 3 5.5-2.5v-13L15 7zM9 4v13M15 7v13",
    calendar: "M5 5.5h14a1 1 0 011 1V19a1 1 0 01-1 1H5a1 1 0 01-1-1V6.5a1 1 0 011-1zM4 10h16M8.5 3v4M15.5 3v4",
    chat: "M5 5h14a1 1 0 011 1v9a1 1 0 01-1 1h-7l-5 4v-4H5a1 1 0 01-1-1V6a1 1 0 011-1z", bell: "M6 16V11a6 6 0 0112 0v5l1.5 2h-15zM10 21h4",
    video: "M5 5h14a1.5 1.5 0 011.5 1.5v11A1.5 1.5 0 0119 19H5a1.5 1.5 0 01-1.5-1.5v-11A1.5 1.5 0 015 5zM10 9v6l5-3z",
    bag: "M6 8h12l1 12H5zM9 8V7a3 3 0 016 0v1", book: "M12 7c-2-1.5-4.5-2-8-2v13c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2V5c-3.5 0-6 .5-8 2zM12 7v13",
    pencil: "M5 19l1-4L16 5l3 3L9 18zM13.5 7.5l3 3", open: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5",
    project: "M12 3.5l7.5 4.25v8.5L12 20.5l-7.5-4.25v-8.5zM4.5 7.75L12 12l7.5-4.25M12 12v8.5",
    link: "M10 14a4 4 0 005.7 0l3-3A4 4 0 0013 5.3l-1 1M14 10a4 4 0 00-5.7 0l-3 3A4 4 0 0011 18.7l1-1", grid: "M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z",
    drop: "M12 3.5s6 6.2 6 10.5a6 6 0 01-12 0c0-4.3 6-10.5 6-10.5z", search: "M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM15.5 15.5L20 20",
    sun: "M12 16a4 4 0 100-8 4 4 0 000 8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4",
    moon: "M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z", enter: "M19 6v5a2 2 0 01-2 2H6M10 9l-4 4 4 4", shift: "M12 4.5l7 8h-4V19H9v-6.5H5z",
  };
  const icon = (name) => svg("svg", { class: "k-icon", viewBox: "0 0 24 24", "aria-hidden": "true" }, [svg("path", { d: ICONS[name] ?? ICONS.link })]);
  // Entrée et Maj sont dessinées : leurs signes manquent dans beaucoup de polices.
  const key = (text) => el("kbd", "k-key", ICONS[text] ? [icon(text)] : text, { "aria-hidden": "true" });

  let ui = null; // la fenêtre ouverte : { box, input, list, foot, data, groups, rows, at, moved, looks }

  // ---------- Dessin ----------
  function face(item) {
    if (item.kind === "look") I42.late.need("+mini");
    if (item.kind === "look") return globalThis.I42_MINI(item.look, item.light);
    const mark = el("span", "k-mark", [icon(item.icon)]);
    if (item.photo) {
      const image = el("img", "", null, { alt: "" });
      image.onload = () => { mark.classList.add("photo"); mark.replaceChildren(image); }; // l'icône reste si la photo manque
      image.src = item.photo;
    }
    return mark;
  }

  // Un vrai lien quand il y a une adresse : le clic du milieu et le menu du navigateur marchent.
  let count = 0;
  function row(item) {
    const label = el("span", "k-label", [el("span", "k-name", item.name)]);
    if (item.hint) label.append(el("span", "k-hint", item.hint));
    const side = el("span", `k-side ${item.tone ?? ""}`, item.side ?? "");
    if (Number.isFinite(item.mark)) side.append(el("b", "", String(item.mark)));
    const node = el(item.url ? "a" : "div", "k-row", [face(item), label], { role: "option", id: `i42-palette-${++count}`, "aria-selected": "false", tabindex: "-1" });
    if (item.url) Object.assign(node, { href: item.url, draggable: false });
    if (item.second) node.append(el("span", "k-seat", item.second.label, { title: item.second.name }));
    if (side.textContent || item.kind === "person") node.append(side); // le nom d'une personne arrive après son login
    node.append(key("enter"));
    return node;
  }

  function draw() {
    const text = ui.input.value;
    const looks = ui.looks;
    const groups = !ui.data ? [] : looks ? [["", text.trim() ? P.rank(looks.items, text) : looks.items]]
      : text.trim() ? P.results(ui.data, text) : P.start(ui.data);
    ui.groups = groups.map(([title, items], g) => {
      const head = title ? el("div", "k-title", title, { id: `i42-palette-group-${g}`, role: "presentation" }) : null;
      const node = el("div", "k-group", null, { role: "group", ...(title ? { "aria-labelledby": `i42-palette-group-${g}` } : {}) });
      return fill({ node, head, rows: [] }, items);
    });
    ui.rows = ui.groups.flatMap(({ rows }) => rows);
    ui.list.replaceChildren(...ui.groups.map(({ node }) => node));
    if (looks && !ui.rows.length) ui.list.append(el("p", "k-none", "No style with this name."));
    ui.list.scrollTop = 0;
    ui.at = -1;
    ui.moved = false;
    // Dans les styles, on part de celui qui est porté.
    select(looks && !text.trim() ? Math.max(0, ui.rows.findIndex(({ item }) => item.side === "Current")) : 0);
  }

  // Pose les lignes d'un groupe. Celles qui y sont déjà restent en place : un clic commencé dessus aboutit, leur photo ne clignote pas.
  function fill(group, items) {
    const { node, head } = group;
    const before = group.rows;
    group.rows = items.map((item) => {
      const old = before.find((other) => other.item.id === item.id);
      if (old && old.item.side !== item.side) old.node.querySelector(".k-side").textContent = item.side;
      return { item, node: old?.node ?? row(item) };
    });
    for (const old of before) if (!group.rows.some((now) => now.node === old.node)) old.node.remove();
    let next = node.firstChild;
    for (const child of items.length && head ? [head, ...group.rows.map((now) => now.node)] : group.rows.map((now) => now.node)) {
      if (child === next) next = next.nextSibling; else node.insertBefore(child, next);
    }
    if (!items.length) head?.remove();
    return group;
  }

  // Des personnes sont arrivées pour le texte affiché. La ligne qu'on a choisie le reste, à la même hauteur de l'écran si la liste peut défiler.
  function arrive() {
    if (!ui?.data || ui.looks || !ui.input.value.trim()) return;
    const held = ui.rows[ui.at];
    const heightOf = () => held.node.getBoundingClientRect().top;
    const was = ui.moved && held ? heightOf() : 0;
    P.results(ui.data, ui.input.value).forEach(([, items], g) => fill(ui.groups[g], items));
    ui.rows = ui.groups.flatMap(({ rows }) => rows);
    const same = ui.rows.findIndex(({ node }) => node === held?.node);
    const at = !ui.moved || !held ? 0 : same >= 0 ? same : Math.max(0, ui.rows.findIndex(({ item }) => item.id === held.item.id));
    if (at === same) ui.at = at;
    else { held?.node.setAttribute("aria-selected", "false"); ui.at = -1; select(at, false); }
    if (ui.moved && same >= 0) ui.list.scrollTop += heightOf() - was;
  }
  function typed() {
    draw();
    P.people.search(ui.looks ? "" : ui.input.value, arrive);
  }

  function select(at, scroll = true) {
    if (at === ui.at) return;
    ui.rows[ui.at]?.node.setAttribute("aria-selected", "false");
    ui.at = at;
    const { item, node } = ui.rows[at] ?? {};
    if (!node) { ui.input.removeAttribute("aria-activedescendant"); ui.foot.replaceChildren(); return; }
    node.setAttribute("aria-selected", "true");
    ui.input.setAttribute("aria-activedescendant", node.id);
    // La première ligne montre aussi le titre de son groupe.
    if (scroll && at) node.scrollIntoView({ block: "nearest" });
    else if (scroll) ui.list.scrollTop = 0;
    if (ui.looks) ui.looks.preview(item);
    drawFoot(item);
  }

  // Les mêmes gestes qu'au clavier, en boutons : ils servent aussi au doigt.
  function drawFoot(item) {
    const act = (name, keys, how) => button("k-act", [name, ...keys.map(key)], () => choose(ui.rows[ui.at].item, how));
    const inside = ui.foot.contains(document.activeElement);
    ui.foot.replaceChildren(
      act(ui.looks ? "Keep this style" : item.url ? "Open" : "Choose", ["enter"], {}),
      ...(item.url ? [act("New tab", [MAC ? "⌘" : "Ctrl", "enter"], { tab: true })] : []),
      ...(item.second ? [act(item.second.name, ["shift", "enter"], { second: true })] : []),
    );
    if (inside) ui.input.focus(); // le bouton qui avait le focus vient d'être remplacé
  }

  // ---------- Gestes ----------
  function choose(item, { tab = false, second = false } = {}) {
    if (item.open === "looks") { P.remember(item, ui.data.recent); return showLooks(); }
    if (item.kind === "look") { const { looks } = ui; ui.looks = null; close(); looks.keep(item); return; }
    P.remember(item, ui.data.recent);
    close();
    if (item.run) return item.run();
    const url = second && item.second ? item.second.url : item.url;
    if (tab) open(url, "_blank", "noopener"); else location.assign(url);
  }

  function showLooks() {
    ui.looks = P.looks(ui.data.own);
    ui.box.classList.add("looks");
    ui.input.value = "";
    ui.input.placeholder = "Pick a style";
    typed();
    ui.input.focus();
  }
  // Un cran en arrière : des styles vers la recherche, puis fermer.
  function back() {
    if (!ui.looks) return close();
    ui.looks.restore();
    ui.looks = null;
    ui.box.classList.remove("looks");
    ui.input.value = "";
    ui.input.placeholder = HINT;
    typed();
    ui.input.focus();
  }

  const HINT = "Page, project or person";
  function show() {
    if (!document.body) return;
    const before = document.activeElement;
    const input = el("input", "k-input", null, {
      type: "text", placeholder: HINT, role: "combobox", "aria-label": "Quick search", "aria-expanded": "true", "aria-autocomplete": "list",
      "aria-controls": "i42-palette-list", autocomplete: "off", autocapitalize: "off", autocorrect: "off", spellcheck: "false", enterkeyhint: "go",
    });
    const list = el("div", "k-list", null, { id: "i42-palette-list", role: "listbox", "aria-label": "Results", tabindex: "-1" });
    const foot = el("div", "k-foot");
    const esc = button("k-esc", [key("esc")], back, "Close");
    const box = el("dialog", "i42-palette", [el("div", "k-top", [icon("search"), input, esc]), list, foot], { "aria-label": "Quick search" });
    ui = { box, input, list, foot, before, data: null, groups: [], rows: [], at: -1, moved: false, looks: null };

    input.addEventListener("input", typed);
    list.addEventListener("pointermove", (e) => { const at = rowOf(e); if (at >= 0) { ui.moved = true; select(at, false); } });
    list.addEventListener("click", (e) => {
      const at = rowOf(e);
      if (at < 0) return;
      e.preventDefault();
      choose(ui.rows[at].item, { tab: e.metaKey || e.ctrlKey, second: Boolean(e.target.closest(".k-seat")) });
    });
    list.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") e.preventDefault(); }); // le champ garde le curseur
    // Clic dehors : appuyé et relâché sur le fond, pas une sélection de texte qui déborde.
    let outside = false;
    box.addEventListener("pointerdown", (e) => { outside = e.target === box; });
    box.addEventListener("click", (e) => { if (e.target === box && outside) close(); });
    box.addEventListener("cancel", (e) => { e.preventDefault(); back(); }); // geste « retour » du téléphone
    box.addEventListener("close", () => { if (ui?.box === box) close(); }); // fermée par le navigateur
    // Rien de ce qui se passe ici ne remonte aux scripts de la page.
    for (const type of ["click", "auxclick", "pointerdown", "mousedown", "pointerup", "mouseup", "input", "change", "focusin", "focusout", "paste"]) {
      box.addEventListener(type, (e) => e.stopPropagation());
    }

    document.body.append(box);
    box.showModal();
    input.focus();
    const mine = ui;
    P.load().then((data) => { if (ui === mine) { ui.data = data; draw(); } });
  }
  const rowOf = (e) => { const node = e.target.closest?.(".k-row"); return node ? ui.rows.findIndex((r) => r.node === node) : -1; };

  function close() {
    if (!ui) return;
    const { box, before, looks } = ui;
    ui = null; // d'abord : fermer la fenêtre rappelle cette fonction
    P.people.search("");
    looks?.restore();
    box.close();
    box.remove();
    if (before?.isConnected && before !== document.body && document.activeElement !== before) before.focus({ preventScroll: true });
  }

  // ---------- Clavier ----------
  let allowed = true;
  const held = new Set(); // touches prises ici : la page ne doit pas voir leur relâchement non plus
  // Sur un clavier non latin, la touche K donne une autre lettre : on regarde alors sa place.
  const isShortcut = (e) => (MAC ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey) && !e.shiftKey && !e.altKey
    && (e.key.toLowerCase() === "k" || (e.code === "KeyK" && !/^[a-z]$/i.test(e.key)));

  function pressed(e) {
    if (e.isComposing) return;
    const move = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (isShortcut(e) || e.key === "Escape") {
      e.preventDefault();
      if (!e.repeat) (e.key === "Escape" ? back : close)();
    } else if (move) {
      e.preventDefault();
      const count = ui.rows.length;
      ui.input.focus();
      if (count) { ui.moved = true; select((ui.at + move + count) % count); }
    } else if (e.key === "Enter" && e.target === ui.input) {
      e.preventDefault();
      const item = ui.rows[ui.at]?.item;
      if (item && !e.repeat) choose(item, { tab: e.metaKey || e.ctrlKey, second: e.shiftKey });
    } else if (e.key === "Backspace" && ui.looks && !ui.input.value && !e.repeat) {
      e.preventDefault();
      back();
    }
  }
  addEventListener("keydown", (e) => {
    if (!e.key) return; // remplissage automatique du navigateur
    if (ui) {
      e.stopImmediatePropagation();
      held.add(e.code);
      return pressed(e);
    }
    held.delete(e.code);
    if (!isShortcut(e) || !allowed || !I42.state.on || e.target.closest?.(CODE)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    held.add(e.code);
    if (!e.repeat) show();
  }, true);
  addEventListener("keypress", (e) => { if (ui) e.stopImmediatePropagation(); }, true);
  addEventListener("keyup", (e) => { if (held.delete(e.code) || ui) e.stopImmediatePropagation(); }, true);

  // Coupée depuis le popup, ou extension coupée : la fenêtre ouverte se ferme.
  chrome.storage.sync.get({ palette: true }, (saved) => { allowed = saved?.palette !== false; });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync") return;
    if (changes.palette) allowed = changes.palette.newValue !== false;
    if (!allowed || changes.on?.newValue === false) close();
  });
})();
