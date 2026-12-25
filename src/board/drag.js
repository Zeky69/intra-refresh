// Mode « Customize » : déplacer une carte à la souris ou au doigt.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { el: h, calm } = I42.dom;
  const { state, grid, html, COLUMNS, ROW, WIDE, floats, nameOf, container, elementOf, gap, withRows, place, commit, show, tell, glide } = B;

  function drag(event, id) {
    if (event.button !== 0) return;
    const { edit } = state;
    const node = elementOf({ id });
    const item = edit.items.find((other) => other.id === id);
    const root = container();
    const canMove = root.clientWidth >= WIDE && !floats(item);
    const start = { x: event.clientX, y: event.clientY, pageY: event.pageY };
    const before = JSON.stringify(edit.items);
    const base = withRows(edit.items);
    const shown = new Map(state.boxes);
    const home = shown.get(id);
    const unit = (root.clientWidth - gap()) / COLUMNS;
    const rect = node.getBoundingClientRect();
    const slot = h("div", "i42-slot");
    let started = false;
    let last = "";
    let pointer = event;
    let frame = 0;
    const grip = event.currentTarget;
    grip.setPointerCapture(event.pointerId);

    const follow = () => {
      const [dx, dy] = [pointer.clientX - start.x, pointer.clientY + scrollY - start.pageY];
      const px = home.x + (start.x - rect.left + dx) / unit;
      const py = home.y + (start.y - rect.top + dy) / ROW;
      const next = grid.target(base, shown, id, px, py, home.x + Math.round(dx / unit));
      const spot = JSON.stringify(next.items.map((other) => [other.id, other.x, other.y, other.w, other.h]));
      if (spot !== last) { last = spot; show(next.items, id); grip.firstElementChild.textContent = next.label; }
      const now = state.boxes.get(id);
      place(slot, now);
      node.style.translate = `${dx - (now.x - home.x) * unit}px ${dy - (now.y - home.y) * ROW}px`;
    };
    const roll = () => { // défile près des bords
      const y = pointer.clientY;
      const speed = y < 90 ? y - 90 : y > innerHeight - 110 ? y - innerHeight + 110 : 0;
      if (speed) { scrollBy(0, Math.max(-18, Math.min(18, speed / 4))); follow(); }
      frame = requestAnimationFrame(roll);
    };
    const move = (e) => {
      pointer = e;
      if (!started) {
        if (!canMove || Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) return;
        started = true;
        B.openPanel("");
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
      if (!started) { if (!cancelled) B.select(id); return; }
      const from = node.getBoundingClientRect();
      slot.remove();
      html.classList.remove("i42-dragging");
      node.classList.remove("i42-lifted");
      grip.firstElementChild.textContent = nameOf(item);
      for (const name of ["width", "height", "translate"]) node.style.removeProperty(name);
      // Tout le déplacement ne compte que pour une annulation : on repart de la liste d'avant.
      const result = state.edit.items;
      state.edit.items = JSON.parse(before);
      if (cancelled) show(state.edit.items); else commit(result);
      if (!calm()) glide(node, from);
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

  Object.assign(B, { drag });
})();
