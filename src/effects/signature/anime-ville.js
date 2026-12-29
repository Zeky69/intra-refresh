// Anime : la ville du soir, dessinée une fois en masques (voir anime-decor.js) : collines et tours au loin, toits et poteaux, puis le toit où se tient la silhouette.
(() => {
  const I42 = globalThis.I42, A = I42.signature.anime, { mix } = I42.signature.tools, { tone, board, blade } = A;
  // box : [x, y, largeur, hauteur] dans la scène ; u : pixels pour une hauteur d'écran.
  function open([bx, by, bw, bh], u) { const x = board(bw * u, bh * u); x.setTransform(u, 0, 0, -u, -bx * u, (by + bh) * u); x.lineCap = "round"; x.lineJoin = "round"; return x; }
  const box = (x, a, b, w, h, ink) => { x.fillStyle = ink; x.fillRect(a, b, w, h); };
  const line = (x, points, w, ink) => { x.strokeStyle = ink; x.lineWidth = w; x.beginPath(); points.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); };
  const sag = (x, [a, b], [c, d], drop, w, ink) => { x.strokeStyle = ink; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo((a + c) / 2, (b + d) / 2 - drop * 2, c, d); x.stroke(); };

  // Un immeuble : deux faces, un bord de toit éclairé, des fenêtres dont quelques-unes sont allumées.
  function block(x, R, a, b, w, h, { base = 0.12, sun = 1, lit = 0.14, small = 1 }) {
    const side = w * (0.18 + R() * 0.2), left = R() < 0.5, e = 0.0022 * small; // la face tournée vers le couchant est à sun
    box(x, a, b, w, h, tone(base)); const s0 = sun > 0 ? a + w - side : a; box(x, s0, b, side, h, tone(base + 0.12, 0.17)); if (!left) box(x, sun > 0 ? a + w - e : a, b, e, h, tone(0.3, 0.8));
    box(x, a, b + h - e, w, e, tone(0.35, 0.10, 0.75)); box(x, a, b + h - e * 3.4, w, e * 1.2, tone(base * 0.4));
    const sx = (0.011 + R() * 0.006) * small, sy = (0.013 + R() * 0.007) * small, iw = sx * (0.42 + R() * 0.2), ih = sy * 0.5, inner = w - side;
    for (let y = b + h - sy * 1.6; y > b; y -= sy) { if (R() < 0.06) continue; for (let q = (sun > 0 ? a : a + side) + sx * 0.4; q < (sun > 0 ? a : a + side) + inner - iw; q += sx) { const on = R() < lit; box(x, q, y, iw, ih, on ? tone(0.4, 0.45 + R() * 0.5) : tone(base * 0.35, 0, R() < 0.15 ? 0.25 : 0)); if (on && R() < 0.5) box(x, q + iw * 0.45, y, iw * 0.12, ih, tone(0.1)); } if (R() < 0.25) box(x, a, y - sy * 0.2, w, e * 0.7, tone(base * 0.5)); }
    // sur le toit
    const n = Math.floor(R() * 3.2), top = b + h;
    for (let i = 0; i < n; i++) { const p = a + w * (0.1 + R() * 0.7), k = R(); if (k < 0.35) { box(x, p, top, 0.013 * small, 0.009 * small, tone(base * 0.8, 0, 0)); box(x, p, top + 0.008 * small, 0.013 * small, e * 0.8, tone(0.3, 0, 0.7)); } else if (k < 0.75) { const t = (0.02 + R() * 0.04) * small; line(x, [[p, top], [p, top + t]], 0.0012 * small, tone(base * 0.5)); for (let j = 0; j < 4; j++) line(x, [[p - (0.007 - j * 0.0011) * small, top + t * (0.95 - j * 0.13)], [p + (0.007 - j * 0.0011) * small, top + t * (0.95 - j * 0.13)]], 0.0009 * small, tone(base * 0.5)); }
      else { box(x, p, top, 0.002 * small, 0.012 * small, tone(base * 0.4)); box(x, p + 0.013 * small, top, 0.002 * small, 0.012 * small, tone(base * 0.4)); box(x, p - 0.002 * small, top + 0.010 * small, 0.019 * small, 0.017 * small, tone(base)); box(x, p + 0.013 * small, top + 0.010 * small, 0.004 * small, 0.017 * small, tone(0.2, 0.7)); box(x, p - 0.002 * small, top + 0.0265 * small, 0.019 * small, e, tone(0.3, 0, 0.7)); } }
  }
  // Une maison : un toit à deux pans, ses rangs de tuiles.
  function house(x, R, a, b, w, h, small) {
    const ridge = b + h, eave = b + h * 0.45, lap = w * 0.08; box(x, a, b, w, h * 0.5, tone(0.10)); if (R() < 0.7) { const q = a + w * (0.15 + R() * 0.5); box(x, q, b + h * 0.12, w * 0.2, h * 0.2, tone(0.4, 0.5 + R() * 0.5)); box(x, q + w * 0.095, b + h * 0.12, w * 0.01, h * 0.2, tone(0.05)); }
    const roof = new Path2D(); roof.moveTo(a - lap, eave); roof.lineTo(a + w * 0.16, ridge); roof.lineTo(a + w * 0.84, ridge); roof.lineTo(a + w + lap, eave); roof.closePath(); x.fillStyle = tone(0.17); x.fill(roof); x.save(); x.clip(roof);
    for (let i = 0; i < 9; i++) line(x, [[a - lap, eave + (ridge - eave) * i / 8], [a + w + lap, eave + (ridge - eave) * i / 8]], 0.0008 * small, tone(0.05)); x.fillStyle = tone(0.28, 0.5); x.beginPath(); x.moveTo(a + w * 0.84, ridge); x.lineTo(a + w + lap, eave); x.lineTo(a + w * 0.93, eave); x.lineTo(a + w * 0.80, ridge); x.fill(); x.restore();
    line(x, [[a + w * 0.15, ridge], [a + w * 0.85, ridge]], 0.0026 * small, tone(0.3, 0, 0.7)); line(x, [[a - lap, eave], [a + w + lap, eave]], 0.0016 * small, tone(0.03));
  }
  // Un poteau électrique : bras, isolateurs, transformateur, échelons. Rend ses points d'attache.
  function pole(x, a, b, h, k, { can = true } = {}) {
    const top = b + h, ties = []; x.fillStyle = tone(0.07); x.beginPath(); x.moveTo(a - 0.0085 * k, b); x.lineTo(a - 0.0060 * k, top); x.lineTo(a + 0.0060 * k, top); x.lineTo(a + 0.0085 * k, b); x.fill();
    line(x, [[a + 0.0066 * k, b], [a + 0.0050 * k, top]], 0.0022 * k, tone(0.25, 0.8)); line(x, [[a - 0.0072 * k, b], [a - 0.0054 * k, top]], 0.0012 * k, tone(0.25, 0, 0.7));
    [[0.02, 0.085], [0.075, 0.105], [0.150, 0.060]].forEach(([d, w], i) => { const y = top - d * k; box(x, a - w * k, y, 2 * w * k, 0.0085 * k, tone(0.06)); box(x, a - w * k, y + 0.0072 * k, 2 * w * k, 0.0016 * k, tone(0.3, 0, 0.8)); if (i < 2) { line(x, [[a - w * 0.62 * k, y], [a, y - 0.040 * k]], 0.0026 * k, tone(0.05)); line(x, [[a + w * 0.62 * k, y], [a, y - 0.040 * k]], 0.0026 * k, tone(0.08, 0.3)); }
      for (const s of i < 2 ? [-0.92, -0.45, 0.45, 0.92] : [-0.8, 0.8]) { const p = a + s * w * k; for (let j = 0; j < 3; j++) box(x, p - (0.0042 - j * 0.0008) * k, y + (0.0085 + j * 0.0052) * k, (0.0084 - j * 0.0016) * k, 0.0036 * k, tone(0.32, s > 0 ? 0.35 : 0, s < 0 ? 0.6 : 0)); ties.push([p, y + 0.024 * k]); } });
    if (can) for (const s of [-1, 1]) { const p = a + s * 0.034 * k, y = top - 0.285 * k; box(x, p - 0.0185 * k, y, 0.037 * k, 0.070 * k, tone(0.09)); box(x, p + 0.0115 * k, y, 0.007 * k, 0.070 * k, tone(0.25, 0.75)); box(x, p - 0.0185 * k, y, 0.0022 * k, 0.070 * k, tone(0.2, 0, 0.7)); box(x, p - 0.021 * k, y + 0.068 * k, 0.042 * k, 0.006 * k, tone(0.2, 0, 0.6)); for (let j = 1; j < 5; j++) box(x, p - 0.0185 * k + j * 0.0062 * k, y + 0.006 * k, 0.0012 * k, 0.056 * k, tone(0.03)); line(x, [[p, y + 0.074 * k], [p + s * 0.012 * k, y + 0.105 * k], [a + s * 0.05 * k, top - 0.150 * k]], 0.0018 * k, tone(0.04)); }
    box(x, a - 0.045 * k, top - 0.292 * k, 0.090 * k, 0.0075 * k, tone(0.07)); for (let y = top - 0.36 * k; y > b; y -= 0.036 * k) line(x, [[a - 0.020 * k, y], [a + 0.020 * k, y]], 0.0022 * k, tone(0.05)); return ties;
  }
  const tree = (x, R, a, b, r) => { for (let i = 0; i < 26; i++) { const q = R() * 6.28, d = Math.sqrt(R()) * r; x.fillStyle = tone(0.03 + R() * 0.05, i > 20 ? 0.22 : 0, i > 17 && i < 21 ? 0.35 : 0); x.beginPath(); x.ellipse(a + Math.cos(q) * d, b + r * 0.7 + Math.sin(q) * d * 0.75, r * (0.20 + R() * 0.18), r * (0.14 + R() * 0.1), q, 0, 7); x.fill(); } };

  A.town = {
    // Au loin : deux crêtes, puis une ligne de tours et de grues noyée dans la brume. sun : où est le couchant.
    far(at, u, seed, sun = 0, low = 0.13) {
      const x = open(at, u), R = A.random(seed), [bx, by, bw] = at;
      for (const [h, r, f] of [[0.060, 0.95, 2.1], [0.034, 0.75, 3.7]]) { x.fillStyle = tone(r); x.beginPath(); x.moveTo(bx, by); for (let i = 0; i <= 240; i++) { const a = bx + bw * i / 240; x.lineTo(a, low + h * (0.75 + 0.55 * Math.sin(a * f + seed) + 0.22 * Math.sin(a * f * 3.3 + 1) + 0.05 * Math.sin(a * 41))); } x.lineTo(bx + bw, by); x.fill(); }
      for (let a = bx; a < bx + bw;) { const w = 0.010 + R() * 0.028, peak = 0.35 + 0.65 * Math.abs(Math.sin(a * 2.3 + seed * 0.7)), h = (0.012 + R() ** 2.2 * 0.085) * peak + 0.02; block(x, R, a, by, w, low - by + h, { base: 0.30 + R() * 0.14, sun: sun - a, lit: 0.10, small: 0.55 }); if (R() < 0.07) { const t = low + h; line(x, [[a + w / 2, t], [a + w / 2, t + 0.05]], 0.0016, tone(0.3)); box(x, a + w / 2 - 0.0016, t + 0.049, 0.0032, 0.0032, tone(0.4, 0.9)); } a += w * (0.8 + R() * 0.5); }
      return x.canvas;
    },
    // Les toits de la ville basse, en rangs qui s'approchent, leurs poteaux et leurs fils.
    mid(at, u, seed, sun = 0, low = 0.10) {
      const x = open(at, u), R = A.random(seed), [bx, by, bw] = at;
      for (let row = 0; row < 4; row++) {
        const y = low - row * 0.030, k = 0.8 + row * 0.42; for (let a = bx - 0.02; a < bx + bw;) { const w = (0.036 + R() * 0.045) * k, h = (0.022 + R() ** 2 * 0.075 * (1 - row * 0.16)) * k; if (R() < 0.46) house(x, R, a, by, w, y - by + h * 0.62, k); else block(x, R, a, by, w, y - by + h, { base: 0.15 - row * 0.022, sun: sun - a, lit: 0.17, small: k }); if (R() < 0.3) tree(x, R, a + w, y - 0.012, 0.016 * k); a += w * (0.82 + R() * 0.3); }
        let old = null; for (let a = bx - R() * 0.1; a < bx + bw + 0.3; a += (0.24 + R() * 0.10) * k) { const ties = pole(x, a, by, y - by + 0.085 * k, 0.40 * k, { can: R() < 0.6 }); if (old) ties.forEach((t, i) => { if (i % 2 === 0 || row > 1) sag(x, old[i], t, 0.010 * k, 0.00085 * k, tone(0.05)); }); old = ties; }
      }
      return x.canvas;
    },
    // Le toit de la silhouette : muret, garde-corps, réservoir, antennes ; et un grand poteau d'où partent les fils.
    near(at, u, seed, { roof: [a, b, y], tank, mast, post, dark = false, far = [[-1.6, 0.9], [2, 0.8]] }) {
      const x = open(at, u), R = A.random(seed), [, by] = at;
      if (post) {
        const [px, pb, ph, k] = post, ties = pole(x, px, pb, ph, k); // les fils passent d'abord derrière tout le reste
        for (const [i, t] of ties.entries()) { sag(x, t, [far[0][0], far[0][1] - i * 0.026], 0.05 + 0.004 * i, 0.0019 * k, tone(0.05, 0, 0.12)); sag(x, t, [far[1][0], far[1][1] - i * 0.019], 0.055 + 0.005 * i, 0.0019 * k, tone(0.05, 0.12)); }
        const c = [px, pb + ph - 0.21 * k]; for (const [q, e] of [[far[0][0], far[0][1] - 0.36], [far[1][0], far[1][1] - 0.33]]) sag(x, c, [q, e], 0.07, 0.0045 * k, tone(0.03)); // le gros câble
      }
      if (tank) { const [tx, k] = tank, base = y + 0.11 * k; // un réservoir sur pieds, cerclé
        for (const d of [-0.075, -0.028, 0.028, 0.075]) line(x, [[tx + d * k, y], [tx + d * 0.92 * k, base + 0.01]], 0.0075 * k, tone(0.05, d > 0 ? 0.13 : 0)); line(x, [[tx - 0.075 * k, y + 0.01], [tx + 0.028 * k, base]], 0.003 * k, tone(0.05)); line(x, [[tx + 0.075 * k, y + 0.01], [tx - 0.028 * k, base]], 0.003 * k, tone(0.08, 0.2));
        box(x, tx - 0.10 * k, base, 0.20 * k, 0.011 * k, tone(0.04)); const w = 0.088 * k, h = 0.165 * k; box(x, tx - w, base + 0.011 * k, 2 * w, h, tone(0.10)); box(x, tx + w * 0.40, base + 0.011 * k, w * 0.60, h, tone(0.20, 0.17)); box(x, tx + w * 0.86, base + 0.011 * k, w * 0.14, h, tone(0.3, 0.8)); box(x, tx - w, base + 0.011 * k, w * 0.09, h, tone(0.2, 0, 0.8)); box(x, tx - w * 0.7, base + 0.011 * k, w * 0.3, h, tone(0.05));
        for (let i = 0; i < 5; i++) { box(x, tx - w * 1.03, base + (0.03 + i * 0.034) * k, w * 2.06, 0.0045 * k, tone(0.04)); box(x, tx - w * 1.03, base + (0.0345 + i * 0.034) * k, w * 2.06, 0.0014 * k, tone(0.25, 0.3, 0.2)); }
        const cap = new Path2D(); cap.moveTo(tx - w * 1.1, base + 0.176 * k); cap.lineTo(tx - w * 0.2, base + 0.222 * k); cap.lineTo(tx + w * 0.2, base + 0.222 * k); cap.lineTo(tx + w * 1.1, base + 0.176 * k); A.cel(x, cap, 0.09, [1, -0.002 * k, -0.003 * k], [1, 0.003 * k, -0.004 * k]);
        for (let i = 0; i < 11; i++) line(x, [[tx - w * 0.62, y + i * 0.03 * k], [tx - w * 0.36, y + i * 0.03 * k]], 0.002 * k, tone(0.02)); for (const d of [0.62, 0.36]) line(x, [[tx - w * d, y], [tx - w * d, base + 0.2 * k]], 0.0025 * k, tone(0.02)); }
      if (mast) for (const [mx, mh, k] of mast) { line(x, [[mx, y], [mx, y + mh]], 0.0042 * k, tone(0.05)); line(x, [[mx + 0.0015 * k, y], [mx + 0.0015 * k, y + mh]], 0.0012 * k, tone(0.3, 0.8)); for (let i = 0; i < 9; i++) { const w = (0.050 - i * 0.0035) * k, h = y + mh * (0.97 - i * 0.034); line(x, [[mx - w, h - 0.004], [mx + w * 0.7, h + 0.004]], 0.0016 * k, tone(0.05, 0, i % 3 ? 0.1 : 0.4)); } line(x, [[mx - 0.052 * k, y + mh * 0.955], [mx - 0.02 * k, y + mh * 0.69]], 0.0014 * k, tone(0.05)); line(x, [[mx, y + mh * 0.6], [mx + 0.09 * k, y]], 0.0011 * k, tone(0.05)); line(x, [[mx, y + mh * 0.6], [mx - 0.08 * k, y]], 0.0011 * k, tone(0.05)); }
      // Le muret : une arête claire, des joints, des coulures.
      const wall = 0.030; box(x, a, by, b - a, y - by - wall * 0.5, tone(0.055)); box(x, a - 0.012, y - wall, b - a + 0.024, wall, tone(0.15)); box(x, a - 0.012, y - 0.0042, b - a + 0.024, 0.0042, tone(0.35, 0.12, 0.95)); box(x, a - 0.012, y - wall, b - a + 0.024, 0.006, tone(0.02)); box(x, a - 0.012, y - wall, 0.004, wall, tone(0.3, 0, 0.9));
      for (let q = a + 0.09; q < b; q += 0.17) { box(x, q, y - wall, 0.0018, wall, tone(0.03)); box(x, q + 0.0018, y - wall, 0.0010, wall, tone(0.28, 0, 0.4)); }
      for (let i = 0; i < 46; i++) { const q = a + R() * (b - a), h = 0.012 + R() * 0.07; x.fillStyle = tone(R() < 0.6 ? 0.025 : 0.085); x.fill(blade([[q, y - wall * (R() < 0.3 ? 0.1 : 1)], [q + 0.0005, y - wall - h * 0.5], [q, y - wall - h]], (k) => (0.0012 + 0.0022 * ((i * 7) % 5) / 5) * (1 - k))); }
      for (let q = a + 0.05; q < b; q += 0.115) if (R() < 0.75) { const w = 0.055, h = 0.052, t = y - 0.085; box(x, q, t - h, w, h, tone(0.02)); const on = R() < 0.4 && !dark; if (on) { box(x, q + 0.004, t - h + 0.004, w - 0.008, h - 0.008, tone(0.4, 0.72)); box(x, q + 0.004, t - h * 0.5, w - 0.008, h * 0.35, tone(0.4, 0.95)); } box(x, q + w * 0.48, t - h, 0.003, h, tone(0.02)); box(x, q - 0.004, t - h - 0.004, w + 0.008, 0.004, tone(0.3, 0, 0.6)); }
      // Un groupe d'air et des tuyaux sur le toit.
      const g = b - 0.06 > a + 0.62 ? a + 0.60 : b - 0.12; for (const [q, w, h] of [[g, 0.075, 0.062], [g + 0.085, 0.052, 0.045]]) { box(x, q, y, w, h, tone(0.10)); box(x, q + w - 0.006, y, 0.006, h, tone(0.3, 0.8)); box(x, q, y + h - 0.003, w, 0.003, tone(0.3, 0, 0.9)); x.fillStyle = tone(0.03); x.beginPath(); x.arc(q + w * 0.45, y + h * 0.48, h * 0.34, 0, 7); x.fill(); for (let i = 0; i < 5; i++) line(x, [[q + w * 0.45 - h * 0.32, y + h * (0.3 + i * 0.09)], [q + w * 0.45 + h * 0.32, y + h * (0.3 + i * 0.09)]], 0.0011, tone(0.16)); }
      return x.canvas;
    },
  };
})();
