// Fonds vivants : espace et formes. Nébuleuse, orbites, soie. Aussi les couleurs cousines, prêtées à bg-shapes-2.js et bg-shapes-3.js.
(() => {
  const I42 = globalThis.I42;
  const { fx, bgMath: { random, strongest, cousin, side, clouds, smooth } } = I42;
  const { backdrop } = fx;
  const TAU = Math.PI * 2;
  const { sin, cos, min, max, PI } = Math;

  // ---------- Outils ----------
  // hues(s)(turn, lift) : la couleur choisie, tournée (vers le violet quand turn > 0) et éclaircie. of(part) : posée sur la page, le texte reste lisible à part = 1 ; dot(part) : petits points et filets.
  function hues(s) {
    if (s.hues?.pen === s.pen) return s.hues;
    const { pen } = s, force = fx.more("bgForce", 100) / 100, seen = new Map();
    const [soft, bg, accent] = ["soft", "bg", "accent"].map(pen.rgb), way = side(accent), bold = pen.keep < 4; // le texte est dans des cartes : couleurs franches
    const make = (turn, lift) => {
      const rgb = cousin(accent, turn * way, lift), text = rgb.join(" ");
      const [most, small] = [strongest(soft, bg, rgb, pen.keep, bold ? 0.8 : 0.5), strongest(soft, bg, rgb, pen.keep / 1.5, bold ? 0.95 : 0.75)].map((v) => v * force);
      const at = (top) => (part = 1) => `rgb(${text} / ${min(1, top * max(0, part)).toFixed(3)})`;
      return { rgb, most, of: at(most), dot: at(small) };
    };
    s.hues = (turn = 0, lift = 0) => { const key = turn * 100 + lift; if (!seen.has(key)) seen.set(key, make(turn, lift)); return seen.get(key); };
    s.hues.pen = pen;
    return s.hues;
  }
  // Un dessin préparé une fois, refait quand les couleurs ou la taille changent. draw(ctx) en pixels de page.
  function sheet(s, wide, tall, draw) {
    const ratio = s.ctx.getTransform().a, node = document.createElement("canvas"), ctx = node.getContext("2d");
    Object.assign(node, { width: Math.ceil(wide * ratio), height: Math.ceil(tall * ratio) });
    ctx.scale(ratio, ratio);
    draw(ctx);
    return Object.assign(node, { wide, tall });
  }
  // Garde ce que make() prépare tant que les couleurs et la taille ne changent pas.
  function kept(s, make) {
    if (s.kept?.pen !== s.pen || s.kept.w !== s.w || s.kept.h !== s.h) s.kept = { ...make(hues(s)), pen: s.pen, w: s.w, h: s.h };
    return s.kept;
  }
  Object.assign(fx, { hues, sheet, kept });

  // ---------- Nébuleuse : deux nuages qui glissent l'un sur l'autre, des étoiles à trois profondeurs ----------
  const NX = 360, NY = 225;
  let fields = null;
  // Le calcul du nuage, une seule fois par page : { épaisseur, teinte } en chaque point.
  const nebula = () => fields ??= [3, 8].map((seed) => {
    const noise = clouds(seed), thick = new Float32Array(NX * NY), tone = new Float32Array(NX * NY);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const x = i / 62, y = j / 62, at = j * NX + i;
      const a = noise(x, y, 3), b = noise(x + 5.2, y + 1.3, 3);
      const body = noise(x + a * 2.6, y + b * 2.6, 5), vein = 1 - Math.abs(2 * noise(x * 1.5 + b * 2.2 + 9, y * 1.5 + a * 2.2, 4) - 1);
      thick[at] = smooth(0.4, 0.74, body) * (0.35 + 0.65 * smooth(0.62, 0.99, vein)) + smooth(0.6, 0.8, body) * 0.25;
      tone[at] = smooth(0.3, 0.7, a * 0.6 + b * 0.4);
    }
    return { thick, tone };
  });
  function cloud(hue, { thick, tone }, turns, part) {
    const node = document.createElement("canvas"), ctx = node.getContext("2d");
    Object.assign(node, { width: NX, height: NY });
    const image = ctx.createImageData(NX, NY), [one, two] = turns.map((turn) => hue(turn));
    for (let at = 0; at < NX * NY; at++) {
      const p = tone[at];
      for (let n = 0; n < 3; n++) image.data[at * 4 + n] = one.rgb[n] + (two.rgb[n] - one.rgb[n]) * p;
      image.data[at * 4 + 3] = 255 * min(1, thick[at] * (one.most + (two.most - one.most) * p) * part);
    }
    ctx.putImageData(image, 0, 0);
    return node;
  }
  function drawNebula(s) {
    const { ctx, w, h, t, mouse } = s;
    const { back, front, spark } = kept(s, (hue) => ({
      back: cloud(hue, nebula()[0], [75, -12], 0.76), front: cloud(hue, nebula()[1], [0, 48], 0.76),
      spark: [hue(0, 0.12), hue(40, 0.2)],
    }));
    const px = ((mouse.x - w / 2) / w) * mouse.on || 0, py = ((mouse.y - h / 2) / h) * mouse.on || 0;
    ctx.imageSmoothingQuality = "high";
    const big = max(w, h * 1.6) * 1.3;
    [[back, 1, 14, 0.021], [front, -1, 34, 0.027]].forEach(([node, way, deep, pace], i) => {
      ctx.save();
      ctx.translate(w / 2 - px * deep + sin(t * pace * way + i) * w * 0.05, h / 2 - py * deep + cos(t * pace * 1.3 + i * 2) * h * 0.05);
      ctx.rotate(sin(t * 0.017 * way) * 0.09);
      ctx.globalAlpha = 0.86 + 0.14 * sin(t * 0.23 + i * 2.6);
      ctx.drawImage(node, -big / 2, -big * 0.3125, big, big * 0.625);
      ctx.restore();
    });
    for (const { x, y, deep, size, beat, warm } of s.stars) {
      const at = [x * (w + 80) - 40 - px * deep * 60, y * (h + 80) - 40 - py * deep * 60], glow = 0.62 + 0.38 * sin(t * beat + x * 40);
      ctx.fillStyle = warm ? spark[1].dot(glow) : s.pen.dot("ink", glow * (0.45 + deep * 0.55));
      if (size < 1.7) { ctx.fillRect(at[0] - size / 2, at[1] - size / 2, size, size); continue; }
      const arm = size * (2.4 + glow * 1.6); // les plus grosses : une étoile à quatre branches
      ctx.beginPath();
      ctx.moveTo(at[0], at[1] - arm);
      for (let n = 1; n <= 4; n++) { const a = (n * PI) / 2 - PI / 2; ctx.quadraticCurveTo(at[0], at[1], at[0] + cos(a) * arm, at[1] + sin(a) * arm); }
      ctx.fill();
    }
  }
  function placeSky(s) {
    const r = random(21);
    s.stars = Array.from({ length: min(260, Math.round((s.w * s.h) / 5200)) }, (_, i) => ({ x: r(), y: r(), deep: 0.15 + r() ** 2 * 0.85, size: i % 12 ? 0.9 + r() * 0.75 : 2 + r() * 1.4, beat: 0.4 + r() * 1.3, warm: i % 4 === 0 }));
  }

  // ---------- Orbites : un petit système ; le soleil est dans la marge de gauche, là où aucune carte ne le cache ----------
  // rayon, taille, tours par seconde, départ, teinte, bandes, anneau, lunes
  const WORLDS = [
    [25, 3.2, 0.055, 0.1, 40, 0, 0, 0], [40, 4.6, 0.034, 0.62, 80, 0, 0, 0], [128, 11, 0.0135, 0.29, 25, 1, 0, 1], [215, 17, 0.0098, 0.71, 0, 4, 1, 1], [330, 9, 0.0082, 0.2, 80, 0, 0, 1],
    [470, 27, 0.006, 0.93, -20, 6, 0, 2], [640, 14, 0.0048, 0.05, 60, 2, 0, 1], [830, 24, 0.0041, 0.985, 15, 5, 1, 2], [1060, 18, 0.0034, 0.03, 100, 3, 0, 1], [1330, 30, 0.0028, 0.99, 35, 6, 1, 2],
  ];
  const LEAN = -0.3, FLAT = 0.52, BELT = [270, 26];
  function planet(s, hue, [, size, , , turn, bands], light) {
    const side = size * 2 + 4, skin = hue(turn), r = random(Math.round(size * 10));
    const ball = sheet(s, side, side, (c) => {
      c.translate(side / 2, side / 2);
      c.beginPath(); c.arc(0, 0, size, 0, TAU); c.clip();
      c.fillStyle = skin.of(0.72); c.fillRect(-size, -size, side, side);
      c.rotate(LEAN);
      for (let n = 0; n < bands; n++) { c.fillStyle = hue(turn + (n % 2 ? 25 : -20), n % 2 ? 0.08 : -0.12).of(0.4); c.beginPath(); c.ellipse(0, -size + ((n + 0.6) / bands) * size * 2, size * 1.2, size * (0.05 + r() * 0.09), 0, 0, TAU); c.fill(); }
      if (!bands) for (let n = 0; n < 5; n++) { c.fillStyle = hue(turn, -0.14).of(0.4); c.beginPath(); c.arc((r() - 0.5) * size * 1.5, (r() - 0.5) * size * 1.5, size * (0.1 + r() * 0.16), 0, TAU); c.fill(); }
    });
    // L'ombre, tournée ensuite à l'opposé du soleil : elle efface la moitié du disque. En clair, c'est le côté éclairé qui s'efface.
    const shade = sheet(s, side, side, (c) => {
      const fill = c.createRadialGradient(side / 2 - size * 0.75, side / 2, size * 0.3, side / 2 - size * 0.4, side / 2, size * 1.45);
      fill.addColorStop(0, "transparent"); fill.addColorStop(0.45, "rgb(0 0 0 / .25)"); fill.addColorStop(1, "rgb(0 0 0 / .93)");
      c.fillStyle = fill; c.beginPath(); c.arc(side / 2, side / 2, size + 0.6, 0, TAU); c.fill();
    });
    return { ball, shade, way: light ? PI : 0 };
  }
  const along = (far, turn, { cx, cy }) => {
    const a = turn * TAU, x = cos(a) * far, y = sin(a) * far * FLAT;
    return [cx + x * cos(LEAN) - y * sin(LEAN), cy + x * sin(LEAN) + y * cos(LEAN), sin(a)];
  };
  function drawOrbits(s) {
    const { ctx, w, h, t, pen } = s;
    const place = { cx: w < 768 ? w * 0.5 : 48, cy: h * 0.62 };
    const { rings, worlds, sun, belt } = kept(s, (hue) => ({
      worlds: WORLDS.map((world) => planet(s, hue, world, s.light)),
      rings: sheet(s, w, h, (c) => {
        const r = random(2);
        for (let n = 0; n < (w * h) / 9000; n++) { c.fillStyle = pen.dot("ink", 0.25 + r() * 0.6); const size = 0.8 + r() * 0.9; c.fillRect(r() * w, r() * h, size, size); }
        c.lineWidth = 1; c.strokeStyle = pen("ink", 0.62);
        for (const [far] of WORLDS) { c.beginPath(); c.ellipse(place.cx, place.cy, far, far * FLAT, LEAN, 0, TAU); c.stroke(); }
      }),
      sun: sheet(s, 220, 220, (c) => {
        const glow = c.createRadialGradient(110, 110, 8, 110, 110, 108), warm = hue(18, 0.06);
        [[0, 1], [0.1, 0.62], [0.32, 0.26], [1, 0]].forEach(([at, part]) => glow.addColorStop(at, warm.of(part)));
        c.fillStyle = glow; c.fillRect(0, 0, 220, 220);
        c.globalCompositeOperation = "destination-out"; c.fillStyle = "#000"; c.beginPath(); c.arc(110, 110, 12, 0, TAU); c.fill();
        c.globalCompositeOperation = "source-over"; c.fillStyle = hue(18, 0.12).dot(1); c.fill();
      }),
      belt: hue(0, -0.06).dot(0.8),
    }));
    ctx.drawImage(rings, 0, 0, w, h);
    ctx.fillStyle = belt;
    for (const { far, turn, size } of s.rocks) { const [x, y] = along(BELT[0] + far * BELT[1], turn + t * 0.0075, place); if (x > -4 && y > -4 && x < w && y < h) ctx.fillRect(x, y, size, size); }
    const breath = 1 + sin(t * 0.9) * 0.05;
    ctx.drawImage(sun, place.cx - 110 * breath, place.cy - 110 * breath, 220 * breath, 220 * breath);
    WORLDS.forEach(([far, size, pace, start, turn, , ring, moons], n) => {
      const [x, y, near] = along(far, start + t * pace, place), k = 1 + near * 0.14, r = size * k;
      if (x < -90 || y < -90 || x > w + 90 || y > h + 90) return;
      const hue = s.hues(turn, 0.06);
      // La traînée, sur l'orbite.
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 6; i++) { const a = (start + t * pace) * TAU, step = (0.13 * min(1, 200 / far) + size / far / 6) ; ctx.strokeStyle = hue.dot(0.75 * (1 - i / 6)); ctx.beginPath(); ctx.ellipse(place.cx, place.cy, far, far * FLAT, LEAN, a - (i + 1) * step, a - i * step); ctx.stroke(); }
      const { ball, shade, way } = worlds[n], side = ball.wide * k;
      const half = (from) => { ctx.lineWidth = r * 0.26; ctx.strokeStyle = hue.of(0.85); ctx.beginPath(); ctx.ellipse(x, y, r * 1.75, r * 0.5, LEAN - 0.15, from, from + PI); ctx.stroke(); ctx.lineWidth = 1; ctx.strokeStyle = hue.dot(0.8); ctx.beginPath(); ctx.ellipse(x, y, r * 2.05, r * 0.6, LEAN - 0.15, from, from + PI); ctx.stroke(); };
      if (ring) half(PI);
      ctx.save();
      ctx.translate(x, y);
      ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = "source-over"; ctx.drawImage(ball, -side / 2, -side / 2, side, side);
      ctx.globalCompositeOperation = "destination-out"; ctx.rotate(Math.atan2(y - place.cy, x - place.cx) + way); ctx.drawImage(shade, -side / 2, -side / 2, side, side);
      ctx.restore();
      ctx.lineWidth = 1.1; ctx.strokeStyle = hue.dot(0.9);
      const to = Math.atan2(place.cy - y, place.cx - x); // le bord éclairé
      ctx.beginPath(); ctx.arc(x, y, r, to - 1.1, to + 1.1); ctx.stroke();
      if (ring) half(0);
      for (let i = 0; i < moons; i++) {
        const a = t * (0.42 - i * 0.16) + n + i * 2.4, wide = r * (ring ? 2.6 : 1.8) + i * 8, mx = x + cos(a) * wide, my = y + sin(a) * wide * 0.45;
        if (sin(a) < 0 && Math.hypot(mx - x, my - y) < r) continue; // derrière la planète
        ctx.fillStyle = pen.dot("ink", 0.95); ctx.beginPath(); ctx.arc(mx, my, 1.5 + size * 0.045, 0, TAU); ctx.fill();
      }
    });
  }
  function placeRocks(s) { const r = random(7); s.rocks = Array.from({ length: 170 }, () => ({ far: r() + r() - 1, turn: r(), size: 0.8 + r() * 1.5 })); }

  // ---------- Soie : des voiles qui tournent sur eux-mêmes en ondulant ----------
  // hauteur, pente, largeur, allure, teinte
  const VEILS = [[0.2, 0.16, 0.17, 1, 85], [0.52, -0.2, 0.2, -0.8, 0], [0.86, 0.12, 0.19, 0.9, 45]];
  const THREADS = 20, GAP = 26;
  function silk(s) {
    const { ctx, w, h, t, mouse } = s, hue = hues(s);
    const n = Math.ceil(w / GAP) + 2, rows = s.rows ??= Array.from({ length: THREADS + 1 }, () => []);
    ctx.lineWidth = 1;
    VEILS.forEach(([high, slope, wide, pace, turn], v) => {
      const cloth = hue(turn), sheen = hue(turn + 12, 0.1);
      for (let i = 0; i < n; i++) {
        const x = (i - 0.5) * GAP, u = x / 1000;
        const pull = mouse.on ? Math.exp(-((x - mouse.x) ** 2) / 30000) * mouse.on : 0;
        let mid = h * (high + slope * (x / w - 0.5)) + sin(u * 3.1 + t * 0.13 * pace + v * 2) * h * 0.09 + sin(u * 6.7 - t * 0.09 + v) * h * 0.035;
        mid += pull * max(-60, min(60, (mouse.y - mid) * 0.18));
        const roll = u * 3.6 * pace + t * 0.16 * pace + sin(u * 4.3 + t * 0.11) * 0.9 + v, size = h * wide * (0.72 + 0.28 * sin(u * 2.3 - t * 0.12 + v * 3));
        for (let j = 0; j <= THREADS; j++) { const a = roll + (j / THREADS) * 3.5; rows[j][i] = mid + cos(a) * size + sin(a * 2 + u * 5) * size * 0.12; }
      }
      for (let j = 0; j < THREADS; j++) {
        const shine = (0.5 + 0.5 * sin((j / THREADS) * 9 + t * 0.2 + v)) ** 2;
        ctx.beginPath();
        for (let i = 0; i < n; i++) ctx.lineTo((i - 0.5) * GAP, rows[j][i]);
        ctx.strokeStyle = sheen.dot(0.18 + shine * 0.48);
        ctx.stroke();
        for (let i = n - 1; i >= 0; i--) ctx.lineTo((i - 0.5) * GAP, rows[j + 1][i]);
        ctx.fillStyle = cloth.of(0.16 + shine * 0.3);
        ctx.fill();
      }
    });
  }

  fx.add("bg", {
    nebuleuse: backdrop({ fps: 24, setup: placeSky, draw: drawNebula }),
    orbites: backdrop({ fps: 24, setup: placeRocks, draw: drawOrbits }),
    soie: backdrop({ fps: 24, draw: silk }),
  }, ["bgColor"]);
})();
