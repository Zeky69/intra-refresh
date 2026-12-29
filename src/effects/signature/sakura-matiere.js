// Sakura : la matière. Hasard semé, courbes, fleurs, nuées de fleurs. Tout est peint une fois dans une toile, en pixels de page (1420 × 430).
(() => {
  const I42 = globalThis.I42, S = I42.signature.sakura = {};
  const mix = (a, b, k) => a + (b - a) * k, clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
  // Un hasard toujours pareil.
  S.dice = (seed) => { let a = seed >>> 0; const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; r.in = (lo, hi) => lo + (hi - lo) * r(); return r; };
  const roll = (n) => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a, b) => roll(a * 1.31 + b * 57.7); return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v); };
  // Une courbe douce par des points [x, y, largeur…] ; u de 0 à 1.
  const spline = (pts, u) => { const n = pts.length - 1, f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f)), t = f - i, P = (k) => pts[clamp(k, 0, n)], [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)); };
  // Une forme fermée (ou un trait) qui passe en douceur par des points ; un troisième nombre à 0 fait un angle vif.
  function through(x, pts, closed = true) {
    const n = pts.length, at = (i) => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
    x.beginPath(); x.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < (closed ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), k = b[2] ?? 1, l = c[2] ?? 1; x.bezierCurveTo(b[0] + (c[0] - a[0]) / 6 * k, b[1] + (c[1] - a[1]) / 6 * k, c[0] - (d[0] - b[0]) / 6 * l, c[1] - (d[1] - b[1]) / 6 * l, c[0], c[1]); }
    if (closed) x.closePath();
  }
  // Un trait plein qui s'affine : wide(u) donne la demi-largeur.
  function brush(x, pts, wide, color) {
    const L = [], R = [], n = pts.length;
    pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = wide(i / (n - 1)), nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w; L.push([p[0] + nx, p[1] + ny]); R.unshift([p[0] - nx, p[1] - ny]); });
    through(x, [...L, ...R]); x.fillStyle = color; x.fill();
  }
  // Un pétale de cerisier, pointe échancrée, de (0, 0) vers -y, long de 1.
  const petal = (x, w = 0.46) => { x.moveTo(0, 0); x.bezierCurveTo(-w * 0.55, -0.18, -w * 1.25, -0.62, -w * 0.52, -0.97); x.lineTo(0, -0.83); x.lineTo(w * 0.52, -0.97); x.bezierCurveTo(w * 1.25, -0.62, w * 0.55, -0.18, 0, 0); };
  // Une petite fleur d'un seul aplat ; cœur : un point plus chaud.
  function dot(x, cx, cy, r, a, flat, color, heart) {
    x.save(); x.translate(cx, cy); x.rotate(a); x.scale(r, r * flat); x.rotate(a * 3.1); x.beginPath();
    for (let i = 0; i < 5; i++) { petal(x, 0.50); x.rotate(Math.PI * 0.4); }
    x.fillStyle = color; x.fill(); if (heart) { x.beginPath(); x.arc(0, 0, 0.24, 0, 7); x.fillStyle = heart; x.fill(); } x.restore();
  }
  // Une grande fleur, au trait : cinq pétales qui se recouvrent, ombre, cœur, étamines. a, flat : vers où elle penche, et combien ; lit : 0 (ombre) à 1 (lune).
  const TONES = { lit: ["#fff8f6", "#ffd3dd", "#e38cab"], mid: ["#f6c6d3", "#d694b0", "#93588c"], dark: ["#a4739b", "#77527f", "#3f3468"] };
  function bloom(x, cx, cy, r, a, flat, turn, lit = 1, ink = "#54305f", n = 0) {
    const [top, side, deep] = lit > 0.66 ? TONES.lit : lit > 0.33 ? TONES.mid : TONES.dark, D = roll(n * 3.3 + 1);
    x.save(); x.translate(cx, cy); x.rotate(a); x.scale(r, r * flat); x.rotate(turn); x.lineJoin = "round";
    for (const i of [0, 2, 4, 1, 3]) {
      x.save(); x.rotate(i * Math.PI * 0.4 + 0.10 * (roll(i + D * 9) - 0.5)); const l = mix(0.92, 1.05, roll(i * 3 + D * 7)); x.scale(l, l);
      x.beginPath(); petal(x, 0.60); x.closePath(); x.fillStyle = top; x.fill(); x.save(); x.clip();
      x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(0.05, -0.4, 0.22, -0.7, 0.20, -1.1); x.lineTo(1, -1); x.lineTo(1, 0.1); x.fillStyle = side; x.fill(); // l'ombre propre, en aplat
      const g = x.createRadialGradient(0, 0, 0.05, 0, 0, 0.55); g.addColorStop(0, deep); g.addColorStop(1, `${deep}00`); x.fillStyle = g; x.fillRect(-1, -1.1, 2, 1.2);
      x.strokeStyle = deep; x.globalAlpha = 0.45; x.lineWidth = 0.022; for (const v of [-0.16, 0, 0.16]) { x.beginPath(); x.moveTo(v * 0.4, -0.2); x.quadraticCurveTo(v, -0.5, v * 1.5, -0.74); x.stroke(); } x.restore();
      x.beginPath(); petal(x, 0.60); x.closePath(); x.strokeStyle = ink; x.lineWidth = 0.062; x.stroke(); x.restore();
    }
    x.lineWidth = 0.035; for (let i = 0; i < 11; i++) { const b = i / 11 * 6.283 + D, l = mix(0.24, 0.42, roll(i + D * 5)); x.strokeStyle = "#c4557f"; x.beginPath(); x.moveTo(Math.sin(b) * 0.06, -Math.cos(b) * 0.06); x.lineTo(Math.sin(b) * l, -Math.cos(b) * l); x.stroke(); x.beginPath(); x.arc(Math.sin(b) * l, -Math.cos(b) * l, 0.045, 0, 7); x.fillStyle = lit > 0.5 ? "#ffe9c4" : "#c9a9b4"; x.fill(); }
    x.beginPath(); x.arc(0, 0, 0.09, 0, 7); x.fillStyle = "#a03565"; x.fill(); x.restore();
  }
  // Un bouton au bout de sa queue.
  function bud(x, cx, cy, r, a) { x.save(); x.translate(cx, cy); x.rotate(a); x.beginPath(); x.ellipse(0, -r * 0.8, r * 0.52, r * 0.9, 0, 0, 7); x.fillStyle = "#ec93ad"; x.fill(); x.strokeStyle = "#54305f"; x.lineWidth = r * 0.07; x.stroke(); x.beginPath(); x.ellipse(-r * 0.15, -r, r * 0.18, r * 0.5, 0.1, 0, 7); x.fillStyle = "#ffe3e8"; x.fill(); x.beginPath(); x.ellipse(0, -r * 0.1, r * 0.42, r * 0.36, 0, 0, 7); x.fillStyle = "#6d2f4c"; x.fill(); x.restore(); }

  // La couleur choisie : un rose garde sa clarté et sa force, mais prend la teinte. tint : linéaire, a = 1 s'il y en a une ; un blanc rend gris.
  function hue(hex, tint) {
    if (!tint?.[3]) return hex; const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), d = tint.slice(0, 3).map((v) => Math.max(v, 0.0004) ** (1 / 2.2)), top = Math.max(...d), lo = Math.min(...c), hi = Math.max(...c);
    return `#${d.map((v) => Math.round(255 * clamp(lo + (hi - lo) * (1 - (1 - v / top) * 1.7))).toString(16).padStart(2, "0")).join("")}`;
  }
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

  // La nuée : des boules de fleurs, du fond vers l'avant. Trois échelles : la masse, la boule, la fleur ; chacune a son ombre.
  const SCALE = ["#1a1a46", "#312a62", "#584578", "#94668f", "#d593b0", "#f3bfcf", "#ffdfe5", "#fff6f3"];
  // Une fleur de la liste : x, y, taille, angle | aplatissement, ton, cœur, naissance | souplesse, hasard, 0, 0. Tons : 0 à 7 la nuée ; 8 à 15 une image de la planche ; 20 et plus, un reflet plat.
  const SIZE = 12;
  // groupes : [x, y, rx, ry, avancée 0 à 1, assombri] ; moon : d'où vient la lumière ; born(x, y) : quand la fleur éclôt, de 0 à 1 ; keep(x, y) : la garder.
  function* cloud(out, groups, { moon, seed = 1, dim = 0, size = 1, thick = 1, born = () => 0, keep = null, stiff = () => 1 }) {
    const r = S.dice(seed), puffs = [];
    for (const [gx, gy, rx, ry, near = 0.5, dark = 0] of groups) {
      const n = Math.max(3, Math.round(rx / ry * 4.4)), far = clamp((Math.hypot(gx - moon[0], gy - moon[1]) - 220) / 420) * 0.07;
      for (let i = 0; i < n; i++) { const a = i * 2.399 + r(), d = Math.sqrt((i + 0.5) / n), px = Math.cos(a) * d, py = Math.sin(a) * d; puffs.push({ x: gx + px * rx * 0.88, y: gy + py * ry * 0.66 + px * px * ry * 0.25, r: Math.max(4, ry * mix(0.72, 0.34, d * d) * r.in(0.85, 1.2)), z: near + py * 0.45 + r() * 0.15, g: [px, py], dim: dim + dark + far }); }
      for (let i = 0; i < rx * 0.35; i++) { const a = r() * 6.283; puffs.push({ x: gx + Math.cos(a) * rx * 1.08, y: gy + Math.sin(a) * ry * 0.95 + Math.cos(a) ** 2 * ry * 0.25, r: r.in(2.5, 6), z: near + r.in(-0.4, 0.6), g: [Math.cos(a), Math.sin(a)], dim: dim + dark + far }); } // les bords s'effilochent
    }
    puffs.sort((a, b) => a.z - b.z); let done = 0;
    for (const p of puffs) {
      if (++done % 24 === 0) yield;
      const lx = moon[0] - p.x, ly = moon[1] - 190 - p.y, ll = Math.hypot(lx, ly) || 1, L = [lx / ll * 0.60 - 0.16, ly / ll * 0.25 - 0.66, 0.34], stamps = [], small = clamp(1 - (p.r - 5) / 9), loose = 1 + small * 0.55, n = Math.round(p.r * p.r * 3.14 / 7.5 / size ** 2 * thick * (1 - 0.25 * small)) + 3, close = 0.09 * clamp(1.5 - Math.hypot(p.x - moon[0], p.y - moon[1]) / 300);
      for (let i = 0; i < n; i++) {
        const a = r() * 6.283, d = Math.sqrt(r()) * (r() < 0.05 ? 1.2 : 1), nx = Math.cos(a) * d, ny = Math.sin(a) * d, nz = Math.sqrt(Math.max(0, 1 - d * d)), X = p.x + nx * p.r * 1.16 * loose, Y = p.y + ny * p.r * 0.84 * loose;
        let l = (nx * L[0] + ny * L[1] + nz * L[2]) * 0.52 + 0.27 + (p.g[0] * L[0] + p.g[1] * L[1]) * 0.42; l += (noise(X * 0.08, Y * 0.10) - 0.5) * 0.34 + (r() - 0.5) * 0.09 - p.dim + close; l = mix(l, 0.50 - p.dim + (l - 0.4) * 0.55, small);
        stamps.push([l, X, Y, a, r()]);
      }
      stamps.sort((a, b) => a[0] - b[0]);
      for (const [l, X, Y, a, q] of stamps) {
        if (keep && !keep(X, Y)) continue; const i = clamp(Math.floor(l * 7.6), 0, 7);
        out.push(X, Y, size * (i < 3 ? mix(2.8, 4.4, q) : mix(2.0, 3.7, q)), a, mix(0.55, 1, q), i, i > 3 && q > 0.55 ? 1 : 0, clamp(born(X, Y) * 0.86 + q * 0.14), stiff(X, Y), r(), 0, 0);
      }
    }
  }
  // Un bouquet de vraies fleurs, prises sur la planche. lit : 0 à 1.
  const bunch = (out, r, x, y, n, size, { lit = 1, born = 0, stiff = 1, wide = 1.15 } = {}) => {
    const all = []; for (let i = 0; i < n; i++) { const a = i * 2.4 + r() * 1.2, d = size * wide * Math.sqrt((i + 0.35) / n) * r.in(0.8, 1.2); all.push([x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9, size * r.in(0.74, 1.06), r() * 6.283, r()]); }
    all.sort((a, b) => b[2] - a[2] || a[1] - b[1]); all.sort((a, b) => a[1] - b[1]);
    all.forEach(([X, Y, s, a, q], i) => { const v = lit * mix(0.35, 1.1, (i + 1) / n), t = v > 0.66 ? 0 : v > 0.40 ? 2 : 4; out.push(X, Y, s, a, 1, 8 + t + (q > 0.5 ? 1 : 0), 0, clamp(born + 0.06 * q), stiff, q, 0, 0); });
  };
  // La planche : huit cases. Trois lumières de deux fleurs, penchées différemment, puis deux boutons.
  const CELL = 256;
  function* sheet() {
    const c = document.createElement("canvas"); c.width = CELL * 4; c.height = CELL * 2; const x = c.getContext("2d");
    for (let i = 0; i < 8; i++) { x.save(); x.beginPath(); x.rect((i % 4) * CELL, (i >> 2) * CELL, CELL, CELL); x.clip(); x.translate((i % 4 + 0.5) * CELL, ((i >> 2) + 0.5) * CELL); if (i < 6) bloom(x, 0, 0, CELL * 0.45, i * 1.3, i % 2 ? 0.74 : 0.94, i * 0.7, [1, 0.5, 0][i >> 1], undefined, i); else bud(x, 0, CELL * 0.25, CELL * 0.26, i % 2 ? 0.35 : -0.3); x.restore(); yield; }
    return c;
  }
  // Un rose garde sa clarté et sa force, et prend la teinte choisie ; un blanc le rend gris.
  S.DYE = "uniform vec4 uDye; vec3 dye(vec3 c, float k) { float lo = min(c.r, min(c.g, c.b)), hi = max(c.r, max(c.g, c.b)); return mix(c, max(lo + (hi - lo) * uDye.rgb, 0.), uDye.a * k); }";
  // Le bord de la nuit que le vent emporte (arrivée) : son décalage à la hauteur y, en hauteurs d'écran. Le même pour la nuit et pour les pétales qu'il porte.
  S.EDGE = "float edge(float y, float t) { return .30 * sin(y * 2.7 - 1.5 + t * 2.2) + .075 * sin(y * 6.1 + t * 8.) - .34 * (y - .5); }";
  Object.assign(S, { mix, clamp, roll, noise, spline, through, brush, dot, bloom, bud, cloud, bunch, sheet, hue, rgb, SCALE, SIZE });
})();
