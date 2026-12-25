// Mode « Customize » : redimensionner une carte par ses bords.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { state, grid, html, COLUMNS, ROW, container, gap, withRows, commit, show, tell } = B;

  function resize(event, id, side) {
    if (event.button !== 0) return;
    event.preventDefault();
    const handle = event.currentTarget;
    const before = JSON.stringify(state.edit.items);
    const base = withRows(state.edit.items);
    const shown = new Map(state.boxes);
    const unit = (container().clientWidth - gap()) / COLUMNS;
    const start = { x: event.clientX, y: event.clientY + scrollY };
    handle.setPointerCapture(event.pointerId);
    html.classList.add("i42-resizing");
    let last = "";
    const move = (e) => {
      const dw = side === "s" ? 0 : Math.round((e.clientX - start.x) / unit);
      const dh = side.includes("s") ? Math.round((e.clientY + scrollY - start.y) / ROW) : 0;
      if (`${dw} ${dh}` === last) return;
      last = `${dw} ${dh}`;
      show(grid.sized(base, shown, id, side, dw, dh), id);
    };
    const end = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", end);
      handle.removeEventListener("pointercancel", end);
      html.classList.remove("i42-resizing");
      const result = state.edit.items;
      state.edit.items = JSON.parse(before);
      commit(result);
      if (state.edit.mode === "card") B.drawPanel();
      tell(id);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  }

  Object.assign(B, { resize });
})();
