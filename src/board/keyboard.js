// Mode « Customize » : déplacer et redimensionner au clavier ou avec les boutons du panneau, et raccourcis.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { state, grid, COLUMNS, WIDE, floats, container, elementOf, withRows, commit, say, tell } = B;
  const { beside, crosses, inOrder, settle } = grid;

  function step(id, direction) {
    const { boxes } = state;
    const base = withRows(state.edit.items);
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
        // Échange avec la carte qui a le plus de hauteur en commun.
        const shared = (item) => { const b = boxes.get(item.id); return Math.min(b.y + b.h, mine.y + mine.h) - Math.max(b.y, mine.y); };
        next = grid.exchange(base, me, hits.sort((a, b) => shared(b) - shared(a))[0]);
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
    const shown = new Map(state.boxes);
    const base = withRows(state.edit.items);
    const me = base.find((item) => item.id === id);
    if (floats(me)) return;
    let next = grid.sized(base, shown, id, "e", dw, dh);
    // Déjà collée à droite : elle grandit vers la gauche.
    if (dw && next.find((item) => item.id === id).w === me.w) next = grid.sized(base, shown, id, "w", -dw, 0);
    commit(next, `size ${id}`);
    tell(id);
  }

  // Touches sur la poignée d'une carte.
  function keys(event, id) {
    const direction = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" }[event.key];
    if (direction && container().clientWidth >= WIDE) {
      event.preventDefault();
      if (event.shiftKey) grow(id, { left: -1, right: 1 }[direction] ?? 0, { up: -2, down: 2 }[direction] ?? 0);
      else step(id, direction);
      elementOf({ id })?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Delete" || event.key === "Backspace") { event.preventDefault(); B.remove(id); }
  }

  // Annuler, rétablir, fermer le panneau : partout dans la page.
  document.addEventListener("keydown", (event) => {
    if (!state.edit) return;
    const writing = event.target.matches?.("input:not([type=checkbox], [type=radio], [type=range]), textarea");
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z" && !writing) {
      event.preventDefault();
      if (event.shiftKey) B.redo(); else B.undo();
    }
    if (event.key === "Escape" && state.edit.mode) B.closePanel();
  });

  Object.assign(B, { step, grow, keys });
})();
