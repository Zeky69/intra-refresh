// Fonds vivants : formes. Bulles de savon, lampe à lave, facettes, hexagones. Couleurs et outils : bg-shapes-1.js ; calculs : bg-shapes-math.js.
(() => {
  const I42 = globalThis.I42;
  const { fx, bgMath: { random, loops } } = I42;
  const { backdrop, hues, sheet, kept } = fx;
  const TAU = Math.PI * 2;
  const { sin, cos, min, max, hypot, floor, ceil, PI } = Math;
  // La marge de gauche (le menu de l'intra) est la seule large bande sans carte : chaque fond y met quelque chose.
  const SIDE = 92;

  // ---------- Bulles : elles montent, s'écartent de la souris, et certaines éclatent ----------
  const BALL = 150;
  // La pellicule irisée : toutes les teintes sur le tour, presque rien au centre. Elle tourne ; les reflets restent en place.
  const film = (s, hue) => sheet(s, BALL, BALL, (c) => {
    const o = BALL / 2, r = o - 2, turn = c.createConicGradient(0.6, o, o);
    [0, 70, 150, 215, 300, 40, 0].forEach((deg, i, all) => turn.addColorStop(i / (all.length - 1), hue(deg, 0.08).dot(1)));
    c.fillStyle = turn;
    c.beginPath(); c.arc(o, o, r, 0, TAU); c.fill();
    const keep = c.createRadialGradient(o - 6, o - 4, r * 0.25, o, o, r);
    [[0, 0.03], [0.5, 0.09], [0.78, 0.24], [0.93, 0.5], [0.965, 1], [1, 1]].forEach(([at, part]) => keep.addColorStop(at, `rgb(0 0 0 / ${part})`));
    c.globalCompositeOperation = "destination-in"; c.fillStyle = keep; c.fillRect(0, 0, BALL, BALL);
  });
  const gloss = (s, pen, light) => sheet(s, BALL, BALL, (c) => {
    const o = BALL / 2, r = o - 2, ink = light ? "accent" : "ink";
    c.lineCap = "round";
    c.strokeStyle = pen.dot(ink, 1); c.lineWidth = 5; c.beginPath(); c.arc(o, o, r * 0.8, PI * 1.1, PI * 1.36); c.stroke();
    c.lineWidth = 4; c.beginPath(); c.arc(o, o, r * 0.8, PI * 1.44, PI * 1.47); c.stroke();
    c.strokeStyle = pen.dot(ink, 0.6); c.lineWidth = 2.6; c.beginPath(); c.arc(o, o, r * 0.84, PI * 0.14, PI * 0.36); c.stroke();
  });
  function placeBubbles(s) {
    const wide = s.w >= 768;
    s.bubbles = Array.from({ length: min(64, 16 + Math.round((s.w * s.h) / 34000)) }, (_, i) => {
      const r = random(i + 40), left = wide && i % 3 === 0;
      const size = left ? 5 + r() ** 1.6 * 25 : 6 + r() ** 2.2 * 58;
      return { x: left ? 8 + r() * (SIDE - 16) : r() * s.w, size, pace: 16 + 90 / Math.sqrt(size) + r() * 8, start: r(), sway: 4 + r() * 16, beat: 0.35 + r() * 0.5, spin: r() * 6, end: r() < 0.45 ? 0.35 + r() * 0.5 : 1 };
    });
  }
  function drawBubbles(s) {
    const { ctx, h, t, mouse, pen } = s;
    const { skin, shine } = kept(s, (hue) => ({ skin: film(s, hue), shine: gloss(s, pen, s.light) }));
    const hue = hues(s);
    for (const b of s.bubbles) {
      const way = h + b.size * 4, done = (b.start + (t * b.pace) / way) % 1;
      let x = b.x + sin(t * b.beat + b.spin) * min(b.sway, b.size), y = h + b.size * 2 - done * way, near = 0;
      const dx = x - mouse.x, dy = y - mouse.y, far = hypot(dx, dy) || 1, reach = 110 + b.size;
      if (mouse.on && far < reach) { near = (1 - far / reach) * mouse.on; x += (dx / far) * near * 70; y += (dy / far) * near * 70; }
      if (done > b.end) { // elle a éclaté : quelques gouttes, puis plus rien
        const since = ((done - b.end) * way) / b.pace;
        if (since > 0.6) continue;
        ctx.fillStyle = hue(floor(b.spin * 60), 0.08).dot(1 - since / 0.6);
        ctx.beginPath();
        for (let n = 0; n < 9; n++) { const a = (n / 9) * TAU + b.spin, out = b.size * (1 + since * 1.1), px = x + cos(a) * out, py = y + sin(a) * out + since * since * 40; ctx.moveTo(px + 2, py); ctx.arc(px, py, max(0.6, 1.8 - since * 2), 0, TAU); }
        ctx.fill();
        continue;
      }
      const squash = sin(t * 1.7 + b.spin * 3) * 0.035 + near * 0.1, side = (b.size * 2 * BALL) / (BALL - 4);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1 + squash, 1 - squash);
      ctx.drawImage(shine, -side / 2, -side / 2, side, side);
      ctx.rotate(t * 0.25 + b.spin);
      ctx.drawImage(skin, -side / 2, -side / 2, side, side);
      ctx.restore();
    }
  }

  // ---------- Lampe à lave : des boules qui montent, redescendent, se collent et se séparent ----------
  // Un champ de chaleur en petits points donne le contour (net) et le relief (une petite image agrandie, coupée à ce contour).
  const CELL = 10, PAD = 3, SPREAD = 2.1, FLAT = (1 - 1 / SPREAD ** 2) ** 2; // FLAT : le champ au bord d'une boule seule
  const small = (width, height) => Object.assign(document.createElement("canvas"), { width, height }).getContext("2d");
  function placeLava(s) {
    const wide = s.w >= 768, count = 5 + Math.round((s.w * s.h) / 95000);
    s.balls = Array.from({ length: count + (wide ? 6 : 0) }, (_, i) => {
      const r = random(i + 70), left = wide && i < 6;
      return { x: left ? 18 + r() * (SIDE - 36) : ((i - (wide ? 6 : 0) + 0.2 + r() * 0.6) / count) * s.w, size: left ? 17 + r() * 21 : 40 + r() * 58, time: 46 + r() * 50, start: left ? i / 6 + r() * 0.1 : r(), sway: left ? 9 : 40, spin: r() * 6 };
    });
    const nx = ceil(s.w / CELL) + PAD * 2 + 1, ny = ceil(s.h / CELL) + PAD * 2 + 1, [wax, glow] = [small(nx, ny), small(nx, ny)];
    Object.assign(s, { nx, ny, field: new Float32Array(nx * ny), high: new Float32Array(nx * ny), wax, glow, image: wax.createImageData(nx, ny), halo: wax.createImageData(nx, ny) });
  }
  // Un tracé lisse qui passe entre les points de chaque boucle.
  function smoothPath(all) {
    const path = new Path2D(), at = (v) => (v - PAD) * CELL;
    for (const loop of all) {
      const last = loop.at(-1);
      path.moveTo(at((last[0] + loop[0][0]) / 2), at((last[1] + loop[0][1]) / 2));
      loop.forEach(([x, y], i) => { const next = loop[(i + 1) % loop.length]; path.quadraticCurveTo(at(x), at(y), at((x + next[0]) / 2), at((y + next[1]) / 2)); });
      path.closePath();
    }
    return path;
  }
  function heat(s) {
    const { h, t, mouse, field, nx, ny } = s;
    field.fill(0);
    const ball = (x, y, size) => {
      const cells = (size * SPREAD) / CELL, gx = x / CELL + PAD, gy = y / CELL + PAD, k = 1 / cells ** 2;
      const [left, right, top, low] = [max(1, ceil(gx - cells)), min(nx - 2, gx + cells), max(1, ceil(gy - cells)), min(ny - 2, gy + cells)];
      for (let j = top; j <= low; j++) for (let i = left; i <= right; i++) { const q = 1 - ((i - gx) * (i - gx) + (j - gy) * (j - gy)) * k; if (q > 0) field[j * nx + i] += (q * q) / FLAT; }
    };
    for (const { x, size, time, start, sway, spin } of s.balls) ball(x + sin(t * 0.13 + spin) * sway, h * 0.5 + (h * 0.5 + size * 0.4) * cos((t / time + start) * TAU), size * (1 + sin(t * 0.3 + spin) * 0.06));
    if (mouse.on > 0.05) ball(mouse.x, mouse.y, 34 * mouse.on); // un peu de chaleur sous la souris
    // La cire au repos, en bas et en haut.
    for (let i = 1; i < nx - 1; i++) {
      const wave = sin(i * 0.12 + t * 0.21) * 0.4 + sin(i * 0.047 - t * 0.14) * 0.5;
      for (let n = 0; n < 12; n++) { field[(ny - 2 - n) * nx + i] += max(0, min(1.7, 2.3 - n * 0.24 + wave)); field[(n + 1) * nx + i] += max(0, min(1.5, 1.8 - n * 0.28 - wave)); }
    }
  }
  function drawLava(s) {
    const { ctx, w, h, field, high, nx, ny, image, halo } = s;
    heat(s);
    const { rows, rim } = kept(s, (hue) => ({
      rows: Array.from({ length: ny }, (_, j) => { const p = j / ny, tint = hue(Math.round(85 - p * 95), 0.02 + p * 0.05); return [...tint.rgb, tint.most * 255]; }),
      rim: hue(20, 0.12).dot(0.42),
    }));
    for (let at = 0; at < nx * ny; at++) high[at] = Math.sqrt(max(0, field[at] - 0.7));
    for (let j = 1; j < ny - 1; j++) {
      const [r, g, b, most] = rows[j];
      for (let i = 1; i < nx - 1; i++) {
        const at = j * nx + i, near = field[at];
        if (near < 0.12) { image.data[at * 4 + 3] = halo.data[at * 4 + 3] = 0; continue; }
        const dx = high[at + 1] - high[at - 1], dy = high[at + nx] - high[at - nx];
        const lit = max(0, min(1, 0.4 + (dx * 0.55 + dy * 0.85) * 2.6)); // éclairée d'en haut à gauche
        const shine = lit > 0.72 ? (lit - 0.72) * 0.9 : 0;
        for (const { data } of [image, halo]) { data[at * 4] = r; data[at * 4 + 1] = g; data[at * 4 + 2] = b; }
        image.data[at * 4 + 3] = most * min(0.8, 0.2 + lit * 0.5 + shine);
        halo.data[at * 4 + 3] = most * 0.2 * min(1, near);
      }
    }
    s.wax.putImageData(image, 0, 0);
    s.glow.putImageData(halo, 0, 0);
    ctx.imageSmoothingQuality = "high";
    const put = (from) => ctx.drawImage(from.canvas, -(PAD + 0.5) * CELL, -(PAD + 0.5) * CELL, nx * CELL, ny * CELL);
    put(s.glow);
    const path = smoothPath(loops(field, nx, ny, 1));
    ctx.save(); ctx.clip(path); put(s.wax); ctx.restore();
    ctx.lineWidth = 1.2; ctx.strokeStyle = rim; ctx.stroke(path);
  }

  // ---------- Facettes : une feuille pliée en triangles, une lumière qui tourne autour ----------
  const FACE = 96, STEPS = 12, TONES = [70, 0, 36];
  function placeFacets(s) {
    const nx = ceil(s.w / FACE) + 3, ny = ceil(s.h / (FACE * 0.86)) + 3, r = random(33);
    s.tips = Array.from({ length: nx * ny }, (_, n) => ({ x: ((n % nx) - 1 + (floor(n / nx) % 2) / 2 + (r() - 0.5) * 0.56) * FACE, y: (floor(n / nx) - 1 + (r() - 0.5) * 0.56) * FACE * 0.86, spin: r() * 6.28, z: 0 }));
    s.faces = [];
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const at = j * nx + i, tone = () => (r() < 0.24 ? 0 : r() < 0.3 ? 2 : 1);
      s.faces.push(...(j % 2 ? [[at, at + 1, at + nx + 1], [at, at + nx + 1, at + nx]] : [[at, at + 1, at + nx], [at + 1, at + nx + 1, at + nx]]).map((ends) => [...ends, tone()]));
    }
  }
  function drawFacets(s) {
    const { ctx, w, h, t, mouse, tips } = s, hue = hues(s);
    for (const tip of tips) {
      tip.z = sin(t * 0.22 + tip.spin) * 28 + sin(tip.x * 0.006 + t * 0.16) * 20;
      if (mouse.on) tip.z += Math.exp(-((tip.x - mouse.x) ** 2 + (tip.y - mouse.y) ** 2) / 16000) * 85 * mouse.on;
    }
    // Une lampe se promène au-dessus de la feuille ; la souris en tient une autre, plus petite.
    const lamps = [[w * (0.5 + 0.62 * cos(t * 0.17)), h * (0.5 + 0.55 * sin(t * 0.23)), 230, w * 0.34, 1], [w * (0.5 - 0.6 * cos(t * 0.13 + 1)), h * (0.5 + 0.6 * cos(t * 0.19)), 200, w * 0.2, 0.75]];
    if (mouse.on) lamps.push([mouse.x, mouse.y, 120, 170, 0.8 * mouse.on]);
    const paths = TONES.map(() => Array.from({ length: STEPS }, () => null));
    for (const [ia, ib, ic, tone] of s.faces) {
      const a = tips[ia], b = tips[ib], c = tips[ic];
      const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
      const mx = uy * vz - uz * vy, my = uz * vx - ux * vz, mz = ux * vy - uy * vx, size = hypot(mx, my, mz) || 1;
      const cx = (a.x + b.x + c.x) / 3, cy = (a.y + b.y + c.y) / 3;
      let lit = 0.1 + max(0, (mx * -0.5 + my * -0.6 + mz * 0.62) / size - 0.35) * 0.45;
      for (const [x, y, z, far, force] of lamps) {
        const dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy;
        lit += (max(0, (mx * dx + my * dy + mz * z) / (size * Math.sqrt(d2 + z * z))) ** 2 * 1.5 * force) / (1 + (d2 / (far * far)) * 1.6);
      }
      const step = min(STEPS - 1, floor(lit * STEPS * 0.8));
      const path = paths[tone][step] ??= new Path2D();
      path.moveTo(a.x, a.y); path.lineTo(b.x, b.y); path.lineTo(c.x, c.y); path.closePath();
    }
    ctx.lineWidth = 1;
    ctx.lineJoin = "round";
    paths.forEach((steps, tone) => steps.forEach((path, step) => {
      if (!path) return;
      const part = step / (STEPS - 1), color = hue(TONES[tone], part * 0.05);
      ctx.fillStyle = color.of(0.05 + part * 0.86); ctx.fill(path);
      ctx.strokeStyle = color.dot(0.1 + part * 0.3); ctx.stroke(path);
    }));
  }

  // ---------- Hexagones : une grille qui s'allume par vagues, et sous la souris ----------
  const HEX = 21, LEVELS = 7, WAVE = 2.7, AGE = 9;
  const hexagon = (path, x, y, r) => { for (let n = 0; n < 6; n++) path[n ? "lineTo" : "moveTo"](x + cos(n * PI / 3 + PI / 6) * r, y + sin(n * PI / 3 + PI / 6) * r); path.closePath(); };
  function placeHexes(s) {
    const across = HEX * Math.sqrt(3), r = random(9);
    s.cells = [];
    for (let j = 0; j * HEX * 1.5 < s.h + HEX; j++) for (let i = 0; i * across < s.w + across; i++) s.cells.push({ x: (i + (j % 2) / 2) * across, y: j * HEX * 1.5, own: r(), heat: 0 });
  }
  function drawHexes(s) {
    const { ctx, w, h, t, dt, mouse, pen } = s, hue = hues(s);
    const { grid } = kept(s, () => ({ grid: sheet(s, w, h, (c) => { c.lineWidth = 1; c.strokeStyle = pen("ink", 0.42); const path = new Path2D(); for (const { x, y } of s.cells) hexagon(path, x, y, HEX - 1.5); c.stroke(path); }) }));
    ctx.drawImage(grid, 0, 0, w, h);
    const now = floor(t / WAVE), waves = [];
    for (let n = now - 3; n <= now; n++) { const r = random(n * 31 + 5); waves.push([r() < 0.4 ? 30 : r() * w, r() * h, (t - n * WAVE) * 105, max(0, 1 - (t - n * WAVE) / AGE)]); }
    const [cool, warm, edge] = [0, 1, 2].map(() => Array.from({ length: LEVELS }, () => null));
    for (const cell of s.cells) {
      const { x, y, own } = cell;
      let lit = max(0, sin(t * (0.25 + own * 0.5) + own * 90) - 0.93) * 6;
      for (const [cx, cy, far, part] of waves) { const off = (hypot(x - cx, y - cy) + own * 34 - far) / (70 + far * 0.22); // une vague s'élargit en s'éloignant
      if (off > -1 && off < 0.35) lit += part * (off > 0 ? 1 - off / 0.35 : 1 + off) * (0.45 + own * 0.55); }
      const near = mouse.on ? 1 - hypot(x - mouse.x, y - mouse.y) / 105 : 0;
      cell.heat = max(cell.heat - dt * 0.75, near > 0 ? near * mouse.on * (0.6 + own * 0.5) : 0, 0);
      const value = min(1, max(lit, cell.heat));
      if (value < 0.06) continue;
      const step = min(LEVELS - 1, floor(value * LEVELS)), set = cell.heat > lit ? warm : cool;
      hexagon(set[step] ??= new Path2D(), x, y, (HEX - 4) * (0.45 + value * 0.55));
      if (value > 0.5) hexagon(edge[step] ??= new Path2D(), x, y, HEX - 1.5);
    }
    ctx.lineWidth = 1.4;
    for (let n = 0; n < LEVELS; n++) {
      const part = (n + 1) / LEVELS;
      if (cool[n]) { ctx.fillStyle = hue(40 - n * 8, part * 0.04).of(part * 0.92); ctx.fill(cool[n]); }
      if (warm[n]) { ctx.fillStyle = hue(85, part * 0.06).of(part * 0.92); ctx.fill(warm[n]); }
      if (edge[n]) { ctx.strokeStyle = hue(10, 0.1).dot(part * 0.8); ctx.stroke(edge[n]); }
    }
  }

  fx.add("bg", {
    bulles: backdrop({ setup: placeBubbles, draw: drawBubbles }),
    lave: backdrop({ fps: 24, setup: placeLava, draw: drawLava }),
    facettes: backdrop({ fps: 24, setup: placeFacets, draw: drawFacets }),
    hexagones: backdrop({ fps: 24, setup: placeHexes, draw: drawHexes }),
  }, ["bgColor"]);
})();
