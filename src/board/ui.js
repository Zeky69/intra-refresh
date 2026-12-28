// Mode « Customize » : petites briques communes (boutons, icônes, sections, annonces).
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { el: h, svg } = I42.dom;
  const { state } = B;

  // Le nom lu par les lecteurs d'écran sert aussi d'info-bulle.
  function button(className, content, onClick, label) {
    const node = I42.dom.button(className, content, onClick, label);
    if (label) node.title = label;
    return node;
  }
  const ICONS = {
    grid: "M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z", close: "M6 6l12 12M18 6L6 18", plus: "M12 5v14M5 12h14",
    undo: "M8 5L4 9l4 4M4 9h10a6 6 0 010 12h-4", redo: "M16 5l4 4-4 4M20 9H10a6 6 0 000 12h4",
    left: "M14 6l-6 6 6 6", right: "M10 6l6 6-6 6", up: "M6 14l6-6 6 6", down: "M6 10l6 6 6-6",
  };
  const icon = (name) => svg("svg", { class: "i42-icon", viewBox: "0 0 24 24", "aria-hidden": "true" }, [svg("path", { d: ICONS[name] })]);
  const section = (title, content) => h("section", "", [h("h3", "", title), ...content]);

  // Remplace le contenu d'un bloc sans toucher à ce qui y reste : sortir puis remettre un gros morceau ferait recalculer tous ses styles.
  function fill(node, next) {
    const stays = new Set(next);
    for (const old of [...node.childNodes]) if (!stays.has(old)) old.remove();
    let at = node.firstChild;
    for (const child of next) if (child === at) at = at.nextSibling; else node.insertBefore(child, at);
  }

  function say(message) {
    if (!state.live) {
      state.live = h("div", "i42-live");
      state.live.setAttribute("aria-live", "polite");
      document.body.append(state.live);
    }
    state.live.textContent = message;
  }
  // Place et taille d'une carte, après un déplacement.
  function tell(id) {
    const item = state.edit.items.find((other) => other.id === id);
    const box = state.boxes.get(id);
    if (box) say(`${B.nameOf(item)}: column ${box.x + 1}, ${box.w} of ${B.COLUMNS} wide, ${box.h} rows high.`);
  }

  // Une carte glisse de son ancienne place (rectangle « from ») vers la nouvelle.
  function glide(node, from, to = node.getBoundingClientRect()) {
    node.animate(
      [{ translate: `${from.left - to.left}px ${from.top - to.top}px` }, { translate: "0 0" }],
      { duration: 180, easing: "cubic-bezier(.2, .7, .3, 1)" },
    );
  }

  Object.assign(B, { button, icon, section, fill, say, tell, glide });
})();
