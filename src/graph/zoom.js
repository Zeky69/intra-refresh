// Holy Graph : ce que montre le cadre (zoom, déplacement, vue de départ).
(() => {
  const G = I42.graph;
  if (!G) return;
  const { calm } = I42.dom;
  const S = G.state;
  const { view } = S;
  const { placeCard } = G;
  const MAX_ZOOM = 30;

  const scale = (z = view.z) => Math.min(S.ui.frame.clientWidth / S.plan.main.width, S.ui.frame.clientHeight / S.plan.main.height) * z;
  // Zoom où tout le graphe tient à l'écran ; on peut reculer encore après.
  const wholeZoom = () => Math.min(1, Math.min(S.ui.frame.clientWidth / S.plan.box.width, S.ui.frame.clientHeight / S.plan.box.height) / scale(1));
  const minZoom = () => wholeZoom() * 0.35;

  // Au plus une fois par image, quel que soit le nombre de demandes.
  let drawing = 0;
  function draw() {
    if (drawing) return;
    drawing = requestAnimationFrame(() => {
      drawing = 0;
      const { ui, plan } = S;
      if (!plan?.svg || S.early || !ui.frame.clientWidth) return;
      const { x, y, width, height } = plan.box;
      const s = scale();
      const w = ui.frame.clientWidth / s;
      const h = ui.frame.clientHeight / s;
      // Le graphe ne peut pas sortir du cadre.
      const hold = (value, start, size, seen, home) => {
        const middle = start + size / 2;
        const room = Math.max(0, size / 2 - seen / 2) + (view.z > 1 ? seen * 0.3 : 0);
        const rest = view.z >= 1 ? home : middle;
        return Math.max(Math.min(middle - room, rest), Math.min(Math.max(middle + room, rest), value));
      };
      view.x = hold(view.x, x, width, w, plan.main.x + plan.main.width / 2);
      view.y = hold(view.y, y, height, h, plan.main.y + plan.main.height / 2);
      plan.svg.setAttribute("viewBox", `${view.x - w / 2} ${view.y - h / 2} ${w} ${h}`);
      plan.svg.style.setProperty("--px", 1 / s); // un pixel d'écran, en unités du plan
      ui.percent.textContent = `${Math.round(view.z * 100)}%`;
      ui.out.disabled = view.z <= minZoom() + 0.001;
      ui.in.disabled = view.z >= MAX_ZOOM - 0.001;
      placeCard();
    });
  }
  // Zoome en gardant fixe le point du plan sous (px, py), en pixels depuis le coin du cadre.
  function zoom(factor, px = S.ui.frame.clientWidth / 2, py = S.ui.frame.clientHeight / 2) {
    if (!S.plan?.svg) return;
    const dx = px - S.ui.frame.clientWidth / 2;
    const dy = py - S.ui.frame.clientHeight / 2;
    const before = scale();
    view.z = Math.max(minZoom(), Math.min(MAX_ZOOM, view.z * factor));
    const after = scale();
    view.x += dx / before - dx / after;
    view.y += dy / before - dy / after;
    draw();
  }

  let glide = 0;
  const stopGlide = () => cancelAnimationFrame(glide);
  function animate(time, step) {
    stopGlide();
    if (calm()) return step(1);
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
  function moveTo(to, smooth = true) {
    if (!S.plan?.svg) return;
    const from = { ...view };
    const step = (t) => {
      view.x = from.x + (to.x - from.x) * t;
      view.y = from.y + (to.y - from.y) * t;
      view.z = from.z * (to.z / from.z) ** t;
      draw();
    };
    if (smooth) animate(260, step);
    else { stopGlide(); step(1); }
  }

  // Vue de départ. Sur un petit écran, on s'approche assez pour lire, autour de ce que tu fais en ce moment.
  function fit(smooth = true) {
    const { ui, plan } = S;
    if (!plan?.svg) return;
    S.early = !ui.frame.clientWidth || !ui.frame.clientHeight;
    if (S.early) return;
    const z = plan.core ? Math.max(1, 0.25 / scale(1)) : 1;
    const near = z > 1.25 && plan.first;
    moveTo({
      x: near ? near.x : plan.main.x + plan.main.width / 2,
      y: near ? near.y : plan.main.y + plan.main.height / 2,
      z: Math.min(MAX_ZOOM, z),
    }, smooth);
  }
  function fitAll() {
    const { plan } = S;
    if (plan?.svg) moveTo({ x: plan.box.x + plan.box.width / 2, y: plan.box.y + plan.box.height / 2, z: wholeZoom() });
  }
  const goTo = (spot, z = Math.max(view.z, 1.6)) => moveTo({ x: spot.x, y: spot.y, z: Math.min(MAX_ZOOM, z) });

  Object.assign(G, { scale, draw, zoom, smoothZoom, stopGlide, fit, fitAll, goTo });
})();
