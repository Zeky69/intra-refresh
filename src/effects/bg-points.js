// Fonds vivants faits de points : points aimantés, constellation, neige, voyage. La toile vient de bg-lines.js.
(() => {
  const I42 = globalThis.I42;
  const { fx, bgMath: { random } } = I42;
  const { backdrop } = fx;
  const many = (count, make) => Array.from({ length: count }, (_, i) => make(random(i + 1), i));
  const wrap = (value, size) => ((value % size) + size) % size;
  const dot = (path, x, y, r) => { path.moveTo(x + r, y); path.arc(x, y, r, 0, 7); };
  // Un tracé par opacité : bien moins de travail qu'un trait à la fois.
  const paths = (count) => Array.from({ length: count }, () => new Path2D());

  // ---------- Points aimantés : une grille qui s'écarte sous la souris ----------
  const STEP = 22, REACH = 150;
  // Rien ne bouge loin de la souris : l'image est gardée tant qu'elle est au repos.
  function pulled(s) {
    const { x, y, on } = s.mouse, last = s.last;
    if (last && Math.abs(x - last.x) + Math.abs(y - last.y) < 0.3 && Math.abs(on - last.on) < 0.004) return false;
    s.last = { x, y, on };
  }
  function magnet({ ctx, w, h, mouse, pen }) {
    const [ink, accent] = paths(2);
    for (let y = STEP / 2; y < h; y += STEP) for (let x = STEP / 2; x < w; x += STEP) {
      const dx = x - mouse.x, dy = y - mouse.y, far = Math.hypot(dx, dy) || 1;
      const pull = far < REACH ? (1 - far / REACH) * mouse.on : 0;
      if (pull > 0.02) dot(accent, x + (dx / far) * pull * 24, y + (dy / far) * pull * 24, 1.2 + pull * 1.8);
      else ink.rect(x - 1.1, y - 1.1, 2.2, 2.2);
    }
    ctx.fillStyle = pen.dot("ink", 0.8);
    ctx.fill(ink);
    ctx.fillStyle = pen.dot("accent");
    ctx.fill(accent);
  }

  // ---------- Constellation : des points qui se relient quand ils se croisent ----------
  const LINK = 130, SHADES = 5;
  function stars(s) {
    const { ctx, w, h, t, mouse, pen } = s;
    const all = s.stars.map(({ x, y, vx, vy }) => [wrap(x + vx * t, w), wrap(y + vy * t, h)]);
    if (mouse.on > 0.5) all.push([mouse.x, mouse.y]);
    const lines = paths(SHADES), [ink, accent] = paths(2);
    for (let i = 0; i < all.length; i++) {
      const [x, y] = all[i];
      if (i < s.stars.length) dot(i % 7 ? ink : accent, x, y, i % 7 ? 1.7 : 2.5);
      for (let j = i + 1; j < all.length; j++) {
        const far = Math.hypot(x - all[j][0], y - all[j][1]);
        if (far >= LINK) continue;
        const line = lines[Math.floor((far / LINK) * SHADES)];
        line.moveTo(x, y);
        line.lineTo(all[j][0], all[j][1]);
      }
    }
    ctx.lineWidth = 1;
    lines.forEach((line, i) => { ctx.strokeStyle = pen("accent", 1 - i / SHADES); ctx.stroke(line); });
    ctx.fillStyle = pen.dot("ink");
    ctx.fill(ink);
    ctx.fillStyle = pen.dot("accent");
    ctx.fill(accent);
  }
  function placeStars(s) {
    s.stars = many(Math.min(130, Math.round((s.w * s.h) / 11000)), (r) => {
      const x = r() * s.w, y = r() * s.h, speed = 3 + r() * 6, way = r() * 6.283;
      return { x, y, vx: Math.cos(way) * speed, vy: Math.sin(way) * speed };
    });
  }

  // ---------- Neige : elle tombe et contourne la souris ----------
  const DEPTHS = 4;
  function snow(s) {
    const { ctx, w, h, t, mouse, pen } = s;
    const layers = paths(DEPTHS);
    for (const { x: x0, y: y0, near, phase } of s.flakes) {
      let x = wrap(x0 + Math.sin(t * 0.5 + phase) * 16 * near, w), y = wrap(y0 + t * 22 * near, h + 12) - 6;
      const dx = x - mouse.x, dy = y - mouse.y, far = Math.hypot(dx, dy) || 1;
      if (far < 90) { const push = ((90 - far) / far) * 0.7 * mouse.on; x += dx * push; y += dy * push; }
      dot(layers[Math.min(DEPTHS - 1, Math.floor((near - 0.4) * DEPTHS))], x, y, near * 2);
    }
    layers.forEach((layer, i) => { ctx.fillStyle = pen.dot("ink", 0.55 + (0.45 * i) / (DEPTHS - 1)); ctx.fill(layer); });
  }
  function placeFlakes(s) {
    s.flakes = many(Math.min(320, Math.round((s.w * s.h) / 4800)), (r, i) => ({ x: r() * s.w, y: r() * s.h, near: 0.4 + r(), phase: i }));
  }

  // ---------- Voyage : des étoiles qui filent vers toi ----------
  const RINGS = 6;
  function travel(s) {
    const { ctx, w, h, t, mouse, pen } = s;
    const cx = w / 2 + (mouse.on ? (mouse.x - w / 2) * 0.12 * mouse.on : 0), cy = h / 2 + (mouse.on ? (mouse.y - h / 2) * 0.12 * mouse.on : 0);
    const [ink, accent] = [paths(RINGS), paths(RINGS)];
    s.trip.forEach(({ cos, sin, start }, i) => {
      const deep = 1 - ((start + t * 0.05) % 1), tail = deep + 0.02;
      const x = cx + cos / deep, y = cy + sin / deep;
      if (x < -60 || y < -60 || x > w + 60 || y > h + 60) return;
      const path = (i % 8 ? ink : accent)[Math.min(RINGS - 1, Math.floor((1 - deep) * RINGS))];
      path.moveTo(cx + cos / tail, cy + sin / tail);
      path.lineTo(x, y);
    });
    ctx.lineCap = "round";
    for (let i = 0; i < RINGS; i++) {
      ctx.lineWidth = 1.1 + (i / RINGS) * 1.5;
      ctx.strokeStyle = pen("ink", 0.5 + (0.8 * i) / RINGS);
      ctx.stroke(ink[i]);
      ctx.strokeStyle = pen("accent", 0.5 + (0.8 * i) / RINGS);
      ctx.stroke(accent[i]);
    }
  }
  function placeTrip(s) {
    const wide = Math.hypot(s.w, s.h) / 2;
    s.trip = many(420, (r) => { const way = r() * 6.283, far = 20 + r() * wide * 0.8; return { cos: Math.cos(way) * far, sin: Math.sin(way) * far, start: r() }; });
  }

  fx.add("bg", {
    aimant: backdrop({ step: pulled, draw: magnet }),
    constellation: backdrop({ setup: placeStars, draw: stars }),
    neige: backdrop({ setup: placeFlakes, draw: snow }),
    voyage: backdrop({ setup: placeTrip, draw: travel }),
  }, ["bgColor"]);
})();
