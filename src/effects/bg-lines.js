// Fonds vivants : la toile derrière la page, commune aux dix fonds, et les trois faits de traits (courants, courbes de niveau, ondes).
(() => {
  const I42 = globalThis.I42;
  const { fx, bgMath: { random, strongest, relief } } = I42;
  const quiet = matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- La toile ----------
  // pen("ink", part) : la couleur, à « part » (0 à 1) de l'opacité la plus forte qui laisse lisible un texte posé dessus.
  // La personne peut choisir plus fort ou plus discret (bgForce).
  // pen.dot : un peu plus fort, pour des points de deux ou trois pixels qui ne peuvent pas cacher une lettre.
  // Sur l'accueil et le profil, le texte est dans des cartes, pas sur la toile : elle peut être bien plus franche qu'ailleurs.
  // Sauf avec les styles aux cartes sans fond ou translucides (les mêmes que dans styles/effects/backgrounds.css).
  const inCards = ["home", "profile"].includes(I42.errors.pageType(location));
  const CLEAR = new Set(["ligne", "contour", "console", "suisse", "plan", "encre", "verre", "crepuscule"]);
  function pens(colors) {
    const { i42Look = "", i42Tune = "" } = document.documentElement.dataset;
    const covered = inCards && !CLEAR.has(i42Look) && !i42Tune.includes("cards-clear");
    const force = fx.more("bgForce", 100) / 100;
    const keep = !covered ? 4.5 : colors.light ? 2.5 : 2.1; // pen.keep : le contraste que garde un texte posé sur la toile
    const rgb = (name) => colors[name].match(/[\d.]+/g).slice(0, 3).map(Number);
    const ruled = (ratio) => {
      const most = Object.fromEntries(["ink", "accent"].map((name) => [name, strongest(rgb("soft"), rgb("bg"), rgb(name), ratio, name === "ink" ? 0.9 / ratio : covered ? 0.8 : 0.5)]));
      return (name, part = 1) => colors.of(name, +Math.min(1, most[name] * force * Math.max(0, Math.min(1, part))).toFixed(3));
    };
    return Object.assign(ruled(keep), { rgb, keep, dot: ruled(keep / 1.5) });
  }
  // Rend le démarrage d'un fond, pour I42.fx.add. Les trois fonctions reçoivent s = { ctx, w, h, t (secondes), dt, mouse { x, y, on }, pen, light }.
  //   setup(s) : au départ et à chaque changement de taille ; step(s) : avant chaque image, false = garder celle d'avant ; draw(s) : sur une toile vide.
  // mouse.on va doucement de 0 à 1 quand la souris entre, et revient à 0. En mouvement réduit : une seule image, sans souris.
  const backdrop = ({ fps = 30, setup, step, draw }) => () => {
    const pace = fx.more("bgSpeed", 100) / 100;
    const s = { t: 8, dt: 0, mouse: { x: -1e4, y: -1e4, on: 0 } };
    let colors = null, stop = null;
    function render() {
      if (colors !== fx.paint("bgColor")) { colors = fx.paint("bgColor"); s.pen = pens(colors); s.light = colors.light; }
      s.ctx.globalAlpha = 1;
      s.ctx.clearRect(0, 0, s.w, s.h);
      draw(s);
    }
    function frame(now, ms) {
      const { mouse } = s, to = fx.mouse;
      s.dt = (ms / 1000) * pace;
      s.t += s.dt;
      if (to.inside) Object.assign(mouse, mouse.on < 0.02 ? { x: to.x, y: to.y } : { x: mouse.x + (to.x - mouse.x) * 0.3, y: mouse.y + (to.y - mouse.y) * 0.3 });
      mouse.on += ((to.inside ? 1 : 0) - mouse.on) * 0.12;
      if (mouse.on < 0.01 && !to.inside) mouse.on = 0;
      if (step?.(s) !== false || colors !== fx.paint("bgColor")) render();
    }
    const canvas = fx.canvas("i42-backdrop", (ctx, w, h) => {
      Object.assign(ctx.canvas.style, { width: `${w}px`, height: `${h}px` });
      Object.assign(s, { ctx, w, h });
      setup?.(s);
      render();
    });
    const run = () => {
      stop?.();
      stop = null;
      if (!quiet.matches && !fx.still("bg")) stop = fx.loop(frame, fps);
      else { s.mouse.on = 0; render(); }
    };
    // Sans animation, l'image est refaite quand le style change et au retour sur l'onglet.
    const again = () => { if (!stop && !document.hidden) render(); };
    const dressed = new MutationObserver(() => { if (!stop && colors !== fx.paint("bgColor")) render(); });
    dressed.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-i42-look", "data-i42-tune"] });
    quiet.addEventListener("change", run);
    document.addEventListener("visibilitychange", again);
    run();
    return () => {
      stop?.();
      dressed.disconnect();
      quiet.removeEventListener("change", run);
      document.removeEventListener("visibilitychange", again);
      canvas.remove();
    };
  };
  fx.backdrop = backdrop;

  // ---------- Courants : des filets qui coulent ----------
  function currents({ ctx, w, h, t, mouse, pen }) {
    const count = Math.min(260, Math.round((w * h) / 6500));
    const [ink, accent] = [pen("ink", 0.7), pen("accent")];
    ctx.lineWidth = 1.2;
    ctx.lineJoin = "round";
    for (let i = 0; i < count; i++) {
      let x = (i * 137.5) % (w + 80) - 40, y = (i * 91.7 + 40) % h;
      ctx.beginPath(); // un tracé par filet : le navigateur peint bien plus vite qu'un seul grand tracé
      ctx.moveTo(x, y);
      for (let n = 0; n < 16; n++) {
        let turn = Math.sin(x * 0.005 + t * 0.12) * 1.5 + Math.cos(y * 0.007 - t * 0.1) * 1.3;
        const far = mouse.on ? Math.hypot(x - mouse.x, y - mouse.y) : 1e4;
        if (far < 140) turn += (1 - far / 140) * 1.8 * mouse.on;
        x += Math.cos(turn) * 10;
        y += Math.sin(turn) * 10;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = i % 6 ? ink : accent;
      ctx.stroke();
    }
  }

  // ---------- Courbes de niveau : un relief qui se déforme ----------
  const CELL = 18, GAP = 0.36;
  function contours({ ctx, w, h, t, mouse, pen }) {
    const nx = Math.ceil(w / CELL) + 1, ny = Math.ceil(h / CELL) + 1;
    const high = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = i * CELL, y = j * CELL;
      high[j * nx + i] = (relief(x, y, t) + (mouse.on ? Math.exp(-((x - mouse.x) ** 2 + (y - mouse.y) ** 2) / 14000) * 1.2 * mouse.on : 0)) / GAP;
    }
    const [ink, accent] = [new Path2D(), new Path2D()];
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const at = j * nx + i, a = high[at], b = high[at + 1], c = high[at + nx], d = high[at + nx + 1];
      const last = Math.floor(Math.max(a, b, c, d));
      for (let level = Math.ceil(Math.min(a, b, c, d)); level <= last; level++) {
        const cut = [];
        if (a > level !== b > level) cut.push(i + (level - a) / (b - a), j);
        if (b > level !== d > level) cut.push(i + 1, j + (level - b) / (d - b));
        if (c > level !== d > level) cut.push(i + (level - c) / (d - c), j + 1);
        if (a > level !== c > level) cut.push(i, j + (level - a) / (c - a));
        const path = level % 4 ? ink : accent;
        for (let n = 0; n + 3 < cut.length; n += 4) { path.moveTo(cut[n] * CELL, cut[n + 1] * CELL); path.lineTo(cut[n + 2] * CELL, cut[n + 3] * CELL); }
      }
    }
    ctx.lineCap = "round";
    ctx.lineWidth = 1;
    ctx.strokeStyle = pen("ink", 0.7);
    ctx.stroke(ink);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = pen("accent", 0.9);
    ctx.stroke(accent);
  }

  // ---------- Ondes : des gouttes, et une à chaque passage de la souris ----------
  const EVERY = 0.75, LIFE = 6;
  function ripples(s) {
    const { ctx, w, h, t, pen } = s;
    const n = Math.floor(t / EVERY);
    const drops = [...s.drops];
    for (let i = n - 8; i <= n; i++) { const r = random(i * 77 + 1); drops.push([r() * w, r() * h, i * EVERY]); }
    ctx.lineWidth = 1.4;
    for (const [x, y, born] of drops) for (let ring = 0; ring < 4; ring++) {
      const age = t - born, size = age * 46 - ring * 16;
      if (size < 2 || age > LIFE) continue;
      ctx.strokeStyle = pen(ring ? "ink" : "accent", (1 - age / LIFE) * (ring ? 0.9 : 1.2));
      ctx.beginPath();
      ctx.ellipse(x, y, size, size * 0.6, 0, 0, 7);
      ctx.stroke();
    }
  }
  function touchWater(s) {
    const { mouse, t } = s, last = s.drops.at(-1);
    s.drops = s.drops.filter(([, , born]) => t - born < LIFE).slice(-10);
    if (mouse.on > 0.3 && Math.hypot(mouse.x - (last?.[0] ?? -1e4), mouse.y - (last?.[1] ?? -1e4)) > 110) s.drops.push([mouse.x, mouse.y, t]);
  }

  fx.add("bg", {
    courants: backdrop({ draw: currents }),
    niveaux: backdrop({ draw: contours }),
    ondes: backdrop({ setup: (s) => { s.drops ??= []; }, step: touchWater, draw: ripples }),
  }, ["bgColor"]);
})();
