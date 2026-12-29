// Extra « Draw on your banner » : crayon, gomme, couleurs. Les traits sont sous le texte de la bannière et au-dessus de sa photo.
// Un trait = { c : couleur, absente pour la couleur principale, w : épaisseur, p : points en millièmes de la bannière }.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B || !I42.deco || !I42.spots) return;
  const { $, el, svg } = I42.dom;
  const { strokeOf, curve, touches, isFull } = I42.profileMath;
  const { say } = B;
  const { banner } = I42.spots;
  const KEY = "drawing";
  const COLOURS = [["", "Main colour"], ["#f6f6f7", "White"], ["#e9b949", "Gold"], ["#e8745a", "Coral"], ["#6fb3f2", "Blue"], ["#6fcf97", "Green"], ["#b79cf2", "Violet"]];
  const WIDTHS = [[3, "Thin"], [7, "Medium"], [14, "Thick"]];
  const tool = { on: false, rub: false, c: "", w: 7 }; // le crayon en main, seulement pendant « Customize »

  let ink = null; // la toile des traits
  let pad = null; // la surface qui reçoit le crayon, posée sur les poignées de la carte
  const list = () => I42.deco.shown(KEY) ?? [];
  const save = (strokes) => I42.deco.set(KEY, strokes);

  function pathOf({ c, w = 5, p }) {
    const node = svg("path", { d: curve(p) });
    if (c) node.style.stroke = c;
    node.style.setProperty("--w", w);
    return node;
  }
  function render() {
    const root = banner();
    if (!root || (!list().length && !tool.on)) return remove();
    ink ??= svg("svg", { class: "i42-ink", viewBox: "0 0 1000 1000", preserveAspectRatio: "none", "aria-hidden": "true" });
    ink.replaceChildren(...list().map(pathOf));
    attach(root);
  }
  function attach(root) {
    if (ink.parentElement !== root) root.append(ink);
    root.classList.add("i42-inked");
  }
  function remove() {
    ink?.parentElement?.classList.remove("i42-inked");
    ink?.remove();
    ink = null;
  }

  // ---------- Dessiner ----------
  function start(event) {
    if (event.button || !event.isPrimary) return;
    event.preventDefault();
    event.stopPropagation();
    const box = ink.getBoundingClientRect();
    const at = (e) => [Math.max(0, Math.min(box.width, e.clientX - box.left)), Math.max(0, Math.min(box.height, e.clientY - box.top))];
    pad.setPointerCapture(event.pointerId);
    const run = tool.rub ? rub(box) : pen(box);
    if (!run) return;
    run.move([at(event)]);
    const move = (e) => { if (e.pointerId === event.pointerId) run.move((e.getCoalescedEvents?.() ?? []).concat(e).map(at)); };
    const stop = (e) => {
      if (e.pointerId !== event.pointerId) return;
      pad?.removeEventListener("pointermove", move);
      for (const name of ["pointerup", "pointercancel"]) removeEventListener(name, stop);
      if (B.state.edit) run.end();
    };
    pad.addEventListener("pointermove", move);
    for (const name of ["pointerup", "pointercancel"]) addEventListener(name, stop);
  }
  function pen(box) {
    if (isFull(list())) { say("Your drawing is full. Erase a line to draw another one."); return null; }
    const points = [];
    const stroke = { ...(tool.c ? { c: tool.c } : {}), w: tool.w };
    const live = pathOf({ ...stroke, p: [0, 0, 0, 0] });
    ink.append(live);
    return {
      move(more) {
        points.push(...more);
        live.setAttribute("d", `M${points.map(([x, y]) => `${(x / box.width) * 1000} ${(y / box.height) * 1000}`).join("L")}`);
      },
      end() { live.remove(); save([...list(), { ...stroke, p: strokeOf(points, box.width, box.height) }]); },
    };
  }
  // La gomme retire les traits entiers qu'elle touche. Un seul retour en arrière pour tout le geste.
  function rub(box) {
    const gone = new Set();
    return {
      move(points) {
        list().forEach((stroke, i) => {
          if (gone.has(i) || !points.some((at) => touches(stroke, at, box.width, box.height, (stroke.w ?? 5) / 2 + 6))) return;
          gone.add(i);
          ink.children[i]?.classList.add("gone");
        });
      },
      end() { if (gone.size) save(list().filter((_, i) => !gone.has(i))); },
    };
  }
  // Le crayon se pose quand on ouvre un autre panneau ou qu'on quitte « Customize ».
  function equip() {
    if (tool.on && B.state.edit?.mode !== "deco") { tool.on = false; render(); }
    const tools = tool.on ? $(".profile-item > .i42-tools") : null;
    document.documentElement.classList.toggle("i42-drawing", Boolean(tools));
    if (!tools) { pad?.remove(); pad = null; return; }
    if (!pad) {
      pad = el("div", "i42-pad-ink", "", { "aria-label": "Your banner, ready to draw on", role: "img" });
      pad.addEventListener("pointerdown", start);
    }
    pad.classList.toggle("rub", tool.rub);
    if (pad.parentElement !== tools) tools.append(pad);
  }

  // ---------- Panneau ----------
  function fields(ui) {
    if (B.page !== "profile") return [I42.spots.goProfile("Open your profile to draw")];
    const strokes = list();
    const pressed = (node, on, key) => { node.setAttribute("aria-pressed", String(on)); node.dataset.key = key; return node; };
    const take = (change) => { Object.assign(tool, change); render(); equip(); ui.redraw(); };
    const go = pressed(ui.button("i42-wide", tool.on ? "Put the pencil down" : "Take the pencil", () => {
      take({ on: !tool.on, rub: false });
      if (tool.on) banner()?.scrollIntoView({ block: "center" });
      say(tool.on ? "Draw on your banner." : "Pencil down.");
    }), tool.on, "ink-go");
    const undo = ui.button("", "Undo line", () => save(list().slice(0, -1)));
    const clear = ui.button("", "Clear all", () => { save([]); say("Drawing cleared."); });
    undo.dataset.key = "ink-undo";
    clear.dataset.key = "ink-clear";
    const edits = strokes.length ? [ui.h("div", "i42-choice i42-ink-edits", [undo, clear])] : [];
    if (!tool.on) return [go, ...edits];
    const dots = COLOURS.map(([c, name]) => {
      const dot = pressed(ui.button("", "", () => take({ c, rub: false }), name), !tool.rub && tool.c === c, `ink-${c}`);
      dot.style.setProperty("--c", c || "var(--i-accent)");
      return dot;
    });
    return [
      go,
      ui.pick("ink-tool", "Tool", [["pen", "Pencil"], ["rub", "Eraser"]], tool.rub ? "rub" : "pen", (v) => take({ rub: v === "rub" })),
      ui.h("div", "i42-field", [ui.h("span", "", "Colour"), ui.h("div", "i42-dots", dots)]),
      ui.pick("ink-width", "Line", WIDTHS, tool.w, (w) => take({ w, rub: false })),
      ...edits,
      ...(isFull(strokes) ? [ui.h("p", "i42-note", "Your drawing is full. Erase a line to draw another one.")] : []),
    ];
  }
  (B.decoFields ??= []).push(["Draw on your banner", fields]);

  I42.deco.watch(KEY, () => { render(); return () => { if (!list().length) render(); }; });
  I42.onScan(() => {
    if (tool.on || pad) equip();
    if (!list().length && !tool.on) return;
    const root = banner();
    if (root && !ink) render(); else if (root) attach(root);
  }, { measures: true });
})();
