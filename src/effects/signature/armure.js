// Signature « Exo-armour » : une encolure d'armure autour de la photo. Un iris de lames, huit pièces de blindage, leurs vérins, leurs câbles et quatre verrous.
(() => {
  const I42 = globalThis.I42;
  const { seg, ease, work } = I42.signature.tools;
  const { Q, on, pose, hinge, REST, cell, polar, arc, bench, stage, M, glow, RAD } = I42.signature.armure;
  const roll = (n) => { const x = Math.sin(n * 91.7 + 2.3) * 43758.5453; return x - Math.floor(x); };
  const BLADES = 16;

  // ---------- Les pièces du cadre ----------
  // Côté droit seulement : la gauche est son reflet. [rayon, angle], dans le sens des aiguilles depuis le bas du joint ; les joints sont coudés : chaque pièce s'accroche à la suivante.
  const SEGMENTS = [
    { way: 90, twin: false, a: [68, 112], out: [[1.49, 68], [1.55, 73], [1.66, 74], [1.71, 82], [1.92, 87], [1.92, 93], [1.71, 98], [1.66, 106], [1.55, 107], [1.49, 112]], top: [[1.50, 84], [1.68, 85.5], [1.86, 88.4], [1.86, 91.6], [1.68, 94.5], [1.50, 96]], lean: 0.24, skin: "carbone" },
    { way: 53, twin: true, a: [30, 66], out: [[1.48, 30], [1.54, 35], [1.65, 35.5], [1.73, 44], [1.97, 53], [1.955, 57], [1.76, 63], [1.70, 71], [1.555, 71], [1.49, 66]], top: [[1.50, 47], [1.66, 47.5], [1.90, 54], [1.68, 58.5], [1.50, 58]], lean: 0.24, skin: "titane", relief: [0, 1.60, 52.7, 0.20] },
    { way: 2, twin: true, a: [-27, 28], out: [[1.48, -27], [1.54, -31], [1.62, -31], [1.79, -20], [1.88, -7], [1.88, 9], [1.80, 24], [1.64, 33], [1.54, 33], [1.48, 28]], top: [[1.52, -9], [1.76, -8], [1.835, -3], [1.835, 5], [1.76, 11], [1.52, 13]], lean: 0.15, skin: "carbone", marks: [[0, 1.68, 19, 0.30], [8, 1.655, -17, 0.24]] },
    { way: -49, twin: true, a: [-65, -29], out: [[1.48, -65], [1.54, -69], [1.61, -69], [1.71, -60], [1.92, -52.5], [1.935, -48.5], [1.79, -40], [1.62, -33], [1.54, -33], [1.48, -29]], top: [[1.50, -55], [1.66, -55], [1.86, -50.5], [1.66, -43.5], [1.50, -43]], lean: 0.24, skin: "titane", relief: [6, 1.60, -49, 0.20] },
    { way: -90, twin: false, a: [-113, -67], out: [[1.48, -113], [1.54, -109], [1.64, -109], [1.70, -101], [1.84, -94], [1.84, -86], [1.70, -79], [1.64, -71], [1.54, -71], [1.48, -67]], top: [[1.50, -98], [1.68, -96], [1.79, -91.8], [1.79, -88.2], [1.68, -84], [1.50, -82]], lean: 0.22, skin: "carbone" },
  ];
  // Garde le côté gauche d'une droite passant par le centre de la photo.
  const half = (s, a, side) => { const n = [-Math.sin(a) * side, Math.cos(a) * side], at = ([x, y]) => x * n[0] + y * n[1], out = []; s.forEach((p, i) => { const q = s[(i + 1) % s.length], [u, v] = [at(p), at(q)]; if (u >= 0) out.push(p); if ((u > 0 && v < 0) || (u < 0 && v > 0)) { const k = u / (u - v); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } }); return out; };
  const parts = SEGMENTS.flatMap((one) => (one.twin ? [{ ...one, side: 1 }, { ...one, side: -1 }] : [{ ...one, side: 1 }]));
  const [BASE, IRIS, SEG, TOP, LOCK] = [0, 1, 1 + BLADES, 1 + BLADES + parts.length, 1 + BLADES + parts.length * 2], COUNT = LOCK + 4;
  const LOCKS = [30.8, 149.2, -29.6, -150.4];

  // Tout le collier est dessiné large, puis resserré vers la photo : il laisse la place au nom.
  const near = (r) => (r <= 1 ? r : 1 + (r - 1) * 0.74), place = (r, a) => polar(near(r), a), bend = (r, from, to, n) => arc(near(r), from, to, n);
  // from : première articulation libre.
  function collar(b, from = 0) {
    const ring = (a, c, z0, z1, o, bevel = 0.008, sides = 160) => { const [r0, r1] = [near(a), near(c)]; return b.turned([[r0, z0], [r0, z1 - bevel], [r0 + bevel, z1], [r1 - bevel, z1], [r1, z1 - bevel], [r1, z0]].toReversed(), sides, { node: from + BASE, uv: ([x, y]) => [Math.atan2(y, x) * 1.3, Math.hypot(x, y)], ...o }, REST, { hollow: true }); };
    // Le socle : une bague fine contre la photo, une gorge lumineuse, un châssis denté.
    ring(0.984, 1.024, -0.02, 0.040, { mat: M.titane, seed: 0.7 }, 0.012);
    ring(1.024, 1.40, -0.03, -0.012, { mat: M.acier, seed: 0.2 });
    ring(1.375, 1.405, -0.02, 0.012, { mat: M.lumiere }, 0.004);
    ring(1.40, 1.55, -0.03, 0.050, { mat: M.acier, seed: 0.5 }, 0.012);
    for (let i = 0; i < 72; i++) { const a = i * 5, s = b.shape([place(1.545, a - 1.5), place(1.592, a - 1.1), place(1.592, a + 1.1), place(1.545, a + 1.5)]); b.plate(s, [[0, -0.02], [0, 0.034], [0.006, 0.042, 1]], { mat: M.acier, node: from + BASE, seed: roll(i), under: false }); }
    // L'iris : chaque lame, en faucille, passe sous la suivante.
    for (let i = 0; i < BLADES; i++) {
      const a = (i * 360) / BLADES, node = from + IRIS + i, sweep = (from_, wide) => Array.from({ length: 9 }, (_, k) => { const t = k / 8; return place(1.018 + 0.337 * t, from_ + wide * t ** 0.62); });
      const s = [...bend(1.018, a - 2, a + 26, 8), ...sweep(a + 27, 33).slice(1), ...sweep(a - 3, 26).toReversed().slice(0, -1)], uv = ([x, y]) => [Math.atan2(y, x) * 1.2, Math.hypot(x, y)], o = { node, seed: roll(i + 40), uv };
      b.plate(s, [[0, 0.044], [0, 0.057], [0.007, 0.066, 1, M.titane]], { ...o, mat: M.titane, cap: false });
      // Le dessus est bleui vers le bord d'attaque, comme un titane qui a chauffé.
      b.sheet(Array.from({ length: 10 }, (_, k) => { const t = k / 9, r = 1.027 + 0.318 * t, low = a - 2.6 + 26 * t ** 0.62, high = a + 25.8 + 33.4 * t ** 0.62 - 0.6 * t; return Array.from({ length: 11 }, (_, m) => { const c = 1 - m / 10; return [...place(r, low + (high - low) * c), 0.066, 0.96 * Math.max(0, (0.60 - c) / 0.60) ** 1.4]; }); }), { ...o, mat: M.anodise });
      const [x, y] = place(1.315, a + 34); b.bolt(x, y, 0.069, 0.012, { node });
    }
    // Le blindage : une embase d'acier, un bandeau vissé, une coque à deux pans et sa pièce de faîte.
    parts.forEach((one, i) => {
      const flip = ([r, a]) => { const [x, y] = place(r, a); return [x * one.side, y]; }, node = from + SEG + i, seed = roll(i + 9), ridge = (one.side > 0 ? one.way : 180 - one.way) * RAD, turn = ridge - Math.PI / 2;
      const uv = ([x, y]) => [x * Math.cos(turn) + y * Math.sin(turn), y * Math.cos(turn) - x * Math.sin(turn)], [a0, a1] = one.a, bow = (r, d = 0) => bend(r, a0 + d, a1 - d).map(([x, y]) => [x * one.side, y]);
      const outline = (r) => b.round([...bow(r).toReversed(), ...one.out.map(flip)]);
      b.plate(outline(1.345), [[0, 0.050], [0, 0.082], [0.008, 0.090, 1]], { mat: M.acier, node, seed, uv });
      b.plate([...bow(1.352, 0.6), ...bow(1.462, 0.6).toReversed()], [[0, 0.090], [0, 0.118], [0.012, 0.130, 1], [0.020, 0.130], [0.023, 0.125], [0.028, 0.125], [0.031, 0.130]], { mat: M.titane, node, seed: roll(i + 60), uv: ([x, y]) => [Math.atan2(y, x) * 1.4, Math.hypot(x, y)] });
      const shell = outline(1.474), [cx, cy] = place(1.62, ridge / RAD);
      const mark = (side) => { const m = one.marks?.[side * one.side > 0 ? 0 : 1]; if (!m) return null; const [x, y] = flip([m[1], m[2]]); return { n: m[0] + (one.side < 0 ? 1 : 0), x, y, w: m[3] * 0.82, h: m[3] * 0.41, a: one.side > 0 ? -Math.PI / 2 + m[2] * RAD : Math.PI / 2 - m[2] * RAD }; };
      for (const side of [1, -1]) {
        const away = [-Math.sin(ridge) * side, Math.cos(ridge) * side], lean = [-away[0] * one.lean - Math.cos(ridge) * 0.10, -away[1] * one.lean - Math.sin(ridge) * 0.10, cx, cy];
        b.plate(b.inset(half(shell, ridge, side), 0.004), [[0, 0.086], [0, 0.172], [0.020, 0.196, 1, M.titane], [0.034, 0.196], [0.038, 0.186, 0, M.joint], [0.045, 0.186, 0, M.joint], [0.049, 0.196]], { mat: M.titane, node, seed: seed + side * 0.13, uv, lean, mark: mark(side) });
      }
      const t = one.top.map(flip), over = from + TOP + i, lean = [-Math.cos(ridge) * 0.10, -Math.sin(ridge) * 0.10, cx, cy], cover = { node: over, seed: roll(i + 21), uv, lean, whole: true };
      const [x, y] = one.relief ? flip([one.relief[1], one.relief[2]]) : [0, 0], relief = one.relief && { n: one.relief[0], x, y, w: one.relief[3] * 0.82, a: turn };
      b.plate(t, [[0, 0.170], [0, 0.200], [0.010, 0.210, 1, M.anodise], [0.012, 0.210]], { ...cover, mat: M.acier, heat: 0.55 });
      b.plate(b.inset(b.round(t), 0.012), one.skin === "carbone" ? [[0, 0.210], [0, 0.222], [0.010, 0.232, 1], [0.022, 0.232], [0.026, 0.220], [0.030, 0.220, 0, M.joint]] : [[0, 0.210], [0, 0.222], [0.012, 0.234, 1], [0.018, 0.234]], { ...cover, mat: M.titane, top: M[one.skin], relief });
      const spread = (a1 - a0) / 2 - 3.2, mid = (a0 + a1) / 2; for (const d of [-spread, -spread / 3, spread / 3, spread]) { const [u, v] = flip([1.408, mid + d]); b.bolt(u, v, 0.130, 0.0135, { node, turn: roll(i + d) }); }
    });
    // Les vérins, d'une pièce à l'autre, par-dessus les joints.
    const id = (way, side) => from + SEG + parts.findIndex((p) => p.way === way && p.side === side);
    for (const side of [1, -1]) {
      const link = (w1, a1, r1, w2, a2, r2, z, r) => { const [x1, y1] = place(r1, a1), [x2, y2] = place(r2, a2); b.piston(id(w1, side), id(w2, w2 === 90 || w2 === -90 ? 1 : side), [x1 * side, y1, z], [x2 * side, y2, z], r); for (const [n, x, y] of [[id(w1, side), x1, y1], [id(w2, w2 === 90 || w2 === -90 ? 1 : side), x2, y2]]) b.bolt(x * side, y, 0.130, 0.026, { node: n, mat: M.acier }); };
      link(53, 60, 1.408, 90, 76, 1.408, 0.172, 0.022);
      link(-49, -59, 1.408, -90, -74, 1.408, 0.172, 0.022);
    }
    // Les verrous : une roue crantée par joint, à fleur du blindage.
    LOCKS.forEach((a, i) => {
      const node = from + LOCK + i, at = { q: REST.q, p: [0, 0, 0.02], k: 0.82 }, o = { node, seed: roll(i) };
      b.turned([[0.074, 0.10], [0.074, 0.178], [0.066, 0.188], [0.054, 0.188], [0.050, 0.176], [0.044, 0.176]], 40, { ...o, mat: M.titane }, at, { hollow: true });
      b.turned([[0.050, 0.150], [0.044, 0.176], [0.044, 0.180], [0.030, 0.196], [0.020, 0.196, "hex"], [0.018, 0.170, "hex"]], 36, { ...o, mat: M.anodise, heat: 0.75 }, at);
      for (let k = 0; k < 3; k++) { const s = [[0.043, -0.009], [0.059, -0.009], [0.059, 0.009], [0.043, 0.009]].map(([u, v]) => { const q = (k * 120 + 90) * RAD; return [u * Math.cos(q) - v * Math.sin(q), u * Math.sin(q) + v * Math.cos(q)]; }); b.plate(s, [[0, 0.17], [0, 0.192], [0.003, 0.195]], { ...o, mat: k ? M.acier : M.lumiere, under: false }); }
    });
    // Les gaines : elles sortent d'une épaule et rentrent dans la mâchoire, sous le blindage.
    for (const side of [1, -1]) for (const [k, lift] of [[0, 0], [1, 0.03]]) {
      const pts = Array.from({ length: 22 }, (_, i) => { const t = i / 21, a = -16 - t * 27, r = 1.60 + 0.02 * k + Math.sin(t * Math.PI) * (0.095 + 0.05 * k); const [x, y] = place(r, a); return [x * side, y, 0.045 + lift + Math.sin(t * Math.PI) * 0.03]; });
      b.tube(pts, 0.021 - 0.003 * k, { node: from + BASE });
    }
  }

  // ---------- Le mouvement ----------
  // Un aller-retour franc : départ freiné, butée, petit recul, puis retour.
  const reach = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-7 * x) * Math.cos(9 * x) * (1 - x));
  const swing = (t, start, stop, long = 0.55) => reach((t - start) / long) - reach((t - stop) / long);
  const ROUND = 11; // un réglage toutes les onze secondes, puis un long repos ; il se pose au calme, le premier vient quatre secondes après
  // loose : écartement en plus (l'arrivée) ; tuck : l'iris, de 0 (réglé) à 1 (grand ouvert).
  function moveCollar(put, t, { from = 0, force = 1, spread = () => 0, lift = () => 0, twist = () => 0, light = 0.35, dim = 1 } = {}) {
    const now = (t + 7) % ROUND, big = 0.86 + 0.14 * force, whole = { q: REST.q, p: [0, 0, 0], k: 1 };
    const breath = light * (0.85 + 0.15 * Math.sin(t * 0.9));
    put(from + BASE, whole, breath, 0, dim);
    for (let i = 0; i < BLADES; i++) {
      const a = (i * 360) / BLADES, [x, y] = place(1.315, a + 34), way = [Math.cos((a + 28) * RAD), Math.sin((a + 28) * RAD)];
      const open = swing(now, 1.0 + i * 0.035, 2.0 + i * 0.035, 0.5) * 0.045 + swing(now, 5.6 + i * 0.075, 7.2 + i * 0.075, 0.6) * 0.022 + 0.008 * Math.sin(t * 0.7 + i * 2.1), lean = hinge([way[0] * 1.15, way[1] * 1.15, 0.062], [way[0], way[1], 0], -0.095);
      put(from + IRIS + i, on(whole, on(hinge([x, y, 0], [0, 0, 1], -open), lean)), breath * 1.2, (roll(i + 70) - 0.5) * 0.35, dim);
    }
    parts.forEach((one, i) => {
      const w = (one.side > 0 ? one.way : 180 - one.way) * RAD, order = i * 0.06, out = (swing(now, 0.55 + order, 2.35 + order) * 0.030 + spread(i)) , push = out + (big - 1) * 1.4;
      const hold = { q: Q.axis(0, 0, 1, twist(i)), p: [Math.cos(w) * push, Math.sin(w) * push, lift(i)], k: 1 };
      put(from + SEG + i, on(whole, hold), breath, (roll(i + 5) - 0.5) * 0.2, dim);
      put(from + TOP + i, on(whole, on(hold, pose(Math.cos(w) * out * 0.7, Math.sin(w) * out * 0.7, swing(now, 0.35 + order, 2.6 + order, 0.4) * 0.018 + lift(i) * 0.4))), breath, (roll(i + 25) - 0.5) * 0.2, dim);
    });
    LOCKS.forEach((a, i) => { const [x, y] = place(1.515 + spread(i) * 0.9, a), turn = (swing(now, 0.05 + i * 0.09, 2.95 + i * 0.09, 0.45)) * Math.PI / 2; put(from + LOCK + i, on(whole, pose(x, y, lift(i), -turn + a * RAD - Math.PI / 2)), breath * 1.2 + 0.25, 0, dim); });
  }
  // Un balancement très lent : ce sont les reflets qui voyagent sur le titane.
  // Une fraction d'une petite rotation.
  const turn = (q, k) => { const v = q.slice(0, 3).map((x) => x * k); return [...v, Math.sqrt(1 - v[0] ** 2 - v[1] ** 2 - v[2] ** 2)]; };
  const tilt = (s) => Q.mul(Q.axis(0, 1, 0, s.look.x * 0.10 + 0.050 * Math.sin(s.t * 0.62)), Q.axis(1, 0, 0, -s.look.y * 0.10 + 0.040 * Math.sin(s.t * 0.47 + 1)));

  // ---------- Le blindage de l'arrivée ----------
  // Huit grands volets en moulinet autour de la photo, comme un iris géant. Chacun est une chaîne de rangs articulés qui se déplient l'un après l'autre,
  // le long d'une poutre télescopique. Repère d'un volet : y le long de son rail, x vers l'intérieur (négatif).
  const WINGS = 8, CORE = 0.30, STEP = (2 * Math.PI) / WINGS;
  const wide = (y) => Math.max(0.004, y * Math.tan(STEP / 2 + STEP / 2) - CORE * (1 / Math.cos(STEP) - 1));
  // Les rangs : de plus en plus grands, jusqu'au coin le plus loin de l'écran.
  const rowsFor = (far) => { const out = [0.13, 0.98]; for (let long = 0.97; out.at(-1) < far * 1.12 || out.length < 6; long *= 1.21) out.push(out.at(-1) + long); return out; };
  const floorOf = (k) => -0.62 + 0.085 * k;
  function* shutters(b, plan, from) {
    const list = { rows: [], sizes: null, tops: [], beams: [], heart: 0, count: from }, { w, h, spot } = plan, ROWS = rowsFor(Math.hypot(Math.max(spot.x, w - spot.x), Math.max(spot.y, h - spot.y)) / spot.r), box = [-spot.x / spot.r, (w - spot.x) / spot.r, (spot.y - h) / spot.r, spot.y / spot.r];
    const next = () => list.count++;
    const seen = (wing, x, y, r) => { const a = wing * STEP, X = x * Math.cos(a) - y * Math.sin(a), Y = x * Math.sin(a) + y * Math.cos(a); return X > box[0] - r && X < box[1] + r && Y > box[2] - r && Y < box[3] + r; };
    list.heart = next(); list.sizes = ROWS;
    // Le treillis qui porte les volets : des octogones de tubes qui s'écartent le long des poutres.
    list.webs = [2.7, 4.6, 7.2, 10.6, 15].filter((r) => r < ROWS.at(-1)).map((r, m) => {
      const node = next(), thin = 0.045 + 0.012 * m;
      for (let g = 0; g < WINGS; g++) {
        const at = (a, far, z) => [Math.cos(a) * CORE - Math.sin(a) * far, Math.sin(a) * CORE + Math.cos(a) * far, z], [A, B] = [at(g * STEP, r, -0.80), at((g + 1) * STEP, r, -0.80)], d = [B[0] - A[0], B[1] - A[1]], l = Math.hypot(...d), q = Q.mul(Q.axis(0, 0, 1, Math.atan2(d[1], d[0])), Q.axis(0, 1, 0, Math.PI / 2)), rod = (dz, k) => ({ q, p: [A[0], A[1], A[2] + dz], k });
        b.turned([[thin, 0.1], [thin, l * 0.47], [thin * 1.5, l * 0.475], [thin * 1.5, l * 0.525], [thin, l * 0.53], [thin, l - 0.1]], 10, { mat: M.titane, node, seed: roll(g) }, rod(0, 1));
        b.turned([[thin * 0.45, 0.1], [thin * 0.45, l - 0.1]], 8, { mat: M.anodise, heat: 0.8, node }, rod(-0.16, 1));
        b.turned([[thin * 3.2, -0.88], [thin * 3.2, -0.74], [thin * 2.7, -0.71], [thin * 1.9, -0.71], [thin * 1.7, -0.75], [thin * 0.9, -0.75]], 24, { mat: M.titane, node, seed: roll(g + 5) }, { q: REST.q, p: [A[0], A[1], 0], k: 1 }, { hollow: true });
        b.turned([[thin * 0.8, -0.76], [thin * 0.7, -0.745]], 20, { mat: M.lumiere, node }, { q: REST.q, p: [A[0], A[1], 0], k: 1 });
      }
      return node;
    });
    for (let g = 0; g < WINGS; g++) {
      yield;
      const beams = [next(), next(), next()]; list.beams.push(beams);
      beams.forEach((node, m) => { const r = 0.085 - 0.02 * m, at = { q: Q.axis(1, 0, 0, -Math.PI / 2), p: [CORE - 0.12, 0, -0.80], k: 1 }; b.turned([[r, 0.6 + m * 4], [r, 4.4 + m * 4], [r * 1.25, 4.45 + m * 4], [r * 1.25, 4.62 + m * 4], [r * 0.8, 4.66 + m * 4]], 12, { mat: m ? M.chrome : M.acier, node, seed: roll(m) }, at); });
      for (let k = 0; k + 1 < ROWS.length; k++) {
        const [y0, y1] = [ROWS[k], ROWS[k + 1]], tall = y1 - y0, node = next(), z = floorOf(k), S = Math.sqrt(tall), bevel = 0.010 + 0.012 * S, thick = 0.05 + 0.035 * S, top = z + thick, n = Math.max(1, Math.round(wide((y0 + y1) / 2) / (tall * 1.05)));
        let shown = false;
        const X = (u, y) => CORE - 0.03 - 0.055 * S - u * (wide(y) - 0.055 * S);
        for (let c = 0; c < n; c++) {
          const s0 = g * 100 + k * 10 + c, R = (i) => roll(s0 * 1.37 + i * 7.1), [u0, u1] = [c / n, (c + 1) / n], gap = 0.010 + 0.006 * S, cx = X((u0 + u1) / 2, (y0 + y1) / 2), cy = (y0 + y1) / 2;
          if (!seen(g, cx, cy, tall * 1.35)) continue;
          shown = true;
          const cut = () => (R(cut.n = (cut.n ?? 20) + 1) > 0.55 ? tall * (0.10 + 0.16 * R(cut.n + 9)) : 0), quad = b.shape(k ? [[X(u0, y0), y0, cut()], [X(u0, y1), y1, cut()], [X(u1, y1), y1, cut()], [X(u1, y0), y0, cut()]] : [[X(0, y0 + 0.16), y0 + 0.16], [X(0, y1), y1, 0.1], [X(1, y1), y1, 0.16]]);
          const base = b.inset(quad, gap), o = { node, seed: R(1), uv: ([x, y]) => [y, x] };
          b.plate(base, [[0, z], [0, top - bevel * 0.5], [bevel * 0.5, top, 1]], { ...o, mat: M.acier, belly: [tall * 0.09, 0.03], back: { n: [1, 6, 7, 4][Math.floor(R(30) * 4)], x: cx, y: cy, w: tall * 0.62, a: Math.PI / 2 } });
          const upper = next(); list.tops.push({ node: upper, wing: g, row: k, late: R(2), row_: node });
          cell(b, { quad, tall, upper, R, top, gap, bevel, kind: k ? Math.floor(R(4) * 5) : 0, bare: !k, upright: -Math.round((g * STEP) / (Math.PI / 2)) * (Math.PI / 2) });
        }
        // Le rail du bord d'attaque, bleui, et les nœuds de charnière.
        if (seen(g, CORE, (y0 + y1) / 2, tall)) {
          shown = true;
          const r0 = CORE, r1 = CORE - 0.055 * S - 0.012, a0 = k ? y0 : y0 + 0.02, zr = top + 0.05 + 0.03 * S, s = [[r0, a0 + 0.012], [r0, y1 - 0.012], [r1, y1 - 0.012], [r1, a0 + 0.012]], o = { node, seed: roll(g * 9 + k), uv: ([x, y]) => [y, x] };
          b.plate(s, [[0, z], [0, zr - 0.012], [0.012, zr, 1]], { ...o, mat: M.titane, cap: false });
          b.sheet([0, 1].map((e) => Array.from({ length: 7 }, (_, m) => { const c = m / 6; return [r1 + 0.012 + (r0 - r1 - 0.024) * c, e ? y1 - 0.024 : a0 + 0.024, zr, 0.15 + 0.8 * c]; })), { ...o, mat: M.anodise });
        }
        if (k) for (let m = 0; m < 2 + Math.floor(S * 1.5); m++) { const x = CORE - 0.2 * S - (m * (wide(y0) - 0.3 * S)) / (1 + Math.floor(S * 1.5)), r = 0.028 + 0.016 * S; if (!seen(g, x, y0, 0.4)) continue; b.turned([[r * 0.7, 0], [r, r * 0.2], [r, r * 3.4], [r * 0.7, r * 3.6]], 12, { mat: M.acier, node }, { q: Q.axis(0, 1, 0, Math.PI / 2), p: [x, y0, top + r * 0.4], k: 1 }); }
        list.rows.push({ node, wing: g, row: k, hinge: [0, y0, top + 0.02], shown });
      }
      // Le moyeu : un quartier par volet, ils ferment le centre.
      const node = list.rows[g * (ROWS.length - 1)].node, a = 90 - 45, sector = (r0, r1, d) => [...arc(r1, a - 22.5 + d, a + 22.5 - d, 6), ...arc(r0, a - 22.5 + d * r1 / r0, a + 22.5 - d * r1 / r0, 4).toReversed()].map(([x, y]) => [x, y]);
      const o = { node, seed: roll(g + 80), uv: ([x, y]) => [Math.atan2(y, x), Math.hypot(x, y)] }, z = -0.50;
      b.plate(sector(0.10, 0.47, 0.5), [[0, z], [0, z + 0.10], [0.012, z + 0.115, 1], [0.03, z + 0.115], [0.036, z + 0.10], [0.05, z + 0.10], [0.056, z + 0.115]], { ...o, mat: M.titane });
      b.plate(sector(0.30, 0.42, 4), [[0, z + 0.11], [0, z + 0.14], [0.012, z + 0.152, 1]], { ...o, mat: M.titane, top: M.anodise, heat: 0.75 });
    }
    b.turned([[0.15, -0.45], [0.15, -0.36], [0.135, -0.34], [0.115, -0.34], [0.108, -0.36], [0.095, -0.36], [0.085, -0.33], [0.05, -0.33, "hex"], [0.045, -0.38, "hex"]], 40, { mat: M.titane, node: list.heart, seed: 0.4 });
    return list;
  }

  // Le minutage, en part de l'arrivée.
  const T = { hub: -0.030, fold: 0.050, each: 0.030, turn: 0.110, lock: 0.425, quiet: 0.465, leak: 0.560, burst: 0.660, home: 0.720 };
  const settle = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.cos(x * Math.PI * 1.5) * (1 - x) ** 1.6 * (x < 0.62 ? 1 : 1)); // arrive, dépasse un rien, revient
  const slam = (x) => { if (x <= 0) return 0; if (x < 0.72) return (x / 0.72) ** 2.1; const y = (x - 0.72) / 0.28; return y >= 1 ? 1 : 1 - 0.030 * Math.sin(y * Math.PI) * (1 - y); }; // tombe, bute, recule d'un cheveu
  function moveShutters(put, list, p, glowing) {
    const ROWS = list.sizes, open = seg(p, T.burst, 0.90), away = ROWS.at(-1) * 1.25 * open ** 1.9, dim = 1, each = T.each * 8 / (ROWS.length - 1);
    const wings = Array.from({ length: WINGS }, (_, g) => pose(0, 0, 0, g * STEP)), rowAt = [];
    list.rows.forEach(({ node, wing, row, hinge: at }, i) => {
      const start = T.fold + row * each + wing * 0.004 + (row ? 0 : -0.02), k = slam(seg(p, start, start + T.turn)), shown = p > start, local = on(row ? rowAt[i - 1] : REST, hinge(at, [1, 0, 0], Math.PI * 0.985 * (1 - k)));
      rowAt[i] = local;
      // Verrouillage : tout s'enfonce d'un cran. Ouverture : les rangs glissent le long du rail, les plus proches de la photo d'abord.
      const press = -0.028 * settle(seg(p, T.lock, T.lock + 0.035)) + 0.012 * settle(seg(p, T.leak + 0.03, T.burst)) - (row ? 0.02 * (ROWS.length - row) * Math.min(1, open * 6) : 0.12 * Math.min(1, open * 5));
      const slip = row ? away * (1 + 0.05 * (ROWS.length - row)) : 0.98 * ease.out(seg(p, T.burst, 0.78)), mine = on(wings[wing], on(pose(0, slip, press), local));
      const size = !shown ? 0 : row ? (open >= 1 ? 0 : 1) : 1 - 0.55 * seg(p, T.burst, 0.76) - 0.45 * seg(p, 0.76, 0.80);
      rowAt[i].seen = size; rowAt[i].now = mine;
      put(node, { ...mine, k: size }, glowing, (roll(i + 3) - 0.5) * 0.16, dim);
    });
    // Les plaques de dessus se posent juste après leur rang, puis se serrent.
    for (const { node, wing, row, late } of list.tops) {
      const i = wing * (ROWS.length - 1) + row, start = T.fold + row * each + wing * 0.004 + T.turn * 0.80 + late * 0.03, k = slam(seg(p, start, start + 0.055)), host = rowAt[i], high = Math.sqrt(ROWS[row + 1] - ROWS[row]);
      put(node, { ...on(host.now, pose(0, (late - 0.5) * 0.5 * high * (1 - k), 0.55 * high * (1 - k))), k: p > start && host.seen ? host.seen : 0 }, glowing, (roll(node) - 0.5) * 0.42, dim);
    }
    list.beams.forEach((beams, g) => beams.forEach((node, m) => { const k = ease.out(seg(p, -0.03 + g * 0.003, 0.17)); put(node, { ...on(wings[g], pose(0, -(m * 4 + 4) * (1 - k) - 0.6 * (1 - k), 0)), k: p < T.burst && k > 0 ? 1 : 0 }, glowing, 0, dim); }));
    list.webs.forEach((node, m) => { const k = settle(seg(p, 0.004 + m * 0.018, 0.13 + m * 0.018)); put(node, { q: Q.axis(0, 0, 1, (1 - k) * -0.3), p: [0, 0, -0.10 * (1 - k)], k: p < T.burst ? 0.12 + 0.88 * k : 0 }, glowing + 0.25, 0.1, dim); });
    const spin = ease.both(seg(p, T.lock - 0.02, T.lock + 0.045)), out = seg(p, T.burst - 0.012, T.burst + 0.05), drop = slam(seg(p, 0.30, 0.40));
    put(list.heart, { q: Q.axis(0, 0, 1, -spin * Math.PI / 2), p: [0, 0, 1.6 * (1 - drop) - 0.5 * out], k: p > 0.30 && p < T.burst ? 1 - out : 0 }, glowing * 1.5 + 0.2, 0, dim);
  }

  // ---------- L'image ----------
  const COMPOSE = /* glsl */ `uniform sampler2D uImage, uShadow; uniform vec3 uGlow; uniform vec4 uShow; // uShow : fond opaque, lumière derrière, rayons, vitesse
vec4 render(vec2 p) { p += 1e-5; vec2 u = gl_FragCoord.xy / uRes; float far = length(p), grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); vec4 c = texture(uImage, u);
  if (uShow.w > 0.) { vec2 way = rot(.40) * normalize(p + 1e-4) * uShow.w * smoothstep(1.9, 3.6, far) * uSpot.z / uRes; if (dot(way, way) > 1e-9) { c = vec4(0); for (int i = 0; i < 7; i++) c += texture(uImage, u + way * ((float(i) + grain) / 7. - .5)); c /= 7.; } }
  if (c.a > .995 && uShow.z <= 0.) return c;
  vec4 sh = vec4(0); float ang = grain * TAU, wide = mix(uSpot.z * .055, 5., uShow.x); int many = uShow.x > 0. ? 6 : 16; for (int i = 0; i < many; i++) { sh += texture(uShadow, u + vec2(cos(ang), sin(ang)) * sqrt((float(i) + .5) / float(many)) * wide / uRes); ang += 2.39996; } sh /= float(many);
  float dark = ((1. - sh.g * mix(.35, 1., sh.r)) * .5 + (1. - sh.r) * .3) * mix(.45, 1., smoothstep(.95, 1.01, far)); vec4 under = vec4(0, 0, 0, dark * mix(smoothstep(1.79, 1.62, far), 1., uShow.x));
  if (uShow.x + uShow.y + uShow.z > 0.) {
    // Derrière le blindage : une cale sombre, puis la lumière du profil qui attend.
    float a = atan(p.y, p.x) + .02, rib = abs(fract(a / TAU * 64.) - .5), bay = abs(fract(log(max(far, .2)) * 2.1) - .5); float slab = smoothstep(.02, .06, rib) * smoothstep(.015, .04, bay); vec3 hold = vec3(.0075, .0085, .011) * (.35 + .65 * slab) * (.6 + .8 * hash(vec2(floor(a / TAU * 64.), floor(log(max(far, .2)) * 2.1 + .0)))) * mix(.25, 1., sh.g) * (.3 + .7 * sh.r) + uGlow * .040 * exp(-far * .50) * (.3 + .7 * slab) + uGlow * .0035 * (1. - slab);
    vec3 lit = uGlow * uShow.y * (.5 * uShow.x + 2.6 * exp(-far * mix(.55, .30, uShow.x))) + vec3(1., .93, .84) * uShow.y * uShow.y * .55 * exp(-far * .42); under = mix(under, vec4(hold, 1.), uShow.x); under.rgb += lit;
    if (uShow.z > 0.) { float rays = 0.; for (int i = 0; i < 9; i++) rays += 1. - texture(uImage, u - p * uSpot.z / uRes * (float(i) + grain) / 9. * .42).a; rays /= 9.; c.rgb += uGlow * rays * mix(c.a, 1., pow(uShow.x, 8.)) * uShow.z * (1.4 / (1. + far * .16)); }
  }
  return c + under * (1. - c.a); }`;
  I42.signature.add("armure", {
    time: 3300, colour: "#ff7a2e", span: 1.80, fine: 1.3, ground: "#04050a", cover: "#6d7785",
    make(G, kind) {
      if (kind === "cover") return I42.signature.armure.banner(G);
      const world = stage(G), draw = G.shader(COMPOSE), full = kind === "arrive";
      let wall = null;
      function* pieces() {
        const kit = bench();
        collar(kit);
        if (full) wall = yield* shutters(kit, G.plan, COUNT);
        yield* world.load(kit, full ? wall.count : COUNT);
      }
      const build = work(pieces());
      const run = (s) => {
        build();
        const uGlow = glow(s.base({}).uTint), { p } = s;
        if (!full) {
          moveCollar(world.set, s.t, { force: s.force });
          const { image, shade } = world.draw(s, { view: tilt(s), glow: uGlow, rest: 640 });
          draw(s.base({ uImage: image, uShadow: shade, uGlow, uShow: [0, 0, 0, 0] }));
          return void G.finish({ bloom: 0, gain: 1.04, soft: false });
        }
        const leak = ease.in(seg(p, T.leak, T.burst)), blow = seg(p, T.burst, T.burst + 0.10), calm = ease.both(seg(p, 0.76, 0.90)), hush = ease.both(seg(p, T.lock + 0.03, T.quiet + 0.04)) * (1 - ease.out(seg(p, T.leak + 0.04, T.burst + 0.02)));
        const landed = (i) => slam(seg(p, T.hub + i * 0.009, T.hub + 0.085 + i * 0.009)), kick = (i) => { const x = seg(p, T.burst + i * 0.004, T.home + 0.02 + i * 0.012), y = slam(seg(p, T.home + i * 0.010, T.home + 0.080 + i * 0.010)); return ease.out(x) * (1 - y); };
        moveCollar(world.set, s.t, { force: s.force, light: 0.35 + 0.9 * (1 - ease.out(seg(p, 0, 0.16))) + 1.4 * leak * (1 - calm), spread: (i) => 2.6 * (1 - landed(i)) + 0.34 * kick(i) - 0.03 * ease.both(seg(p, T.leak + 0.03, T.burst)) * (1 - seg(p, T.burst, T.burst + 0.01)), lift: (i) => 2.4 * (1 - landed(i)) + 0.30 * kick(i), twist: (i) => 0.5 * (1 - landed(i)) - 0.10 * kick(i) });
        moveShutters(world.set, wall, p, 0.11 * (1 - 0.75 * hush) + 2.6 * leak);
        // La caméra : de biais pendant l'assemblage, elle se redresse au verrouillage ; un coup sec à la fermeture et à l'ouverture.
        const lean = 1 - ease.both(seg(p, 0.02, 0.44)), knock = (at, much) => { const x = (p - at) * s.length; return x < 0 ? 0 : much * Math.exp(-x * 11) * Math.sin(x * 62); }, shake = knock(T.lock, 0.012) + knock(T.burst, 0.030);
        const view = Q.mul(Q.mul(Q.axis(1, 0, 0, -0.30 * lean + shake), Q.axis(0, 1, 0, 0.26 * lean - shake * 0.6)), calm > 0 ? turn(tilt(s), calm) : REST.q), near = -1.3 * lean + 0.22 * ease.in(seg(p, T.leak, T.burst)) * (1 - ease.out(seg(p, T.burst, T.burst + 0.06)));
        const { image, shade } = world.draw(s, { view, shift: [0, 0, near], glow: uGlow, reach: 0.28 + 0.22 * (1 - calm), floor: -0.75 + 0.69 * calm, long: 0.9 + 0.7 * (1 - calm), lamp: [1.02 - 0.02 * calm - 0.74 * hush, 1.25 - 0.25 * calm - 0.82 * hush, 1 - 0.35 * hush, 1] });
        const speed = wall.sizes.at(-1) * 1.25 * 1.9 * seg(p, T.burst, 0.90) ** 0.9 / (0.90 - T.burst) / s.length / 60 * 0.75;
        draw(s.base({ uImage: image, uShadow: shade, uGlow, uShow: [1 - blow ** 0.7, 3.0 * leak * Math.exp(-Math.max(0, p - T.burst) * 95) * (1 - seg(p, T.burst, T.burst + 0.13)), 1.5 * leak * (1 - ease.both(seg(p, T.burst, T.burst + 0.13))), p < 0.90 && p > T.burst ? speed : 0] }));
        G.finish({ bloom: leak > 0 && p < 0.84 ? 0.20 * Math.sqrt(leak) * (1 - seg(p, 0.74, 0.84)) : 0, gain: 1.0 + 0.04 * calm, spread: 0.55 });
      };
      return Object.assign(run, { ready: build });
    },
  });
})();
