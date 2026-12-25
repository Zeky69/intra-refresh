// Mode « Customize » : poignées posées sur chaque carte, choisir et masquer une carte.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { $, $$, el: h } = I42.dom;
  const { state, grid, WIDE, defOf, isWidget, styleOf, floats, nameOf, withRows, button, icon, say, commit } = B;

  // Appelé à chaque rendu : pose ou met à jour les poignées.
  function equip(list, nodes) {
    const canMove = state.room >= WIDE;
    let banner = null;
    for (const item of list) {
      const node = nodes.get(item.id);
      if (!node) continue;
      let tools = $(":scope > .i42-tools", node);
      if (!tools) node.append(tools = buildTools(item.id));
      const grip = tools.firstElementChild;
      const label = `${nameOf(item)}, ${defOf(item.id).styles[styleOf(item)].name}`;
      if (grip.getAttribute("aria-label") !== label) { grip.setAttribute("aria-label", label); grip.firstElementChild.textContent = nameOf(item); }
      if (B.isBanner(item)) banner = [node, tools];
      tools.classList.toggle("on", item.id === state.edit.selected);
      tools.classList.toggle("still", !canMove || floats(item));
      for (const child of node.children) if (child !== tools && !child.inert) child.inert = true;
    }
    for (const node of $$("[data-i42-off] > .i42-tools")) node.remove();
    if (banner) B.zones(...banner); // en dernier : elle mesure la page
  }

  function buildTools(id) {
    const grip = button("i42-grip", [h("span", "", "")], () => {});
    grip.setAttribute("aria-roledescription", "movable card");
    const hide = button("i42-hide", [icon("close")], () => remove(id), isWidget(id) ? "Remove" : "Hide");
    const handles = ["w", "e", "s", "se"].map((side) => {
      const node = h("i", `i42-handle ${side}`);
      node.addEventListener("pointerdown", (event) => B.resize(event, id, side));
      return node;
    });
    grip.addEventListener("pointerdown", (event) => B.drag(event, id));
    grip.addEventListener("keydown", (event) => B.keys(event, id));
    grip.addEventListener("click", (event) => { if (event.detail === 0) select(id, true); }); // Entrée ou Espace
    return h("div", "i42-tools", [grip, ...handles, hide]);
  }

  // part : le morceau de la bannière choisi (panel-banner.js).
  function select(id, focus = false, part = "") {
    state.edit.part = part;
    state.edit.selected = id;
    B.openPanel("card");
    if (focus) $("button, input", state.panel)?.focus();
  }
  function remove(id) {
    const { edit } = state;
    const name = nameOf(edit.items.find((item) => item.id === id));
    if (edit.selected === id) B.openPanel("");
    commit(grid.settle(grid.inOrder(withRows(edit.items)).filter((item) => item.id !== id)));
    say(`${name} hidden. Find it again in Add a card.`);
    $(".i42-main", state.bar)?.focus({ preventScroll: true });
  }

  Object.assign(B, { equip, select, remove });
})();
