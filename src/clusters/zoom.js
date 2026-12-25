// Clusters : ce qu'on voit du plan. Échelle, limites, zoom, cadrage et petites animations.
(() => {
  const C = I42.clusters;
  if (!C) return;
  const { state, view } = C;
  const MAX_ZOOM = 12;

  function scale(z = view.z) {
    const { clientWidth: w, clientHeight: h } = state.ui.frame;
    const { main } = state.floor;
    return Math.min(w / main.width, h / main.height) * z; // 100 % : les rangées remplissent le cadre
  }
  // Le plus petit zoom montre tout le plan, zones secondaires comprises.
  function minZoom() {
    const { frame } = state.ui;
    const { box } = state.floor;
    return Math.min(1, Math.min(frame.clientWidth / box.width, frame.clientHeight / box.height) / scale(1));
  }

  let drawing = 0;
  function draw() {
    if (drawing) return;
    drawing = requestAnimationFrame(() => {
      drawing = 0;
      const { ui, floor } = state;
      if (!floor?.box || !ui.frame.clientWidth) return;
      const { x, y, width, height } = floor.box;
      const s = scale();
      const w = ui.frame.clientWidth / s;
      const h = ui.frame.clientHeight / s;
      // Le plan ne peut pas sortir du cadre ; en vue complète, il est centré.
      const slack = view.z > 1 ? 0.15 : 0;
      const hold = (value, start, size, shown, home) => {
        const room = Math.max(0, size / 2 - shown / 2) + shown * slack;
        const middle = start + size / 2;
        const rest = view.z >= 1 ? home : middle; // la vue de départ, centrée sur les rangées, reste toujours permise
        return Math.max(Math.min(middle - room, rest), Math.min(Math.max(middle + room, rest), value));
      };
      const homeX = floor.main.x + floor.main.width / 2;
      const homeY = floor.main.y + floor.main.height / 2;
      view.x = hold(view.x, x, width, w, homeX);
      view.y = hold(view.y, y, height, h, homeY);
      floor.svg.setAttribute("viewBox", `${view.x - w / 2} ${view.y - h / 2} ${w} ${h}`);
      // Vue de départ : seulement les rangées. Le reste apparaît dès qu'on bouge, et reste listé dessous.
      const away = Math.hypot(homeX - view.x, homeY - view.y);
      floor.svg.classList.toggle("i42-home", Math.abs(view.z - 1) < 0.001 && away < 0.1);
      floor.svg.classList.toggle("i42-near", s * 16 > 64); // assez grand pour lire les logins
      ui.percent.textContent = `${Math.round(view.z * 100)}%`;
      ui.out.disabled = view.z <= minZoom() + 0.001;
      ui.in.disabled = view.z >= MAX_ZOOM;
      C.placeCard();
    });
  }

  // Zoome en gardant fixe le point du plan sous (px, py), en pixels depuis le coin du cadre.
  function zoom(factor, px = state.ui.frame.clientWidth / 2, py = state.ui.frame.clientHeight / 2) {
    if (!state.floor?.box) return;
    const { frame } = state.ui;
    const dx = px - frame.clientWidth / 2;
    const dy = py - frame.clientHeight / 2;
    const before = scale();
    view.z = Math.max(minZoom(), Math.min(MAX_ZOOM, view.z * factor));
    const after = scale();
    view.x += dx / before - dx / after;
    view.y += dy / before - dy / after;
    draw();
  }

  let glide = 0;
  const stopGlide = () => cancelAnimationFrame(glide);
  // Joue une animation courte : step reçoit l'avancement de 0 à 1.
  function animate(time, step) {
    stopGlide();
    if (I42.dom.calm()) return step(1);
    const start = performance.now();
    const next = (now) => {
      const t = Math.max(0, Math.min(1, (now - start) / time));
      step(1 - (1 - t) ** 3);
      if (t < 1) glide = requestAnimationFrame(next);
    };
    glide = requestAnimationFrame(next);
  }
  function smoothZoom(factor, px, py) {
    let done = 0;
    animate(180, (t) => { zoom(factor ** (t - done), px, py); done = t; });
  }

  // Cadre une partie du plan (les rangées ou une zone).
  function show(box, smooth) {
    const { ui, floors, floor } = state;
    if (!floor?.box) return;
    const from = { ...view };
    const fill = () => Math.min(ui.frame.clientWidth / box.width, ui.frame.clientHeight / box.height) / scale(1);
    const to = {
      x: box.x + box.width / 2, y: box.y + box.height / 2,
      z: box === floor.main ? 1 : Math.min(MAX_ZOOM, fill()),
    };
    const zone = floor.zones.find((z) => z.box === box);
    floors.forEach((f) => f.zones?.forEach((z) => z.parts.forEach((part) => part.classList.toggle("i42-side", z !== zone))));
    const step = (t) => {
      view.x = from.x + (to.x - from.x) * t;
      view.y = from.y + (to.y - from.y) * t;
      // À l'arrivée, la valeur exacte : un arrondi à 0,9999… ne serait plus la vue de départ.
      view.z = t === 1 ? to.z : from.z * (to.z / from.z) ** t;
      draw();
    };
    if (smooth) animate(260, step);
    else { stopGlide(); step(1); }
  }
  const fit = (smooth = true) => { if (state.floor?.box) show(state.floor.main, smooth); };

  Object.assign(C, { scale, draw, zoom, smoothZoom, stopGlide, show, fit });
})();
