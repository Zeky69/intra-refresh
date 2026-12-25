// Holy Graph : le panneau « Customize graph ».
(() => {
  const G = I42.graph;
  if (!G) return;
  const { el } = I42.dom;
  const S = G.state;
  const { CHOICES, SHOWN, TINTS, READY, cleanLook, chosen, show } = G;

  // keep : à enregistrer. Faux quand le réglage vient d'un autre onglet.
  function change(next, keep = true) {
    S.look = cleanLook(next);
    dress();
    if (S.plan?.raw) show(S.plan.raw);
    if (!keep) return;
    clearTimeout(S.saving);
    S.saving = setTimeout(() => {
      S.saving = 0;
      try {
        const holy = chosen();
        if (Object.keys(holy).length) chrome.storage.sync.set({ holy }); else chrome.storage.sync.remove("holy");
      } catch {}
    }, 250);
  }
  // Couleur des projets faits : l'accent du style, ou celle choisie ici, avec un signe toujours lisible dessus.
  function dress() {
    const { ui, look } = S;
    if (!ui) return;
    const [r, g, b] = (look.tint.match(/[\da-f]{2}/gi) ?? []).map((part) => {
      const v = parseInt(part, 16) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    const sign = look.tint && (0.2126 * r + 0.7152 * g + 0.0722 * b > 0.19 ? "#0c1416" : "#fff");
    for (const [name, value] of [["--g-accent", look.tint], ["--g-on", sign]]) {
      if (value) ui.box.style.setProperty(name, value); else ui.box.style.removeProperty(name);
    }
    if (!ui.panel.hidden) fillPanel();
  }

  function toggle(open) {
    const { ui } = S;
    ui.panel.hidden = !open;
    ui.tune.setAttribute("aria-expanded", String(open));
    if (!open) return ui.tune.focus({ preventScroll: true });
    fillPanel();
    ui.panel.querySelector("button")?.focus({ preventScroll: true });
    if (ui.panel.offsetTop > ui.frame.offsetTop + 10) ui.panel.scrollIntoView({ block: "nearest" });
  }
  const same = (one) => Object.entries(cleanLook(one)).every(([key, value]) => S.look[key] === value);
  // Mis à jour sur place : le bouton qu'on vient de presser garde le focus.
  function fillPanel() {
    const { ui, look } = S;
    if (!ui.panel.children.length) buildPanel(ui);
    for (const row of ui.panel.children) if (row.core) row.hidden = S.plan?.core === false; // sans tronc commun, ces réglages n'ont pas d'effet
    for (const node of ui.panel.querySelectorAll("button")) if (node.test) node.setAttribute("aria-pressed", String(node.test()));
    const other = look.tint && !TINTS.some(([value]) => value === look.tint);
    ui.picker.classList.toggle("on", Boolean(other));
    if (look.tint) ui.picker.value = look.tint;
    ui.reset.disabled = same({});
  }

  // Un bouton du panneau. test : est-il actif en ce moment ?
  function press(text, action, test) {
    const node = el("button", "", text, { type: "button" });
    node.addEventListener("click", action);
    node.test = test;
    return node;
  }
  const group = (title, className, nodes) =>
    el("div", "i42-graph-row", [el("span", "", title), el("div", className, nodes)], { role: "group", "aria-label": title });
  function choiceRow([key, title, ...values]) {
    const shown = SHOWN[key] ? SHOWN[key].map((one) => values.find(([value]) => value === one)) : values;
    const row = group(title, "i42-floors", shown.map(([value, text]) => press(text, () => change({ ...S.look, [key]: value }), () => S.look[key] === value)));
    row.core = ["rings", "steps", "around"].includes(key);
    return row;
  }
  function tintButton([value, name]) {
    const node = press("", () => change({ ...S.look, tint: value }), () => S.look.tint === value);
    node.style.setProperty("--tint", value || "var(--i-accent)");
    node.title = name;
    node.setAttribute("aria-label", name);
    return node;
  }
  function buildPanel(ui) {
    ui.picker = el("input", "", null, { type: "color", "aria-label": "Another colour", title: "Another colour" });
    ui.picker.addEventListener("input", () => change({ ...S.look, tint: ui.picker.value }));
    const close = el("button", "i42-graph-close", "Close", { type: "button" });
    close.addEventListener("click", () => toggle(false));
    ui.reset = el("button", "i42-graph-tune", "Reset", { type: "button" });
    ui.reset.addEventListener("click", () => change({}));
    ui.panel.append(
      el("div", "i42-graph-panel-head", [el("strong", "", "Customize graph"), close]),
      group("Start from", "i42-graph-ready", READY.map(([name, set]) => press(name, () => change(set), () => same(set)))),
      ...CHOICES.map(choiceRow),
      group("Finished projects", "i42-graph-tints", [...TINTS.map(tintButton), ui.picker]),
      ui.reset,
    );
  }

  Object.assign(G, { change, dress, toggle, fillPanel });
})();
