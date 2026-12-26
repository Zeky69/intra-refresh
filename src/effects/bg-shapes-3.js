// Fonds vivants : code. Circuit, grille néon, briques. Couleurs et outils : bg-shapes-1.js ; calculs : bg-shapes-math.js.
(() => {
  const I42 = globalThis.I42;
  const { fx, bgMath: { random, heap } } = I42;
  const { backdrop, hues, sheet, kept } = fx;
  const TAU = Math.PI * 2;
  const { sin, exp, min, max, hypot, floor, ceil } = Math;

  // ---------- Circuit : des puces, des faisceaux de pistes, des impulsions qui les parcourent ----------
  const PITCH = 13, WAYS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  function placeCircuit(s) {
    const nx = ceil(s.w / PITCH) + 1, ny = ceil(s.h / PITCH) + 1, r = random(17), busy = new Set(), crossed = new Set();
    const id = (i, j) => (j + 4) * 4096 + i + 4, free = (i, j) => i >= -2 && j >= -2 && i <= nx + 1 && j <= ny + 1 && !busy.has(id(i, j));
    const tracks = [], chips = [];
    const chip = (x, y, wide, tall) => {
      if (chips.some((c) => x < c.x + c.wide + 9 && c.x < x + wide + 9 && y < c.y + c.tall + 7 && c.y < y + tall + 7)) return;
      chips.push({ x, y, wide, tall });
      for (let j = y - 1; j <= y + tall + 1; j++) for (let i = x - 1; i <= x + wide + 1; i++) busy.add(id(i, j));
    };
    // Des pistes voisines qui font les mêmes virages : elles restent parallèles.
    function bundle(starts, way) {
      const plan = [];
      for (let n = 0, at = way; n < 9; n++) { const long = 3 + floor(r() * 9); for (let k = 0; k < long; k++) plan.push(at); at = (at + (n % 2 ? (way - at + 8) % 8 === 1 ? 1 : 7 : r() < 0.5 ? 1 : 7)) % 8; }
      const ends = starts.map(() => floor(plan.length * (0.35 + r() * 0.65)));
      starts.forEach(([i, j], lane) => {
        const points = [[i, j]];
        for (let n = 0; n < ends[lane]; n++) {
          const [di, dj] = WAYS[plan[n]], cut = di && dj ? `${min(i, i + di)},${min(j, j + dj)}` : "";
          if (!free(i + di, j + dj) || (cut && crossed.has(cut))) break;
          i += di; j += dj; busy.add(id(i, j)); if (cut) crossed.add(cut);
          if (n && plan[n] === plan[n - 1]) points.pop();
          points.push([i, j]);
        }
        const far = [0];
        points.forEach(([x, y], n) => { if (n) far.push(far[n - 1] + hypot(x - points[n - 1][0], y - points[n - 1][1]) * PITCH); });
        if (far.at(-1) > PITCH * 3) tracks.push({ points: points.map(([x, y]) => [x * PITCH, y * PITCH]), far, long: far.at(-1), hot: tracks.length % 7 === 3 });
      });
    }
    if (s.w >= 768) { chip(2, floor(ny * 0.5), 3, 4); chip(2, floor(ny * 0.83), 3, 3); }
    for (let n = 0; n < (nx * ny) / 190; n++) chip(floor(r() * nx), floor(r() * ny), 3 + floor(r() * 5), 3 + floor(r() * 4));
    for (const { x, y, wide, tall } of chips) {
      const row = (n, make) => Array.from({ length: n + 1 }, (_, k) => make(k));
      bundle(row(tall, (k) => [x + wide + 1, y + k]), 0); bundle(row(tall, (k) => [x - 1, y + k]), 4);
      bundle(row(wide, (k) => [x + k, y - 1]), 6); bundle(row(wide, (k) => [x + k, y + tall + 1]), 2);
    }
    for (let n = 0; n < (nx * ny) / 60; n++) { const [i, j, way, lanes] = [floor(r() * nx), floor(r() * ny), floor(r() * 4) * 2, 1 + floor(r() * 4)]; bundle(Array.from({ length: lanes }, (_, k) => (way % 4 ? [i + k, j] : [i, j + k])).filter(([a, b]) => free(a, b)), way); }
    Object.assign(s, { tracks, chips });
    // Une impulsion par piste assez longue, dans la limite de ce qui reste calme.
    s.pulses = tracks.filter(({ long }) => long > 90).sort(() => r() - 0.5).slice(0, min(70, ceil((s.w * s.h) / 19000))).map((track) => ({ track, speed: 90 + r() * 90, wait: 200 + r() * 700, start: r() * 900 }));
  }
  const spot = ({ points, far }, at) => { let n = 1; while (n < far.length - 1 && far[n] < at) n++; const p = (at - far[n - 1]) / (far[n] - far[n - 1]); return [points[n - 1][0] + (points[n][0] - points[n - 1][0]) * p, points[n - 1][1] + (points[n][1] - points[n - 1][1]) * p]; };
  function tail(ctx, track, from, to) {
    ctx.beginPath(); ctx.moveTo(...spot(track, from));
    track.points.forEach((point, n) => { if (track.far[n] > from && track.far[n] < to) ctx.lineTo(...point); });
    ctx.lineTo(...spot(track, to)); ctx.stroke();
  }
  const board = (s, hue) => sheet(s, s.w, s.h, (c) => {
    const { pen } = s;
    c.lineJoin = c.lineCap = "round";
    for (const { points, hot } of s.tracks) {
      c.lineWidth = 1.5; c.strokeStyle = hot ? hue(0).of(0.8) : pen("ink", 0.5);
      c.beginPath(); points.forEach((point) => c.lineTo(...point)); c.stroke();
      for (const [x, y] of [points[0], points.at(-1)]) { c.globalCompositeOperation = "destination-out"; c.fillStyle = "#000"; c.beginPath(); c.arc(x, y, 3.4, 0, TAU); c.fill(); c.globalCompositeOperation = "source-over"; c.lineWidth = 1.6; c.stroke(); }
    }
    for (const { x, y, wide, tall } of s.chips) {
      const [left, top, w, h] = [x * PITCH - 7, y * PITCH - 7, wide * PITCH + 14, tall * PITCH + 14];
      c.fillStyle = pen("ink", 0.5);
      for (let k = 0; k <= wide; k++) { c.fillRect((x + k) * PITCH - 2, top - 5, 4, 5); c.fillRect((x + k) * PITCH - 2, top + h, 4, 5); }
      for (let k = 0; k <= tall; k++) { c.fillRect(left - 5, (y + k) * PITCH - 2, 5, 4); c.fillRect(left + w, (y + k) * PITCH - 2, 5, 4); }
      c.fillStyle = hue(0, -0.05).of(0.3); c.strokeStyle = hue(0).of(0.9); c.lineWidth = 1.5;
      c.beginPath(); c.roundRect(left, top, w, h, 4); c.fill(); c.stroke();
      c.strokeStyle = pen("ink", 0.45); c.lineWidth = 1; c.beginPath(); c.roundRect(left + 7, top + 7, w - 14, h - 14, 2); c.stroke();
      c.fillStyle = hue(0, 0.05).dot(0.7); c.beginPath(); c.arc(left + 12, top + 12, 1.8, 0, TAU); c.fill();
    }
  });
  const spark = (s, tint) => sheet(s, 28, 28, (c) => { const fill = c.createRadialGradient(14, 14, 0, 14, 14, 14); [[0, 0.9], [0.25, 0.4], [1, 0]].forEach(([at, part]) => fill.addColorStop(at, tint.of(part))); c.fillStyle = fill; c.fillRect(0, 0, 28, 28); });
  function drawCircuit(s) {
    const { ctx, w, h, t, mouse } = s;
    const { plate, glows } = kept(s, (hue) => ({ plate: board(s, hue), glows: [hue(0, 0.08), hue(45, 0.1)].map((tint) => [tint, spark(s, tint)]) }));
    ctx.drawImage(plate, 0, 0, w, h);
    ctx.lineCap = ctx.lineJoin = "round";
    s.pulses.forEach(({ track, speed, wait, start }, n) => {
      const at = (start + t * speed) % (track.long + wait), [tint, glow] = glows[n % 4 ? 0 : 1], to = min(at, track.long);
      for (const [long, wide, part] of [[95, 1.6, 0.35], [55, 2, 0.6], [24, 2.6, 1]]) if (at - long < track.long) { ctx.lineWidth = wide; ctx.strokeStyle = tint.dot(part); tail(ctx, track, max(0, at - long), to); }
      if (at < track.long) { const [x, y] = spot(track, at); ctx.drawImage(glow, x - 14, y - 14, 28, 28); return; }
      const since = (at - track.long) / speed; // arrivée : la pastille s'allume et un anneau s'ouvre
      if (since > 0.9) return;
      const [x, y] = track.points.at(-1);
      ctx.fillStyle = ctx.strokeStyle = tint.dot(1 - since / 0.9);
      ctx.beginPath(); ctx.arc(x, y, 3.4, 0, TAU); ctx.fill();
      ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(x, y, 4 + since * 15, 0, TAU); ctx.stroke();
    });
    if (!mouse.on) return;
    for (const { points } of s.tracks) for (const [x, y] of [points[0], points.at(-1)]) { // les pastilles proches de la souris
      const near = 1 - hypot(x - mouse.x, y - mouse.y) / 130;
      if (near > 0) { ctx.fillStyle = glows[0][0].dot(near * mouse.on); ctx.beginPath(); ctx.arc(x, y, 2 + near * 2.4, 0, TAU); ctx.fill(); }
    }
  }

  // ---------- Grille néon : l'horizon, un soleil rayé, le sol qui avance ----------
  const LINES = 15;
  function scene(s, hue, place) {
    const { w, h, pen } = s, { x, y, size } = place, r = random(6);
    return sheet(s, w, y + 2, (c) => {
      for (let n = 0; n < (w * y) / 4200; n++) { const big = 0.8 + r() ** 3 * 1.6; c.fillStyle = pen.dot("ink", 0.3 + r() * 0.7); c.fillRect(r() * w, r() ** 1.3 * y * 0.95, big, big); }
      const haze = c.createLinearGradient(0, y - h * 0.3, 0, y);
      haze.addColorStop(0, hue(45).of(0)); haze.addColorStop(1, hue(45).of(0.5));
      c.fillStyle = haze; c.fillRect(0, y - h * 0.3, w, h * 0.3);
      // Les montagnes, en fil de fer, derrière le soleil à gauche et plus hautes à droite.
      [[0.5, 90, 0.4], [1, 62, 0.75]].forEach(([deep, step, part], n) => {
        const tips = Array.from({ length: ceil(w / step) + 2 }, (_, i) => { const px = (i - 0.5) * step, tall = min(1, max(0.12, (Math.abs(px - x) - size) / 330)); return [px, y - (0.25 + r() * 0.75) * tall * h * (0.2 - n * 0.07)]; });
        c.beginPath(); c.moveTo(0, y); tips.forEach((tip) => c.lineTo(...tip)); c.lineTo(w, y); c.closePath();
        c.globalCompositeOperation = "destination-out"; c.fillStyle = "#000"; c.fill(); c.globalCompositeOperation = "source-over";
        c.fillStyle = hue(45, -0.08).of(0.5 * deep); c.fill();
        c.lineWidth = 1; c.strokeStyle = hue(35, 0.05).of(part); c.beginPath();
        tips.forEach(([px, py], i) => { c.lineTo(px, py); if (i % 2) { c.moveTo(px, py); c.lineTo(px + step * 0.3, y); c.moveTo(px, py); c.lineTo(px - step * 0.55, y); c.moveTo(px, py); } });
        c.stroke();
      });
    });
  }
  const sunOf = (s, hue, size) => sheet(s, size * 4, size * 2.6, (c) => {
    const [o, y] = [size * 2, size * 2];
    const glow = c.createRadialGradient(o, y, size * 0.9, o, y, size * 2);
    glow.addColorStop(0, hue(20).of(0.45)); glow.addColorStop(1, hue(20).of(0));
    c.fillStyle = glow; c.fillRect(0, 0, size * 4, size * 2.6);
    c.globalCompositeOperation = "destination-out"; c.fillStyle = "#000"; c.beginPath(); c.arc(o, y, size, 0, TAU); c.fill(); c.globalCompositeOperation = "source-over";
    const fill = c.createLinearGradient(0, y - size, 0, y + size * 0.4);
    fill.addColorStop(0, hue(-25, 0.1).of(1)); fill.addColorStop(0.55, hue(20, 0.02).of(1)); fill.addColorStop(1, hue(85).of(1));
    c.fillStyle = fill; c.fill();
  });
  function drawGrid(s) {
    const { ctx, w, h, t, mouse } = s;
    const place = { x: w >= 768 ? 62 : w / 2, y: Math.round(h * 0.52), size: max(58, min(120, min(w, h) * 0.125)) };
    const { x, y, size } = place;
    const { sky, sun, floorFill, long } = kept(s, (hue) => {
      const fade = (tint, from, to) => { const fill = ctx.createLinearGradient(0, y, 0, h); fill.addColorStop(0, tint.dot(from)); fill.addColorStop(0.5, tint.dot(to)); fill.addColorStop(1, tint.dot(to * 0.9)); return fill; };
      const ground = ctx.createLinearGradient(0, y, 0, h); ground.addColorStop(0, hue(45).of(0.5)); ground.addColorStop(0.35, hue(30).of(0.14)); ground.addColorStop(1, hue(20).of(0.05));
      return { sky: scene(s, hue, place), sun: sunOf(s, hue, size), floorFill: ground, long: [1, 0.7, 0.45, 0.22].map((part) => fade(hue(0, 0.04), 0.1 * part, 0.62 * part)) };
    });
    const hue = hues(s), lean = mouse.on * (mouse.x - w / 2 || 0) * -0.05;
    // Le soleil d'abord, avec ses fentes qui descendent, puis les montagnes et la brume derrière lui.
    const [sx, sy] = [x - lean * 0.15, y - size * 0.34];
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, w, y); ctx.clip();
    ctx.drawImage(sun, sx - size * 2, sy - size * 2, size * 4, size * 2.6);
    ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = "#000";
    for (let n = 0; n < 6; n++) { const p = (n + ((t * 0.11) % 1)) / 6; ctx.fillRect(sx - size, sy - size * 0.35 + p * size * 1.5, size * 2, 1 + p * size * 0.13); }
    ctx.globalCompositeOperation = "destination-over";
    ctx.drawImage(sky, 0, 0, w, y + 2);
    ctx.restore();
    ctx.fillStyle = floorFill; ctx.fillRect(0, y, w, h - y);
    // Les fuyantes.
    const gap = max(70, w / 16), far = ceil(w / gap) + 3;
    ctx.lineWidth = 1.3;
    long.forEach((fill, k) => { // les plus éloignées s'effacent peu à peu, sans bord net
      ctx.strokeStyle = fill; ctx.beginPath();
      for (let n = k ? far + (k - 1) * 14 : -LINES; n < far + k * 14; n++) { ctx.moveTo(x + n * gap * 0.045 + lean * 0.1, y); ctx.lineTo(x + n * gap + lean * 3, h); }
      ctx.stroke();
    });
    // Les traverses, qui viennent vers toi.
    const cross = hue(40, 0.05), deep = h - y;
    for (let n = 0; n < 22; n++) {
      const z = 0.75 + (n + 1 - ((t * 0.45) % 1)) * 0.42, py = y + deep / z ** 1.6;
      if (py > h) continue;
      const part = min(1, 1.5 / z) * min(1, n / 2 + 0.6);
      ctx.strokeStyle = cross.of(part * 0.32); ctx.lineWidth = 5 / z + 1; ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(w, py); ctx.stroke();
      ctx.strokeStyle = cross.dot(part * 0.72); ctx.lineWidth = 0.7 + 1 / z; ctx.stroke();
    }
    // Des traits de lumière qui filent sur les fuyantes.
    for (let n = 0; n < 7; n++) {
      const run = (t * 0.22 + n * 0.39) % 1.6, r = random(n + 90 + floor((t * 0.22 + n * 0.39) / 1.6) * 13), lane = floor(r() * (n % 3 ? far * 1.4 : 5)) - (n % 3 ? 2 : 2);
      if (run > 1) continue;
      const at = (p) => { const k = p ** 2.6; return [x + lane * gap * (0.045 + 0.955 * k) + lean * (0.1 + 2.9 * k), y + deep * k]; };
      ctx.strokeStyle = hue(50, 0.12).dot(1); ctx.lineWidth = 1 + run * 2.4; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(...at(max(0, run - 0.09))); ctx.lineTo(...at(run)); ctx.stroke();
    }
    ctx.lineCap = "butt"; ctx.strokeStyle = hue(20, 0.12).dot(1); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }

  // ---------- Briques : elles tombent, s'empilent, puis s'effacent une à une ----------
  const SIDE = 20, TONES = [55, 0, 28, -14, 95];
  function placeBricks(s) {
    const nx = floor(s.w / SIDE), ny = ceil(s.h / SIDE);
    if (s.heap?.nx === nx && s.heap.ny === ny) return;
    s.heap = heap(nx, ny);
    for (let n = 0; n < 1100; n++) s.heap.turn(0.1); // la page s'ouvre sur un tas déjà formé
  }
  // Une pièce d'un seul tenant : les cases se rejoignent, le dessus est éclairé.
  function brick(s, hue, cells, tone) {
    const wide = max(...cells.map(([i]) => i)) + 1, tall = max(...cells.map(([, j]) => j)) + 1, has = (i, j) => cells.some(([a, b]) => a === i && b === j);
    return sheet(s, wide * SIDE, tall * SIDE, (c) => {
      const body = new Path2D(), top = new Path2D(), dots = new Path2D();
      for (const [i, j] of cells) {
        const [x, y] = [i * SIDE, j * SIDE], [r, d, l, u] = [has(i + 1, j), has(i, j + 1), has(i - 1, j), has(i, j - 1)];
        body.roundRect(x + 1, y + 1, SIDE - 2, SIDE - 2, [l || u ? 0 : 5, r || u ? 0 : 5, r || d ? 0 : 5, l || d ? 0 : 5]);
        if (r) body.rect(x + SIDE - 1, y + 1, 2, SIDE - 2);
        if (d) body.rect(x + 1, y + SIDE - 1, SIDE - 2, 2);
        if (r && d && has(i + 1, j + 1)) body.rect(x + SIDE - 1, y + SIDE - 1, 2, 2);
        if (!u) { top.moveTo(x + (l ? 0 : 5), y + 2); top.lineTo(x + SIDE - (r ? 0 : 5), y + 2); }
        if (!l) { top.moveTo(x + 2, y + (u ? 0 : 5)); top.lineTo(x + 2, y + SIDE - (d ? 0 : 5)); }
        dots.roundRect(x + 6.5, y + 6.5, SIDE - 13, SIDE - 13, 2);
      }
      c.fillStyle = hue(tone).of(0.58); c.fill(body);
      c.fillStyle = hue(tone, 0.08).of(0.4); c.fill(dots);
      c.lineWidth = 1.5; c.strokeStyle = hue(tone, 0.12).dot(0.85); c.stroke(top);
    });
  }
  function drawBricks(s) {
    const { ctx, h, mouse } = s, base = h - s.heap.ny * SIDE, { clock } = s.heap;
    const { arts, trail } = kept(s, (hue) => ({ arts: new Map(), trail: TONES.map((tone) => sheet(s, 8, 70, (c) => { const fill = c.createLinearGradient(0, 0, 0, 70); fill.addColorStop(0, hue(tone).of(0)); fill.addColorStop(1, hue(tone).of(0.24)); c.fillStyle = fill; c.fillRect(0, 0, 8, 70); })) }));
    const hue = hues(s);
    for (const { cells, x, y, tone, still, hit, gone } of s.heap.pieces) {
      const key = `${tone}${cells.join()}`, left = x * SIDE, top = base + y * SIDE;
      if (!arts.has(key)) arts.set(key, brick(s, hue, cells, TONES[tone]));
      const art = arts.get(key);
      if (gone) { // chaque case rapetisse à son tour
        cells.forEach(([i, j], n) => { const p = max(0, min(1, gone * 1.7 - n * 0.14)), size = (SIDE - 2) * (1 - p), at = (SIDE - size) / 2; ctx.fillStyle = hue(TONES[tone], 0.1 * p).of(0.58 + 0.3 * sin(p * 3.14)); ctx.beginPath(); ctx.roundRect(left + i * SIDE + at, top + j * SIDE + at - p * 8, size, size, min(size / 2, 4 + p * 5)); ctx.fill(); });
        continue;
      }
      if (!still) for (const [i, j] of cells) if (!cells.some(([a, b]) => a === i && b < j)) ctx.drawImage(trail[tone], left + i * SIDE, top + j * SIDE - 70, SIDE, 70);
      ctx.drawImage(art, left, top, art.wide, art.tall);
      const since = clock - hit, near = mouse.on ? exp(-((left + art.wide / 2 - mouse.x) ** 2 + (top + art.tall / 2 - mouse.y) ** 2) / 9000) * mouse.on : 0;
      const flash = max(still && since < 0.6 ? 1 - since / 0.6 : 0, near * 0.8); // elle se pose, ou la souris passe
      if (flash > 0.03) { ctx.globalAlpha = flash * 0.5; ctx.drawImage(art, left, top, art.wide, art.tall); ctx.globalAlpha = 1; }
    }
  }

  fx.add("bg", {
    circuit: backdrop({ setup: placeCircuit, draw: drawCircuit }),
    grille: backdrop({ draw: drawGrid }),
    briques: backdrop({ fps: 24, setup: placeBricks, step: (s) => { s.heap.turn(s.dt); }, draw: drawBricks }),
  }, ["bgColor"]);
})();
