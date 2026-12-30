// Page à la carte : rendu de la page entière, et retour à la vue d'origine.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { $, $$, el: h } = I42.dom;
  const { CARDS } = I42;
  const { state, grid, page, ROW, WIDE, defOf, isWidget, optionsOf, floats, grows, nameOf, container, elementOf, switchedOff } = B;
  const { setData, setStyle, strip, paint, measureNeeds, place } = B;
  const { needs, widgets } = state;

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

  // Nouvelles cartes : créées ici, retirées dès qu'elles quittent la liste.
  function syncWidgets(root, list) {
    for (const item of list) {
      if (!isWidget(item.id) || switchedOff(item.id)) continue;
      let node = widgets.get(item.id);
      if (!node) widgets.set(item.id, node = h("section", `i42-widget${defOf(item.id).bare ? " bare" : ""}`));
      if (node.getAttribute("aria-label") !== nameOf(item)) node.setAttribute("aria-label", nameOf(item));
      if (node.parentElement !== root) root.append(node);
    }
    for (const [id, node] of widgets) if (switchedOff(id) || !list.some((item) => item.id === id)) { node.remove(); widgets.delete(id); }
  }

  // Cartes d'origine qui ne sont pas dans la liste : masquées.
  function hideMissing(list) {
    for (const type in CARDS) {
      if (!CARDS[type].pages.includes(page)) continue;
      const node = CARDS[type].find(page);
      if (!node) continue;
      const off = !list.some((item) => item.id === type);
      if (off) strip(node);
      setData(node, "i42Off", off);
    }
  }

  function arrange(root, list, nodes) {
    // Une carte absente garde sa place pendant le chargement, puis les autres remontent.
    const loaded = document.readyState === "complete";
    const flow = list.filter((item) => !floats(item) && (nodes.get(item.id) || !loaded));
    const width = root.clientWidth;
    const wide = width >= WIDE;
    const measured = flow.filter((item) => nodes.get(item.id) && (!wide || grows(item)));
    const apply = () => {
      state.boxes = wide ? grid.stack(grid.inOrder(flow)) : grid.narrow(flow, width);
      for (const item of flow) { const node = nodes.get(item.id); if (node) place(node, state.boxes.get(item.id)); }
    };
    for (const item of measured) needs.delete(item.id);
    apply();
    if (!measured.length) return;
    const read = (items) => { const found = measureNeeds(items.map((item) => nodes.get(item.id))); return items.map((item, i) => [item, found[i]]); };
    for (const [item, need] of read(measured)) needs.set(item.id, need);
    apply();
    // Un contenu qui suit la hauteur de sa carte (anneau, grand chiffre) a grandi avec elle : on regarde encore, deux fois au plus.
    const whole = measured.filter((item) => defOf(item.id).whole);
    for (let turn = 0; turn < 2; turn++) {
      const short = read(whole).filter(([item, need]) => need > state.boxes.get(item.id).h);
      if (!short.length) break;
      for (const [item, need] of short) needs.set(item.id, need);
      apply();
    }
  }

  // Le reste de la page (menu du haut, mentions légales) se met au-dessus ou en dessous des cartes.
  function placeRest(root) {
    const rows = Math.max(1, ...[...state.boxes.values()].map((box) => box.y + box.h));
    setStyle(root, "grid-template-rows", `auto repeat(${rows}, ${ROW}px) auto`);
    let after = false;
    for (const node of gridChildren(root)) {
      if (node.dataset.i42Card || "i42Off" in node.dataset) { after = true; continue; }
      if (node.matches(".i42-slot, script, style, #link-skill-chart")) continue;
      const area = after ? `${rows + 2} / 1 / auto / -1` : "1 / 1 / auto / -1";
      if (node.dataset.i42Rest !== area) { node.dataset.i42Rest = area; node.style.setProperty("grid-area", area, "important"); }
    }
  }
  function gridChildren(root) {
    return [...root.children].flatMap((node) => (node.matches(".container-fullsize, .container-fullsize > .row") ? gridChildren(node) : [node]));
  }

  // Les graphiques du site (compétences) prennent la taille de leur carte sur cet évènement.
  let sizes = "";
  function tellSite(list, nodes) {
    const now = list.filter(B.isPlain).map((item) => { const node = nodes.get(item.id); return node ? `${item.id} ${node.clientWidth} ${node.clientHeight}` : ""; }).join();
    if (now === sizes) return;
    sizes = now;
    if (now) setTimeout(() => dispatchEvent(new Event("resize")));
  }

  function render() {
    const root = container();
    if (!root) return;
    const list = B.shownItems();
    if (!list || !I42.state.on) return clear(root);
    // Une carte change en cours de route : sa feuille d'abord (core/late.js), pour ne jamais la montrer à moitié.
    const wait = I42.late.need(I42.late.cards(list));
    if (document.readyState === "complete" && !I42.late.ready()) return void wait.then(() => I42.refresh());
    root.classList.add("i42-board");

    syncWidgets(root, list);
    const nodes = new Map(list.map((item) => [item.id, elementOf(item)]));
    hideMissing(list);
    I42.theme.setApart(list.some(B.isApart));
    let banner = false;
    for (const item of list) { const node = nodes.get(item.id); if (node && paint(node, item)) banner = true; }
    arrange(root, list, nodes);
    B.mute?.();
    if (banner) I42.scanNow();
    showToday(root);
    for (const item of list) {
      const node = nodes.get(item.id);
      if (!node) continue;
      if (floats(item)) place(node, null);
      setData(node, "i42Float", floats(item) ? optionsOf(item).side || "right" : "");
    }
    placeRest(root);
    tellSite(list, nodes);
    if (state.edit) B.equip(list, nodes);
    if (I42.focusAfter) { const target = $(I42.focusAfter); I42.focusAfter = ""; target?.focus(); }
  }

  function clear(root) {
    if (!root.classList.contains("i42-board")) return;
    root.classList.remove("i42-board");
    I42.theme.setApart(false);
    root.style.removeProperty("grid-template-rows");
    for (const node of widgets.values()) node.remove();
    widgets.clear();
    for (const node of $$("[data-i42-card], [data-i42-off]", root)) strip(node);
    for (const node of $$("[data-i42-rest]", root)) { delete node.dataset.i42Rest; node.style.removeProperty("grid-area"); }
    state.boxes = new Map();
  }

  // Une carte qui a une hauteur à elle : ni téléphone, ni carte qui grandit avec son contenu.
  function fixed(node) {
    const item = B.shownItems()?.find(({ id }) => id === node.dataset.i42Card);
    return Boolean(item) && !grows(item) && (container()?.clientWidth ?? 0) >= WIDE;
  }

  // Un seul rendu par image, quel que soit le nombre de demandes.
  // light : les cartes n'ont pas bougé, seul le bouton « Customize » est peut-être à remettre.
  let [queued, whole] = [false, false];
  I42.refresh = ({ light = false } = {}) => {
    if (!light) whole = true;
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      const all = whole;
      [queued, whole] = [false, false];
      if (all) render();
      B.addButton();
    });
  };

  I42.firstCards = render; // avant le premier affichage : core/loop.js
  Object.assign(B, { render, clear, fixed });
})();
