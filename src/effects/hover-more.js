// Survol des cartes, suite : rebond, coin de page, projecteur, néon, ondes, scanner.
// Les outils viennent de hover.js, le dessin est dans styles/effects/hover-more.css.
(() => {
  const I42 = globalThis.I42;
  const { el, svg, calm } = I42.dom;
  const { moving, overlay } = I42.hover ?? {};
  if (!overlay) return;

  // ---------- Coin : la page se soulève en bas à droite, et laisse voir une feuille de couleur ----------
  // Dessin sur 100 × 100, le coin de la carte en bas à droite.
  const shade = (id, stops) => svg("linearGradient", { id, x1: 30, y1: 30, x2: 84, y2: 84, gradientUnits: "userSpaceOnUse" }, stops.map(([offset, className]) => svg("stop", { offset, class: className })));
  const corner = () => [svg("svg", { class: "i42-corner", viewBox: "0 0 100 100" }, [
    shade("i42-corner-back", [[0, "c0"], [.38, "c1"], [.52, "c2"], [.66, "c3"]]),
    shade("i42-corner-sheet", [[.45, "s0"], [.8, "s1"]]),
    svg("path", { class: "dim", d: "M0 100C16 88 24 60 20 20 60 24 88 16 100 0V100z" }),
    svg("path", { class: "dim", d: "M6 100C22 90 32 64 29 29 64 32 90 22 100 6V100z" }),
    svg("path", { class: "sheet", d: "M12 100Q64 64 100 12V100z" }),
    svg("path", { class: "back", d: "M12 100C28 92 40 68 36 36 68 40 92 28 100 12Q68 68 12 100z" }),
  ])];
  // Plus la souris approche, plus il se soulève ; juste dessus, il se repose pour laisser lire et cliquer.
  function lift(layer, box, mouse) {
    const far = Math.hypot(box.x + box.w - mouse.x, box.y + box.h - mouse.y);
    layer.style.setProperty("--h-k", far < 78 ? .3 : (.72 + .5 * Math.max(0, 1 - (far - 78) / 420)).toFixed(2));
  }

  // ---------- Ondes : des ronds partent de l'entrée, puis du sillage de la souris ----------
  function ondes() {
    if (calm()) return undefined;
    const POOL = 12;
    const next = new WeakMap(), last = new WeakMap(); // par calque : le prochain rond, le dernier point touché
    function ring(layer, x, y, r, late, time) {
      const rings = layer.firstChild.childNodes;
      const at = next.get(layer) ?? 0;
      next.set(layer, (at + 1) % POOL);
      const node = rings[at];
      for (const [name, value] of Object.entries({ cx: x, cy: y, r })) node.setAttribute(name, value);
      node.animate([{ transform: "scale(0)", opacity: 0 }, { opacity: .95, offset: .08 }, { opacity: .7, offset: .5 }, { transform: "scale(1)", opacity: 0 }], { duration: time, delay: late, easing: "cubic-bezier(.15, .6, .4, 1)", fill: "backwards" });
    }
    const drop = (layer, box, mouse, rings, r, time) => {
      const [x, y] = [mouse.x - box.x, mouse.y - box.y];
      last.set(layer, mouse);
      for (let i = 0; i < rings; i++) ring(layer, x, y, r * (1 - i * .16), i * 190, time);
    };
    return overlay(() => [svg("svg", { class: "i42-waves" }, Array.from({ length: POOL }, () => svg("circle", { r: 0 })))], {
      enter: (layer, box, mouse) => drop(layer, box, mouse, 4, Math.min(420, Math.hypot(box.w, box.h)), 2100),
      stir(layer, box, mouse) {
        const from = last.get(layer);
        if (from && Math.hypot(mouse.x - from.x, mouse.y - from.y) > 64) drop(layer, box, mouse, 2, 84, 1100);
      },
    });
  }

  I42.fx?.add("hover", {
    rebond: () => moving(undefined, 720),
    coin: () => overlay(corner, { enter: lift, stir: lift }),
    projecteur: () => overlay(),
    neon: () => overlay(() => [el("b", "i42-tube")]),
    ondes,
    scanner: () => overlay(() => [el("b", "i42-beam"), el("b", "i42-sights")]),
  });
})();
