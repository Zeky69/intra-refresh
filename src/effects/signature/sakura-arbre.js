// Sakura : l'arbre. Un tronc tordu fait de veines qui tournent autour de lui, des branches qui se divisent, et la branche du premier plan.
(() => {
  const S = globalThis.I42.signature.sakura, { mix, clamp, roll, spline, brush, through } = S;
  const BARK = ["#0f0c1f", "#1e1a34", "#342d4e", "#51476b", "#7f7499", "#c4bddb"];
  // Une pièce de bois : points [x, y, demi-largeur]. Les veines s'enroulent ; celles du côté de la lune sont claires.
  function wood(x, pts, { veins = 9, twist = 1.2, seed = 1, rim = 1, gnarl = 1 } = {}) {
    const N = 40, at = Array.from({ length: N + 1 }, (_, i) => { const u = i / N, p = spline(pts, u), q = spline(pts, Math.min(1, u + 0.01)), o = spline(pts, Math.max(0, u - 0.01)), l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1; return { x: p[0], y: p[1], w: Math.max(0.35, p[2]), nx: -(q[1] - o[1]) / l, ny: (q[0] - o[0]) / l }; });
    const knot = (u, s) => 1 + gnarl * (0.10 * Math.sin(u * 17 + seed * 3 + s) + 0.07 * Math.sin(u * 41 + seed + s * 2)) + (gnarl > 1 ? 0.30 * Math.max(0, Math.sin(u * 27 + s * 1.9 + seed)) ** 4 : 0);
    const edge = (s) => at.map((p, i) => [p.x + p.nx * p.w * s * knot(i / N, s), p.y + p.ny * p.w * s * knot(i / N, s), i % N ? 1 : 0]);
    x.save(); through(x, [...edge(1), ...edge(-1).reverse()]); x.fillStyle = BARK[1]; x.fill(); x.clip();
    // Le pan éclairé, en aplat, sous les veines.
    { const s = at.reduce((a, p) => a + p.nx * -0.85 + p.ny * -0.5, 0) > 0 ? 1 : -1, cut = at.map((p, i) => { const v = s * (0.30 + 0.22 * Math.sin(i * 0.55 + seed) + 0.12 * Math.sin(i * 1.7)); return [p.x + p.nx * p.w * v, p.y + p.ny * p.w * v]; }); through(x, [...edge(s * 1.1), ...cut.reverse()]); x.fillStyle = BARK[3]; x.fill(); }
    // La face tournée vers la lune ou le ciel : la normale contre la lumière.
    const lit = (p, v) => (p.nx * v * -0.80 + p.ny * v * -0.55) * 1.05 + 0.26;
    for (let j = 0; j < veins; j++) {
      const line = [], tone = []; const ph = j / veins * 6.283 + roll(seed + j), k = roll(seed * 7 + j);
      for (let i = 0; i <= N; i++) { const u = i / N, a = ph + twist * u * 6.283 + 0.35 * Math.sin(u * 9 + j * 2 + seed), p = at[i]; if (Math.cos(a) < 0) { flush(line, tone, k); continue; } const v = Math.sin(a); line.push([p.x + p.nx * p.w * v, p.y + p.ny * p.w * v, p.w * Math.cos(a)]); tone.push(lit(p, v)); }
      flush(line, tone, k);
    }
    function flush(line, tone, k) {
      if (line.length > 3) for (let from = 0; from < line.length - 2; from += 7) { // par tronçons : le ton change en aplats
        const part = line.slice(from, from + 10), t = tone.slice(from, from + 10).reduce((a, b) => a + b, 0) / part.length + (k - 0.5) * 0.34, c = clamp(Math.round(1.6 + t * 3.6), 0, 5), w = part[0][2] / veins;
        if (part.length < 3) continue; brush(x, part, (u) => w * (0.9 + 1.1 * k) * Math.sin(Math.PI * clamp(u * 0.9 + 0.05)) + 0.15, BARK[c]);
        brush(x, part.map(([a, b, d], i) => { const p = at[0]; return [a + w * 1.2, b + w * 0.4]; }), (u) => 0.35 + w * 0.32 * Math.sin(Math.PI * u), BARK[0]);
      }
      line.length = tone.length = 0;
    }
    x.restore();
    // Le contre-jour : un filet clair sur le bord qui regarde la lune, plein puis délié.
    if (rim) for (const s of [1, -1]) { const e = edge(s * 0.97); let run = [], go = () => { if (run.length > 2) brush(x, run, (u) => (0.12 + 0.88 * Math.sin(Math.PI * u) ** 1.5) * rim, "#dde2ff"); run = []; }; at.forEach((p, i) => { if ((p.nx * -0.85 + p.ny * -0.5) * s > 0.30 && roll(Math.floor(i / 5) + seed * 5 + s) > 0.22) run.push(e[i]); else go(); }); go(); }
    // L'écorce du cerisier : de courtes entailles en travers.
    if (pts[0][2] > 18) { const r = S.dice(seed * 7); for (let i = 0; i < 70; i++) { const p = at[Math.floor(r() * N * 0.96)], v = r.in(-0.85, 0.75), l = p.w * r.in(0.05, 0.13), c = lit(p, v), X = p.x + p.nx * p.w * v, Y = p.y + p.ny * p.w * v; brush(x, [[X - p.nx * l, Y - p.ny * l], [X + 0.6, Y + 1.1], [X + p.nx * l, Y + p.ny * l]], (u) => 0.75 * Math.sin(Math.PI * u), BARK[clamp(Math.round(1.6 + c * 2.6), 0, 4)]); } }
  }
  // Un vieux nœud, creusé.
  function hollow(x, cx, cy, r, a) { for (const [k, dx, c] of [[1.45, 1.2, "#51476b"], [1.1, 0, "#151128"], [0.7, -0.8, "#080613"]]) { x.save(); x.translate(cx + dx, cy); x.rotate(a); through(x, [[-0.2, -1.5, 0.2], [0.42, -0.5], [0.5, 0.35], [0.1, 1.35, 0.2], [-0.45, 0.5], [-0.5, -0.4]].map(([p, q, z]) => [p * r * k, q * r * k, z])); x.fillStyle = c; x.fill(); x.restore(); } }
  // Les rameaux : chaque branche en porte de plus petites, en alternance, jusqu'à la brindille.
  function twigs(x, pts, { seed, depth = 2, count = 7, long = 60, from = 0.25, up = 0.25, side = 0 }, ends = []) {
    for (let i = 0; i < count; i++) {
      const u = mix(from, 0.98, (i + 0.5 * roll(seed + i)) / count), p = spline(pts, u), q = spline(pts, Math.min(1, u + 0.02)), o = spline(pts, u - 0.02), dir = Math.atan2(q[1] - o[1], q[0] - o[0]), s = side || (i % 2 ? 1 : -1), a0 = dir + s * mix(0.45, 0.95, roll(seed * 3 + i)), l = long * mix(0.55, 1.1, roll(seed * 5 + i)) * (1 - 0.35 * u), w = Math.min(p[2] * 0.55, depth * 1.7);
      let [X, Y] = p, a = a0; const line = [[X, Y, w]];
      for (let k = 1; k <= 5; k++) { a += (roll(seed * 11 + i * 7 + k) - 0.5) * 0.55 - Math.cos(a) * 0 - up * 0.25 * Math.cos(a); X += Math.cos(a) * l / 5; Y += Math.sin(a) * l / 5; line.push([X, Y, w * (1 - k / 5.6)]); }
      wood(x, line, { veins: depth > 1 ? 4 : 2, twist: 0.5, seed: seed + i * 13, rim: depth > 1 && (side || p[0] < 1100) ? 0.45 : 0 });
      ends.push([X, Y, depth]); if (depth > 1) twigs(x, line, { seed: seed * 2 + i * 17, depth: depth - 1, count: 4, long: long * 0.55, from: 0.35, up }, ends);
    }
    return ends;
  }
  S.TREE = {
    trunk: [[1126, 386, 56], [1112, 352, 42], [1086, 304, 32], [1078, 252, 28], [1100, 208, 27], [1112, 170, 26], [1096, 132, 22], [1056, 104, 15]],
    limbs: [
      { pts: [[1106, 158, 21], [1078, 116, 17], [1020, 92, 13], [952, 92, 10.5], [884, 82, 8], [812, 92, 5.5], [752, 124, 3], [720, 152, 0.4]], seed: 3, count: 11, long: 62 },
      { pts: [[1108, 176, 20], [1136, 128, 15], [1134, 74, 12], [1160, 22, 9], [1168, -30, 6]], seed: 9, count: 7, long: 70 },
      { pts: [[1104, 206, 20], [1150, 164, 14], [1216, 146, 11], [1290, 152, 8], [1346, 130, 4.5], [1392, 116, 1]], seed: 5, count: 10, long: 66 },
    ],
    roots: [[[1088, 344, 16], [1078, 372, 15], [1058, 388, 9], [1022, 398, 2]], [[1112, 350, 22], [1112, 378, 17], [1126, 396, 10], [1118, 410, 2]], [[1150, 352, 18], [1164, 376, 14], [1168, 394, 8], [1192, 406, 2]], [[1112, 340, 22], [1074, 366, 15], [1030, 376, 8], [988, 388, 2]], [[1140, 350, 24], [1190, 374, 14], [1240, 380, 8], [1290, 392, 2]], ],
  };
  // Tout le bois de la bannière ; rend les bouts de rameaux, où des fleurs s'accrochent.
  S.tree = function* (x) {
    const T = S.TREE, ends = []; for (const l of T.limbs) { twigs(x, l.pts, { ...l }, ends); yield; }
    const foot = (r, i) => wood(x, r, { veins: 7, twist: 0.25, seed: 20 + i, rim: 0.7 }); T.roots.slice(3).forEach(foot);
    yield; for (const l of T.limbs) { wood(x, l.pts, { veins: 9, twist: 0.8, seed: l.seed, rim: 1 }); yield; }
    wood(x, T.trunk, { veins: 19, twist: 0.55, seed: 2, rim: 1.25 });
    T.roots.slice(0, 3).forEach((r, i) => foot(r, i + 5)); // celles de devant recouvrent le pied
    const d = S.dice(61); for (let i = 0; i < 150; i++) { const X = 1050 + d() * 170, Y = 386 + d() * 22, h = d.in(3, 8); brush(x, [[X, Y], [X - h * 0.2, Y - h * 0.6], [X - h * 0.6, Y - h]], (k) => 0.8 * (1 - k) + 0.1, d() < 0.2 ? "#8a90cc" : "#14163c"); if (d() < 0.8) { x.beginPath(); x.ellipse(X + 3, Y + 1, d.in(1.2, 2.6), d.in(0.6, 1.1), d.in(-0.4, 0.4), 0, 7); x.fillStyle = d() < 0.5 ? "#f8c9d6" : "#bd86a8"; x.fill(); } }
    hollow(x, 1092, 268, 9, 0.35); hollow(x, 1128, 340, 7, -0.5);
    return ends;
  };
  Object.assign(S, { wood, twigs, hollow });
})();
