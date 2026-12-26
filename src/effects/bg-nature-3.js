// Fonds vivants, la nature : l'eau et le ciel. Averse, orage, aurore et bassin de carpes koï. Outils dans bg-nature-1.js.
(() => {
  const I42 = (globalThis.I42 ??= {});
  const hash = I42.nature.hash;

  // ---------- Calculs, sans page (tests/unit/fonds-nature.test.mjs) ----------
  // Les éclairs : un par tranche de 13 secondes, jamais dans les 4,5 dernières. Deux éclairs sont donc à plus de 8 secondes l'un de l'autre.
  // Rend l'éclair en cours : son numéro, son âge en secondes et sa force, qui monte en un quart de seconde puis s'efface.
  const SLOT = 13, LASTS = 1.9;
  function strike(seconds) {
    const n = Math.floor(seconds / SLOT), age = seconds - n * SLOT - 0.5 - hash(n + 0.3) * 4;
    if (age < 0 || age > LASTS) return null;
    return { n, age, force: age < 0.25 ? age / 0.25 : (1 - (age - 0.25) / (LASTS - 0.25)) ** 1.6 };
  }
  // Un trait d'éclair : une ligne brisée de (x, y) vers le bas, et ses fourches. Rend une liste de tracés [[x, y], …].
  function bolt(r, x, y, down, lean = 0, depth = 0) {
    const main = [[x, y]], all = [main], steps = Math.max(4, Math.round(down / 17));
    for (let i = 0; i < steps; i++) {
      x += (r() - 0.5) * (i % 3 ? 26 : 52) + lean * 9;
      y += down / steps;
      main.push([x, y]);
      if (depth < 2 && i > 1 && r() < 0.2) all.push(...bolt(r, x, y, (down - (down * i) / steps) * (0.3 + r() * 0.35), r() < 0.5 ? -1.6 : 1.6, depth + 1));
    }
    return all;
  }
  // Une carpe : elle avance, flâne, revient quand elle sort du bassin et fuit ce qui l'approche. La colonne suit la tête, segment par segment.
  const BONES = 15;
  const turnTo = (from, to, most) => { const gap = Math.atan2(Math.sin(to - from), Math.cos(to - from)); return from + Math.max(-most, Math.min(most, gap)); };
  function swim(fish, others, { w, h, t, dt, mouse }) {
    let { x, y, dir } = fish, rate = 1.1, hurry = 1;
    const far = Math.hypot(x - mouse.x, y - mouse.y);
    let want = dir + (Math.sin(t * 0.31 * fish.beat + fish.phase) * 0.6 + Math.sin(t * 0.13 + fish.phase * 3) * 0.4) * dt;
    if (x < -30 || y < -30 || x > w + 30 || y > h + 30) { want = Math.atan2(h * fish.goal[1] - y, w * fish.goal[0] - x); rate = 1.6; }
    for (const o of others) if (o !== fish && Math.hypot(o.x - x, o.y - y) < (o.long + fish.long) * 0.42) { want = Math.atan2(y - o.y, x - o.x); rate = 0.9; }
    if (mouse.on > 0.05 && far < 190) { const fear = (1 - far / 190) * mouse.on; want = Math.atan2(y - mouse.y, x - mouse.x); rate = 2 + fear * 5; hurry = 1 + fear * 4; }
    fish.pace += (hurry - fish.pace) * Math.min(1, dt * (hurry > fish.pace ? 5 : 0.9));
    dir = turnTo(dir, want, Math.min(rate, (fish.speed * fish.pace) / (fish.long * 0.55)) * dt); // jamais plus serré que son corps ne le permet
    x += Math.cos(dir) * fish.speed * fish.pace * dt;
    y += Math.sin(dir) * fish.speed * fish.pace * dt;
    Object.assign(fish, { x, y, dir, wave: fish.wave + dt * (2.2 + fish.pace * 2.4) });
    const gap = fish.long / (BONES - 1), { spine } = fish;
    spine[0] = [x, y];
    for (let i = 1; i < BONES; i++) {
      const [ax, ay] = spine[i - 1], dx = spine[i][0] - ax, dy = spine[i][1] - ay, d = Math.hypot(dx, dy) || 1;
      spine[i] = [ax + (dx / d) * gap, ay + (dy / d) * gap];
    }
  }
  // La colonne, plus l'ondulation qui grandit vers la queue ; avec, en chaque point, la direction du corps.
  function bodyOf({ spine, wave, long, pace }) {
    const bent = spine.map(([x, y], i) => {
      const [a, b] = [spine[Math.max(0, i - 1)], spine[Math.min(BONES - 1, i + 1)]], angle = Math.atan2(a[1] - b[1], a[0] - b[0]);
      const slip = Math.sin(wave - i * 0.42) * long * 0.062 * (0.12 + (i / (BONES - 1)) ** 1.7) * Math.min(1.7, 0.75 + pace * 0.25);
      return [x - Math.sin(angle) * slip, y + Math.cos(angle) * slip];
    });
    return bent.map(([x, y], i) => { const [a, b] = [bent[Math.max(0, i - 1)], bent[Math.min(BONES - 1, i + 1)]]; return [x, y, Math.atan2(a[1] - b[1], a[0] - b[0])]; });
  }
  Object.assign(I42.nature, { strike, bolt, swim, bodyOf, BONES });
  const { fx } = I42;
  if (!fx) return;
  const { random } = I42.bgMath;
  const { scene, sheet, put, circle, glow, wrap, many, count, mix, turn } = I42.nature;
  const TAU = Math.PI * 2;

  // ---------- Averse : trois rideaux de pluie, des gouttes qui éclatent et des ronds dans l'eau ----------
  // Chaque goutte refait le même tour : chute, éclat, rond. La souris sert de parapluie.
  const RAIN = [{ one: 3400, most: 360, fast: 620, long: 18, wide: 1, from: 0.7, part: 0.6 }, { one: 6000, most: 210, fast: 860, long: 32, wide: 1.4, from: 0.78, part: 0.85 }, { one: 12000, most: 100, fast: 1120, long: 54, wide: 2, from: 0.87, part: 1 }];
  function pour(s, { shades, lean = 0.12, splash = true }) {
    const { ctx, w, h, t, mouse } = s, dry = 64 * mouse.on;
    ctx.lineCap = "round";
    RAIN.forEach((layer, l) => {
      const tour = (h + 60) / layer.fast + 0.75, lines = new Path2D(), rings = [new Path2D(), new Path2D(), new Path2D()], spray = new Path2D();
      for (let i = 0, n = count(s, layer.one, layer.most); i < n; i++) {
        const at = t / tour + hash(i + l * 700), turnOf = Math.floor(at), age = (at - turnOf) * tour, key = i * 3.7 + turnOf * 17.3 + l * 97;
        const land = h * (layer.from + hash(key + 0.7) * (0.99 - layer.from)), down = land + 40, x0 = hash(key) * (w + h * lean) - h * lean * 0.5, falls = down / layer.fast;
        if (age < falls) {
          const y = age * layer.fast - 40, x = x0 - (land - y) * lean;
          if (dry > 5 && Math.abs(x - mouse.x) < dry && y > mouse.y - Math.sqrt(dry * dry - (x - mouse.x) ** 2)) continue;
          lines.moveTo(x, y); lines.lineTo(x - layer.long * lean, y - layer.long);
          continue;
        }
        const part = (age - falls) / 0.75, big = (8 + l * 7) * (0.7 + hash(key + 0.2) * 0.6);
        if (!splash || part > 1 || (dry > 5 && Math.abs(x0 - mouse.x) < dry && land > mouse.y)) continue;
        for (let k = 0; k < (l ? 2 : 1); k++) { const size = big * (part * 2.2 - k * 0.6); if (size > 0.6) { const ring = rings[Math.min(2, Math.floor(part * 3))]; ring.moveTo(x0 + size, land); ring.ellipse(x0, land, size, size * 0.32, 0, 0, TAU); } }
        if (part < 0.5) for (let k = 0; k < 4; k++) { const u = part * 2, dx = (k - 1.5) * big * 0.62 * u, dy = u * (1 - u) * big * (2.6 + hash(key + k) * 1.8), r = (0.7 + l * 0.35) * (1.1 - u * 0.6); spray.moveTo(x0 + dx + r, land - dy); spray.arc(x0 + dx, land - dy, r, 0, 7); }
      }
      ctx.lineWidth = layer.wide;
      ctx.strokeStyle = shades[l];
      ctx.stroke(lines);
      if (!splash) return;
      ctx.lineWidth = 0.8 + l * 0.3;
      rings.forEach((ring, k) => { ctx.globalAlpha = 1 - k * 0.32; ctx.stroke(ring); });
      ctx.globalAlpha = 1;
      ctx.fillStyle = shades[l];
      ctx.fill(spray);
    });
  }
  const shower = scene({
    make(s, { tint, accent, ink }) {
      const water = mix(accent, ink, 0.25), ground = s.ctx.createLinearGradient(0, s.h * 0.56, 0, s.h), sky = s.ctx.createLinearGradient(0, 0, 0, s.h * 0.5);
      ground.addColorStop(0, tint(accent, 0, 0)); ground.addColorStop(0.5, tint(accent, 0.2, 0.7)); ground.addColorStop(1, tint(accent, 0.34));
      sky.addColorStop(0, tint(water, 0.26)); sky.addColorStop(1, tint(water, 0, 0));
      return { ground, sky, shades: RAIN.map(({ part }, l) => tint(l === 1 ? accent : water, part)) };
    },
    draw(s, made) {
      const { ctx, w, h } = s;
      ctx.fillStyle = made.sky; ctx.fillRect(0, 0, w, h * 0.5);
      ctx.fillStyle = made.ground; ctx.fillRect(0, h * 0.56, w, h * 0.44);
      pour(s, made);
    },
  });

  // ---------- Orage : des nuages épais, la pluie en biais, un éclair de temps en temps ----------
  const CLOUD = 1700;
  const clouds = (seed, tint, color, [low, high], tall) => sheet(CLOUD, tall, (ctx) => {
    const r = random(seed);
    // Du fond vers l'avant : de gros volumes, puis des bourgeons plus petits, éclairés par le haut.
    const puffs = many(330, (_, i) => { const row = i / 330, x = r() * CLOUD, belly = 0.5 + 0.2 * Math.sin((x / CLOUD) * TAU * 3 + seed) + 0.1 * Math.sin((x / CLOUD) * TAU * 7); return { x, y: tall * belly * (row * 0.8 + r() * 0.35), size: tall * (0.07 + r() * r() * 0.15) * (1.5 - row * 0.7) }; });
    for (const { x, y, size } of puffs) for (const at of [x, x - CLOUD, x + CLOUD]) {
      if (at < -size * 2 || at > CLOUD + size * 2) continue;
      ctx.save();
      ctx.translate(at, y);
      ctx.scale(1.5, 1);
      const fill = ctx.createRadialGradient(0, -size * 0.55, 0, 0, 0, size), top = high * (1 - (y / tall) * 0.7);
      [[0, top, 0.5], [0.45, (low + top) / 2, 0.42], [0.8, low, 0.26], [1, low, 0]].forEach(([to, part, alpha]) => fill.addColorStop(to, tint(color, part, alpha)));
      ctx.fillStyle = fill;
      circle(ctx, 0, 0, size);
      ctx.restore();
    }
  }, { corner: true, ratio: 0.6 });
  const storm = scene({
    make(s, { tint, accent, ink, light }) {
      const slate = mix(accent, light ? [130, 132, 142] : ink, light ? 0.75 : 0.6), tall = Math.min(400, s.h * 0.46), sky = s.ctx.createLinearGradient(0, 0, 0, s.h);
      sky.addColorStop(0, tint(slate, 0.45)); sky.addColorStop(0.6, tint(slate, 0.16)); sky.addColorStop(1, tint(slate, 0.05));
      return { sky, tall, rows: [clouds(5, tint, slate, light ? [0.7, 0.2] : [0.16, 0.85], tall), clouds(11, tint, slate, light ? [1, 0.3] : [0.04, 1.15], tall * 0.8)], shades: RAIN.map(({ part }) => tint(slate, part * 0.8)), halo: glow(900, tint, accent, 1), hot: tint(mix(accent, ink, 0.6), 1), warm: tint(accent, 1, 0.35), pace: fx.more("bgSpeed", 100) / 100, bolts: {} };
    },
    draw(s, { sky, tall, rows, shades, halo, hot, warm, pace, bolts }) {
      const { ctx, w, h, t, pen } = s;
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
      const drift = (node, speed, high) => { for (let at = wrap(t * speed, CLOUD) - CLOUD; at < w; at += CLOUD) ctx.drawImage(node, at, -high * 0.08, CLOUD, high); };
      drift(rows[0], 7, tall);
      // Les éclairs comptent en vraies secondes, quelle que soit la vitesse choisie. Image fixe : un éclair déjà adouci.
      const now = fx.calm() ? { n: 3, force: 0.7 } : strike(t / pace);
      if (now) {
        const side = hash(now.n + 0.11), x = w * (side < 0.35 ? 0.02 + side * 0.15 : side > 0.7 ? 0.9 + (side - 0.7) * 0.25 : side), y = tall * 0.2;
        s.hit = x;
        const paths = (bolts[now.n] ??= bolt(random(now.n + 40), x, y, h * (0.6 + hash(now.n + 0.5) * 0.22)));
        ctx.globalAlpha = now.force * 0.85;
        put(ctx, halo, x, tall * 0.42, w < 700 ? 0.6 : 1);
        ctx.lineJoin = ctx.lineCap = "round";
        for (const [color, wide] of [[warm, 15], [hot, 5], [pen.dot("ink"), 2]]) paths.forEach((points, i) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = wide * (i ? 0.5 : 1);
          ctx.globalAlpha = now.force * (i ? 0.7 : 1);
          ctx.beginPath(); points.forEach(([px, py]) => ctx.lineTo(px, py)); ctx.stroke();
        });
        ctx.globalAlpha = 1;
      }
      drift(rows[1], 16, tall * 0.8);
      if (now) { ctx.globalAlpha = now.force * 0.4; put(ctx, halo, s.hit, tall * 0.2, 0.5); ctx.globalAlpha = 1; } // la lueur traverse le nuage
      pour(s, { shades, lean: 0.34, splash: false });
    },
  });

  // ---------- Aurore : trois rideaux de lumière qui ondulent, sur un ciel étoilé ----------
  const VEILS = [{ y: 0.5, tall: 0.5, hue: 38, k: 0.0021, pace: 0.05, part: 0.6 }, { y: 0.62, tall: 0.56, hue: -24, k: 0.0028, pace: -0.07, part: 0.8 }, { y: 0.74, tall: 0.62, hue: 0, k: 0.0017, pace: 0.06, part: 1 }];
  const STRIP = 5;
  const peak = (x, long) => Math.abs((wrap(x, long) / long) * 2 - 1);
  const shoreline = (w, tint, color, light) => sheet(w, 74, (ctx) => {
    [[0.3, 0.08, 330, 40], [0.7, 0.2, 210, 22]].forEach(([day, night, long, high], l) => {
      ctx.fillStyle = tint(color, light ? day : night);
      ctx.beginPath(); ctx.moveTo(0, 73);
      for (let x = 0; x <= w + 4; x += 4) ctx.lineTo(x, 70 - high * (0.3 + 0.7 * Math.sin(x * 0.0031 + 1 + l * 2) ** 2) * peak(x + l * 90, long) - peak(x, 73) * high * 0.3 - peak(x, 31) * high * 0.12);
      ctx.lineTo(w, 73); ctx.fill();
    });
  }, { corner: true });
  const lights = scene({
    fps: 24,
    make(s, { tint, accent, ink, light }) {
      const strip = ({ hue, part }) => sheet(4, 256, (ctx) => {
        const fill = ctx.createLinearGradient(0, 0, 0, 256), [low, high] = [mix(turn(accent, hue), ink, 0.14), mix(turn(accent, hue + 75), ink, 0.2)];
        [[0, high, 0], [0.35, high, 0.28], [0.7, low, 0.62], [0.9, low, 1], [0.955, mix(low, ink, 0.3), 0.8], [1, low, 0]].forEach(([at, color, alpha]) => fill.addColorStop(at, tint(color, part, alpha)));
        ctx.fillStyle = fill; ctx.fillRect(0, 0, 4, 256);
      }, { corner: true, ratio: 1 });
      return { land: shoreline(s.w, tint, mix(accent, ink, 0.3), light), strips: VEILS.map(strip), soft: sheet(s.w, s.h, () => {}, { corner: true, ratio: 0.34 }), stars: many(count(s, 9000, 170), (r) => [r(), r(), 0.6 + r() ** 3 * 1.3, r() * 9]) };
    },
    draw(s, { strips, soft, stars, land }) {
      const { ctx, w, h, t, pen } = s, veil = soft.getContext("2d");
      ctx.fillStyle = pen.dot("ink");
      for (const [x, y, r, beat] of stars) { ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t * 0.8 + beat); circle(ctx, x * w, y * h, r); }
      ctx.globalAlpha = 1;
      veil.clearRect(0, 0, w, h);
      VEILS.forEach(({ y, tall, k, pace, hue }, l) => {
        for (let x = 0; x < w; x += STRIP) {
          const at = x + Math.sin(x * k * 1.7 + t * 0.09 + l) * 120, fold = Math.sin(at * k + t * pace + l * 2) * 0.13 + Math.sin(at * k * 2.9 - t * pace * 1.6 + hue) * 0.055;
          const ray = 0.62 + 0.24 * Math.sin(at * 0.061 + t * 0.5 + l) + 0.14 * Math.sin(at * 0.137 - t * 0.7), glowing = Math.max(0, 0.5 + 0.5 * Math.sin(at * k * 1.3 - t * 0.11 + l * 1.7));
          const long = h * tall * (0.55 + 0.45 * ray), base = h * (y - 0.08 + fold);
          veil.globalAlpha = Math.min(1, (0.18 + glowing * 0.82) * ray);
          veil.drawImage(strips[l], 0, 0, 4, 256, x, base - long, STRIP + 0.5, long);
        }
      });
      ctx.drawImage(soft, 0, 0, w, h);
      // Au bas de la page, un lac où le ciel se reflète.
      const shore = h * 0.8, { width, height } = soft;
      ctx.save(); ctx.translate(0, h); ctx.scale(1, -1); ctx.globalAlpha = 0.55;
      for (let y = 0; y < h - shore; y += 6) ctx.drawImage(soft, 0, height * (0.8 - ((h - shore - y) / (h - shore)) * 0.62), width, height * 0.62 * (6 / (h - shore)), Math.sin(y * 0.35 + t * 1.3) * (h - shore - y) * 0.05, y, w, 6.5);
      ctx.restore();
      ctx.drawImage(land, 0, shore - 70, w, 74);
    },
  });

  // ---------- Carpes koï : vues du dessus, sous les nénuphars ----------
  const WIDTHS = [0.52, 0.72, 0.88, 1, 1.04, 1, 0.92, 0.82, 0.7, 0.58, 0.46, 0.36, 0.28, 0.22, 0.17];
  const COATS = [[0, 1, [[2, 0.9], [6, 1], [10, 0.7]]], [1, 0, [[4, 0.5]]], [0, 3, [[1, 0.7], [5, 0.8], [8, 0.9], [11, 0.5]]], [2, 0, []], [3, 1, [[3, 0.8], [8, 0.9]]], [4, 0, [[1, 0.9], [7, 0.8]]]]; // corps, taches, [vertèbre, taille]
  function outline(ctx, body, wide) {
    const side = (k) => body.map(([x, y, a], i) => [x - Math.sin(a) * WIDTHS[i] * wide * k, y + Math.cos(a) * WIDTHS[i] * wide * k]);
    const [hx, hy, ha] = body[0], points = [...side(1), ...side(-1).reverse(), [hx + Math.cos(ha) * wide * 0.62, hy + Math.sin(ha) * wide * 0.62]];
    ctx.beginPath();
    points.forEach(([x, y], i) => { const [nx, ny] = points[(i + 1) % points.length]; if (!i) ctx.moveTo((x + nx) / 2, (y + ny) / 2); else ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2); });
    ctx.closePath();
  }
  function fin(ctx, [x, y, a], out, back, long, wide) {
    const at = a + Math.PI - out * back;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(at - out * 0.75) * long * 0.8, y + Math.sin(at - out * 0.75) * long * 0.8, x + Math.cos(at) * long, y + Math.sin(at) * long);
    ctx.quadraticCurveTo(x + Math.cos(at + out * wide) * long * 0.7, y + Math.sin(at + out * wide) * long * 0.7, x, y);
    ctx.fill();
  }
  function paintFish(ctx, fish, { coats, veil, shade, dark }) {
    const body = bodyOf(fish), wide = fish.long * 0.112, [main, spots, marks] = COATS[fish.coat], tail = body[BONES - 1];
    ctx.save(); ctx.translate(9, 14); ctx.fillStyle = shade; outline(ctx, body, wide); ctx.fill(); ctx.restore();
    const flap = Math.sin(fish.wave * 0.7) * 0.22;
    ctx.fillStyle = veil[main];
    for (const out of [1, -1]) {
      const edge = (i) => [body[i][0] - Math.sin(body[i][2]) * WIDTHS[i] * wide * 0.8 * out, body[i][1] + Math.cos(body[i][2]) * WIDTHS[i] * wide * 0.8 * out, body[i][2]];
      fin(ctx, edge(3), out, 0.95 + flap * out, fish.long * 0.25, 0.7);
      fin(ctx, edge(9), out, 0.6, fish.long * 0.12, 0.6);
      fin(ctx, [tail[0] + Math.cos(tail[2]) * wide * 0.3, tail[1] + Math.sin(tail[2]) * wide * 0.3, tail[2] + Math.sin(fish.wave - 6.6) * 0.35], out, 0.36, fish.long * 0.33, 0.42);
    }
    ctx.fillStyle = coats[main]; outline(ctx, body, wide); ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = coats[spots];
    marks.forEach(([i, size], k) => { const [x, y, a] = body[i], slip = (k % 2 ? -0.4 : 0.35) * wide; ctx.beginPath(); ctx.ellipse(x - Math.sin(a) * slip, y + Math.cos(a) * slip, wide * 1.5 * size, wide * 0.95 * size, a + k, 0, 7); ctx.fill(); });
    ctx.restore();
    ctx.strokeStyle = veil[main === 0 ? 1 : 0];
    ctx.lineWidth = wide * 0.2;
    ctx.beginPath(); for (let i = 4; i < 10; i++) ctx.lineTo(body[i][0], body[i][1]); ctx.stroke();
    ctx.fillStyle = dark;
    for (const out of [1, -1]) circle(ctx, body[1][0] - Math.sin(body[1][2]) * wide * 0.5 * out, body[1][1] + Math.cos(body[1][2]) * wide * 0.5 * out, Math.max(1, wide * 0.12));
  }
  const pad = (tint, color, size, flower, bloom) => sheet(size * 2.3, size * 2.3, (ctx) => {
    const fill = ctx.createRadialGradient(-size * 0.2, -size * 0.2, 2, 0, 0, size);
    fill.addColorStop(0, tint(color, 0.95)); fill.addColorStop(1, tint(color, 0.5));
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.moveTo(size * 0.12, 0); ctx.arc(0, 0, size, 0.16, TAU - 0.16); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = tint(color, 0.3); ctx.lineWidth = 1.1;
    for (let i = 1; i < 12; i++) { const a = 0.16 + (i * (TAU - 0.32)) / 12; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(Math.cos(a + 0.12) * size * 0.5, Math.sin(a + 0.12) * size * 0.5, Math.cos(a) * size * 0.93, Math.sin(a) * size * 0.93); ctx.stroke(); }
    if (!flower) return;
    for (const [n, long, part] of [[9, 0.62, 0.6], [8, 0.46, 0.82], [6, 0.28, 1]]) for (let i = 0; i < n; i++) {
      ctx.save(); ctx.translate(-size * 0.22, -size * 0.12); ctx.rotate((i * TAU) / n + n); ctx.fillStyle = tint(bloom, part - (i % 2) * 0.12);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(size * long * 0.55, -size * long * 0.42, size * long, 0); ctx.quadraticCurveTo(size * long * 0.55, size * long * 0.42, 0, 0); ctx.fill(); ctx.restore();
    }
  });
  const PADS = [[0.035, 0.86, 52, 1], [0.085, 0.95, 38, 0], [0.012, 0.7, 30, 0], [0.965, 0.3, 46, 0], [0.99, 0.42, 34, 1], [0.62, 0.99, 44, 0], [0.55, 0.03, 34, 0], [0.42, 0.5, 32, 0], [0.93, 0.93, 56, 0], [0.86, 0.985, 34, 1], [0.05, 0.3, 26, 0]];
  const pond = scene({
    make(s, { tint, natural, accent, ink, light }) {
      const [gold, white, coal] = natural([[255, 108, 24], [235, 238, 240], [90, 100, 120]]);
      const colors = [white, gold, mix(gold, [255, 205, 60], 0.6), coal, accent], parts = [1, 1, 1, light ? 1 : 0.3, 1];
      s.fish ??= many(Math.max(5, count(s, 105000, 13)), (r, i) => {
        const [x, y, dir, long] = [r() * s.w, r() * s.h, r() * TAU, 74 + r() * 58];
        return { x, y, dir, long, speed: 20 + r() * 14, beat: 0.7 + r() * 0.6, phase: r() * TAU, wave: r() * TAU, pace: 1, coat: i % COATS.length, goal: [0.2 + r() * 0.6, 0.2 + r() * 0.6], spine: Array.from({ length: BONES }, (_, n) => [x - Math.cos(dir) * n * 5, y - Math.sin(dir) * n * 5]) };
      });
      for (let i = 0; i < (s.swam ? 0 : 90); i++) s.fish.forEach((fish) => swim(fish, [], { ...s, dt: 1 / 30 }));
      s.swam = true;
      const water = s.ctx.createLinearGradient(0, 0, s.w * 0.4, s.h);
      water.addColorStop(0, tint(accent, 0.16)); water.addColorStop(0.5, tint(turn(accent, 12), 0.34)); water.addColorStop(1, tint(accent, 0.2));
      const green = natural([[70, 165, 90]])[0], small = s.w < 700 ? 0.72 : 1;
      return { water, coats: colors.map((color, i) => tint(color, parts[i])), veil: colors.map((color, i) => tint(color, parts[i] * 0.8, 0.6)), shade: light ? tint(ink, 0.5, 0.6) : tint(ink, -0.6, 0.55), dark: light ? tint(ink, 1) : tint(ink, 0),
        ring: tint(mix(accent, ink, 0.4), 0.8), pads: PADS.map(([x, y, size, flower], i) => ({ x, y, i, node: pad(tint, green, size * small, flower, natural([[255, 130, 180]])[0]) })) };
    },
    step(s) { s.fish.forEach((fish) => swim(fish, s.fish, s)); },
    draw(s, made) {
      const { ctx, w, h, t } = s;
      ctx.fillStyle = made.water; ctx.fillRect(0, 0, w, h);
      ctx.lineCap = ctx.lineJoin = "round";
      for (const fish of s.fish) paintFish(ctx, fish, made);
      // Des ronds à la surface, comme si une carpe venait respirer.
      ctx.strokeStyle = made.ring; ctx.lineWidth = 1.2;
      for (let i = 0; i < 5; i++) {
        const at = t / 6 + i * 0.2, n = Math.floor(at), age = at - n;
        for (let k = 0; k < 3; k++) { const size = age * 95 - k * 13; if (size < 1) continue; ctx.globalAlpha = (1 - age) ** 1.5 * (1 - k * 0.25); ctx.beginPath(); ctx.arc(hash(n * 5 + i) * w, hash(n * 5 + i + 0.4) * h, size, 0, 7); ctx.stroke(); }
      }
      ctx.globalAlpha = 1;
      for (const { x, y, i, node } of made.pads) put(ctx, node, x * w + Math.sin(t * 0.17 + i) * 9, y * h + Math.cos(t * 0.13 + i * 2) * 7, 1, i * 2.1 + Math.sin(t * 0.08 + i) * 0.22);
    },
  });

  fx.add("bg", { averse: shower, orage: storm, aurore: lights, poissons: pond }, ["bgColor"]);
})();
