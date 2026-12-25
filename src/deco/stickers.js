// Extra « Stickers » : des autocollants posés sur ton profil. Dans « Customize », on les glisse, tourne, agrandit et retire, au clavier aussi.
// Hors de ce mode, ils ne reçoivent jamais la souris. x : millièmes de la largeur du contenu, y : pixels ; les deux visent le centre.
// m : son mouvement, joué par styles/deco/deco.css sur le dessin seul ; la place, la taille et la rotation restent sur le nœud qui le porte.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B || !I42.deco || !I42.stickerArt) return;
  const { el } = I42.dom;
  const { container, WIDE, say } = B;
  const { nameOf, draw, back, endOf, has, themes } = I42.stickerArt;
  const KEY = "stickers";
  const [MAX, SIZE, MIN, BIG] = [40, 84, 24, 240];
  const MOVES = [["", "Still"], ["float", "Float"], ["swing", "Swing"], ["spin", "Spin"], ["pulse", "Pulse"], ["jump", "Jump"], ["shake", "Shake"], ["peel", "Peel"]];
  const moveOf = (item) => (MOVES.some(([name]) => name === item.m) ? item.m : "");
  const onProfile = B.page === "profile";
  const limit = (value, min, max) => Math.max(min, Math.min(max, value));

  let layer = null;
  let selected = -1;
  let shape = ""; // ce qui oblige à refaire les nœuds : la liste des dessins, et le mode
  let measured = "";
  const list = () => I42.deco.shown(KEY) ?? [];
  const editing = () => Boolean(B.state.edit);

  // ---------- Dessin ----------
  function pose(node, { x, y, s, r }) {
    Object.assign(node.style, { width: `${s}px`, height: `${s}px`, translate: `${x - s / 2}px ${y - s / 2}px`, rotate: `${r}deg` });
  }
  const full = ({ x, y, s = SIZE, r = 0 }, width, height) => ({
    x: limit((x / 1000) * width, s / 2, width - s / 2), y: limit(y, s / 2, Math.max(s / 2, height - s / 2)), s, r,
  });
  // Fenêtre étroite : il n'y a pas de marge autour des textes. Seuls ceux de la bannière restent, en petit, là où rien n'est écrit.
  function small(items, root) {
    const found = I42.spots?.measure();
    if (!found || found.scrolls) return items.map(() => null);
    const { root: banner, area, boxes } = found;
    const [from, inner] = [root.getBoundingClientRect(), banner.getBoundingClientRect()];
    return items.map((item) => {
      if (item.y > 330) return null;
      const near = { x: (item.x / 1000) * area.w, y: (item.y / 330) * area.h, w: 1, h: 1 };
      const s = Math.round(limit((item.s ?? SIZE) * 0.5, 24, 46));
      const spot = I42.profileMath.freeSpot(area, boxes, [s, s], near, 6);
      if (!spot) return null;
      boxes.push(spot);
      return { x: spot.x + s / 2 + inner.left - from.left, y: spot.y + s / 2 + inner.top - from.top, s, r: limit(item.r ?? 0, -20, 20) };
    });
  }
  function build(items) {
    layer.replaceChildren(...items.map((item, i) => {
      if (!has(item.k)) return el("i", "i42-none");
      if (!editing()) return el("span", "i42-sticker", [draw(item.k)]);
      const node = el("div", "i42-sticker", [draw(item.k)], { tabindex: "0", role: "button", "aria-roledescription": "sticker" });
      node.setAttribute("aria-label", `${nameOf(item.k)} sticker. Arrow keys move it, plus and minus resize it, R turns it, M changes its movement, Delete removes it.`);
      node.append(corner(i), cross(i));
      node.addEventListener("pointerdown", (event) => hold(event, i, move));
      node.addEventListener("keydown", (event) => press(event, i));
      node.addEventListener("focus", () => select(i));
      return node;
    }));
  }
  // Le mouvement change sans refaire le nœud : le focus reste. i décale chacun, pour qu'ils ne bougent pas tous ensemble.
  function animate(node, item, i) {
    const m = moveOf(item);
    node.style.setProperty("--i", i);
    if ((node.dataset.m ?? "") === m) return;
    if (m) node.dataset.m = m; else delete node.dataset.m;
    if (m === "peel") peel(node, item.k);
    else if (node.firstChild.matches(".i42-peel")) node.firstChild.replaceWith(draw(item.k));
  }
  // Le coin du bas à droite se soulève : une fenêtre penchée s'arrête au pli ; dedans, le dessin et son dos retourné, qui restent en place quand elle glisse.
  const LIFT = 0.16; // ce que le pli avance, en part du côté
  function peel(node, k) {
    const art = draw(k);
    node.firstChild.replaceWith(art);
    const end = endOf(k, art);
    const face = el("span", "i42-peel", [el("span", "", [art]), el("span", "", [back(k, [end - LIFT, end])])]);
    const at = (fold) => `${((fold - 1.5) * 100) / 3}%`; // la fenêtre fait trois fois le côté
    face.style.setProperty("--flat", at(end + 0.02));
    face.style.setProperty("--open", at(end - LIFT));
    node.prepend(face);
  }
  function render(force = false) {
    const root = onProfile && list().length ? container() : null;
    if (!root) return remove();
    const items = list();
    const now = `${editing()}${items.map(({ k }) => k).join()}`;
    if (!layer) {
      layer = el("div", "i42-stickers");
      size.observe(root);
    }
    if (layer.parentElement !== root.parentElement) root.parentElement.append(layer);
    if (now !== shape) { shape = now; build(items); force = true; }
    if (!force) return;
    const host = (layer.offsetParent ?? document.body).getBoundingClientRect();
    const at = root.getBoundingClientRect();
    const [width, height] = [root.clientWidth, root.clientHeight];
    Object.assign(layer.style, { left: `${at.left - host.left}px`, top: `${at.top - host.top}px`, width: `${width}px`, height: `${height}px` });
    layer.classList.toggle("fixed", width < WIDE);
    const places = width < WIDE ? small(items, root) : items.map((item) => full(item, width, height));
    [...layer.children].forEach((node, i) => { node.hidden = !places[i]; if (places[i]) { pose(node, places[i]); animate(node, items[i], i); } });
    mark();
  }
  function remove() {
    if (!layer) return;
    size.disconnect();
    layer.remove();
    layer = null;
    [shape, selected] = ["", -1];
  }
  const size = new ResizeObserver(() => render(true));
  function mark() { [...layer.children].forEach((node, i) => node.classList.toggle("on", editing() && i === selected)); }
  function select(i) {
    if (selected === i) return;
    selected = i;
    if (layer) mark();
    if (B.state.edit?.mode === "deco") B.drawPanel(); // le mouvement de celui-ci
  }

  // ---------- Modifier ----------
  const save = (items, tag) => I42.deco.set(KEY, items, tag);
  const round = (item) => ({ k: item.k, x: Math.round(limit(item.x, 0, 1000)), y: Math.round(limit(item.y, 0, 6000)), s: Math.round(limit(item.s ?? SIZE, MIN, BIG)), r: Math.round((((item.r ?? 0) % 360) + 540) % 360 - 180), ...(item.m ? { m: item.m } : {}) });
  const change = (i, patch, tag) => save(list().map((item, n) => (n === i ? round({ ...item, ...patch }) : item)), tag);
  function take(i) {
    const { k } = list()[i];
    selected = -1;
    save(list().filter((_, n) => n !== i));
    say(`${nameOf(k)} sticker removed.`);
    layer?.children[Math.min(i, layer.children.length - 1)]?.focus({ preventScroll: true });
  }
  function press(event, i) {
    if (event.target !== event.currentTarget || event.metaKey || event.ctrlKey || layer.classList.contains("fixed")) return;
    const item = { s: SIZE, r: 0, ...list()[i] };
    const step = event.shiftKey ? 24 : 6;
    const unit = 1000 / container().clientWidth;
    const patch = {
      ArrowLeft: { x: item.x - step * unit }, ArrowRight: { x: item.x + step * unit }, ArrowUp: { y: item.y - step }, ArrowDown: { y: item.y + step },
      "+": { s: item.s + 8 }, "=": { s: item.s + 8 }, "-": { s: item.s - 8 }, r: { r: item.r + 15 }, R: { r: item.r - 15 },
    }[event.key];
    if (patch) change(i, patch, `sticker ${i}`);
    else if (event.key === "m" || event.key === "M") {
      const now = MOVES.findIndex(([name]) => name === moveOf(item));
      moveLike(i, MOVES[(now + (event.shiftKey ? MOVES.length - 1 : 1)) % MOVES.length][0], `sticker ${i}`);
    }
    else if (event.key === "Delete" || event.key === "Backspace") take(i);
    else return;
    event.preventDefault();
    event.stopPropagation();
  }
  function moveLike(i, m, tag) {
    change(i, { m }, tag);
    if (tag) B.drawPanel();
    say(`${nameOf(list()[i].k)}: ${MOVES.find(([name]) => name === m)[1]}.`);
  }
  // Suit le pointeur jusqu'au relâchement ; un seul enregistrement, à la fin. follow(départ, place du pointeur, contenu) rend l'autocollant.
  function hold(event, i, follow) {
    if (event.button || layer.classList.contains("fixed")) return;
    event.preventDefault();
    event.stopPropagation();
    const node = layer.children[i];
    node.focus({ preventScroll: true });
    select(i);
    const root = container();
    const first = { s: SIZE, r: 0, ...list()[i] };
    const from = [event.clientX, event.clientY + scrollY];
    let next = null;
    const moved = (e) => {
      if (e.pointerId !== event.pointerId) return;
      next = round(follow(first, from, [e.clientX, e.clientY + scrollY], root));
      pose(node, full(next, root.clientWidth, root.clientHeight));
    };
    const stop = (e) => {
      if (e.pointerId !== event.pointerId) return;
      for (const [name, fn] of [["pointermove", moved], ["pointerup", stop], ["pointercancel", stop]]) removeEventListener(name, fn);
      layer?.classList.remove("held");
      if (!next || !B.state.edit) return;
      const { x, y } = full(next, root.clientWidth, root.clientHeight);
      change(i, { ...next, x: (x / root.clientWidth) * 1000, y });
    };
    layer.classList.add("held");
    for (const [name, fn] of [["pointermove", moved], ["pointerup", stop], ["pointercancel", stop]]) addEventListener(name, fn);
  }
  const move = (item, [ax, ay], [bx, by], root) => ({ ...item, x: item.x + ((bx - ax) / root.clientWidth) * 1000, y: item.y + by - ay });
  // Le coin : s'éloigner du centre agrandit, tourner autour tourne.
  function turn(item, [ax, ay], [bx, by], root) {
    const at = root.getBoundingClientRect();
    const [cx, cy] = [at.left + (item.x / 1000) * root.clientWidth, at.top + scrollY + item.y];
    const angle = ((Math.atan2(by - cy, bx - cx) - Math.atan2(ay - cy, ax - cx)) * 180) / Math.PI;
    const r = item.r + angle;
    return { ...item, s: item.s * (Math.hypot(bx - cx, by - cy) / Math.max(1, Math.hypot(ax - cx, ay - cy))), r: Math.abs(r % 90) < 4 ? Math.round(r / 90) * 90 : r };
  }
  function corner(i) {
    const node = el("i", "i42-sticker-turn", [B.icon("redo")], { title: "Drag to turn and resize" });
    node.addEventListener("pointerdown", (event) => hold(event, i, turn));
    return node;
  }
  function cross(i) {
    const node = B.button("i42-sticker-off", [B.icon("close")], () => take(i), "Remove this sticker");
    node.tabIndex = -1; // au clavier : Suppr
    node.addEventListener("pointerdown", (event) => event.stopPropagation());
    return node;
  }

  // ---------- Panneau ----------
  // Un nouvel autocollant arrive au milieu de ce qui est à l'écran, à côté du panneau.
  function stick(k) {
    const root = container();
    const items = list();
    const at = root.getBoundingClientRect();
    const panel = B.state.panel?.getBoundingClientRect();
    const right = panel && panel.left > at.left + at.width / 2 ? Math.min(at.right, panel.left) : at.right;
    const left = panel && panel.left <= at.left + at.width / 2 ? Math.max(at.left, panel.right) : at.left;
    const shift = (n) => ((items.length * n) % 160) - 80; // pour ne pas les empiler
    selected = items.length;
    save([...items, round({ k, x: (((left + right) / 2 + shift(67) - at.left) / root.clientWidth) * 1000, y: innerHeight * 0.4 - at.top + shift(43), r: ((items.length * 7) % 25) - 12 })]);
    say(`${nameOf(k)} sticker added.`);
  }
  // La planche : une fois faite, elle ressert à chaque ouverture.
  let sheet = null;
  let scrolled = null; // son défilement, le temps de redessiner le panneau : sortie puis remise dans la page, elle repart du haut
  function book(ui) {
    if (sheet) return sheet;
    sheet = ui.h("div", "i42-sheet", themes.map(([title, keys]) => ui.h("section", "", [ui.h("h4", "", title), ui.h("div", "", keys.map((k) => {
      const node = ui.button("", [draw(k)], () => stick(k), `Add ${nameOf(k)}`);
      node.dataset.key = `sticker-${k}`;
      return node;
    }))])));
    return sheet;
  }
  function fields(ui) {
    if (!onProfile) return [I42.spots.goProfile("Open your profile to place them")];
    if (container()?.clientWidth < WIDE) return [ui.h("p", "i42-note", "Widen the window to place your stickers. Here, only the ones on your banner show, where there is room.")];
    const items = list();
    const pages = book(ui);
    for (const node of pages.querySelectorAll("button")) node.disabled = items.length >= MAX;
    if (scrolled === null) {
      scrolled = pages.isConnected ? pages.scrollTop : 0;
      queueMicrotask(() => { pages.scrollTop = scrolled; scrolled = null; });
    }
    const chosen = items[selected] && has(items[selected].k) ? items[selected] : null;
    const moves = chosen && ui.pick("sticker-move", `${nameOf(chosen.k)} movement`, MOVES, moveOf(chosen), (m) => moveLike(selected, m));
    moves?.classList.add("i42-moves");
    const clear = ui.button("i42-wide", "Remove all stickers", () => { selected = -1; save([]); ui.redraw(); say("All stickers removed."); });
    clear.dataset.key = "sticker-clear";
    return [
      pages,
      ...(moves ? [moves] : []),
      ui.h("p", "i42-note", items.length ? `${items.length} of ${MAX}. Drag a sticker to move it, pull its corner to turn or resize it.${chosen ? "" : " Choose one to make it move."}` : "Choose one: it lands on your page, then drag it where you want."),
      ...(items.length ? [clear] : []),
    ];
  }
  (B.decoFields ??= []).push(["Stickers", fields]);

  // ---------- Suivre la page ----------
  // La couche reste en place d'une valeur à l'autre : le focus et le geste en cours ne sont pas perdus.
  I42.deco.watch(KEY, () => { render(true); return () => { if (!list().length) remove(); }; });
  I42.onScan(() => {
    if (!layer && !(onProfile && list().length)) return;
    const root = container();
    const now = `${editing()} ${root?.clientWidth} ${root?.getBoundingClientRect().left} ${root?.offsetTop} ${root?.firstElementChild?.offsetHeight}`;
    render(now !== measured);
    measured = now;
  });
  addEventListener("pointerdown", (event) => { if (selected >= 0 && !event.target.closest?.(".i42-stickers, .i42-panel, .i42-toolbar")) select(-1); }, true);
})();
