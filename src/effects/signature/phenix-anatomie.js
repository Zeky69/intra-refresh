// Phénix : l'oiseau. Une pose (axe du corps, tête, deux ailes, traîne, serres) habillée de plumes, de la plus lointaine à la plus proche. Il regarde vers la gauche ; y vers le haut.
(() => {
  const P = globalThis.I42.signature.phenix, { KIND, roll } = P;
  const RAD = Math.PI / 180, mix = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), soft = (x, a, b) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const blend = (a, b, k) => (typeof a === "number" ? a + (b - a) * k : Array.isArray(a) ? a.map((v, i) => blend(v, b[i], k)) : a && typeof a === "object" ? Object.fromEntries(Object.keys(a).map((n) => [n, blend(a[n], b[n], k)])) : a);
  const spline = (pts, q) => { const m = pts.length - 1, x = clamp(q) * m, i = Math.min(m - 1, Math.floor(x)), t = x - i, at = (n) => pts[clamp(i + n, 0, m)], [a, b, c, d] = [at(-1), at(0), at(1), at(2)]; return b.map((_, e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t)); };

  // ---------- L'aile ----------
  // w : { at, out (1 : vers la droite, -1 : vers la gauche), bone: [bras, avant-bras, main] (angles), fan: [au coude, au poignet, au bout], size, long }.
  // q parcourt l'aile : -0.4 à 0 le bras, 0 à 0.55 l'avant-bras, 0.55 à 1 la main.
  const WRIST = 0.55, BONES = [0.27, 0.35, 0.21];
  function wing(L, w, { grow = () => 1, heat = () => 0, tone = 0, shade = 1, under = false, back = 0, fire = 1 } = {}) {
    const { at, out, bone, fan, size } = w; if (size <= 0) return null; const d = (a, l) => [Math.cos(a * RAD) * l * size, Math.sin(a * RAD) * l * size], add = (p, v) => [p[0] + v[0], p[1] + v[1]];
    const E = add(at, d(bone[0], BONES[0])), W = add(E, d(bone[1], BONES[1])), T = add(W, d(bone[2], BONES[2]));
    const line = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)], bones = (q) => (q < 0 ? line(E, at, -q / 0.4) : q < WRIST ? line(E, W, q / WRIST) : line(W, T, (q - WRIST) / (1 - WRIST)));
    const hem = [mix(mix(at[0], W[0], 0.5), E[0], 0.18), mix(mix(at[1], W[1], 0.5), E[1], 0.18)]; // le bord d'attaque : une membrane tendue de l'épaule au poignet
    const lead = (q) => { if (q >= WRIST) return bones(q); const k = clamp((q + 0.4) / (WRIST + 0.4)), a = line(at, hem, k), b = line(hem, W, k); return line(a, b, k); };
    const angle = (q) => (q < WRIST ? mix(fan[0], fan[1], soft(q, -0.5, WRIST + 0.35) / soft(WRIST, -0.5, WRIST + 0.35)) : mix(fan[1], fan[2], ((q - WRIST) / (1 - WRIST)) ** 0.85)) * RAD;
    const reach = (q) => (q < 0 ? mix(0.42, 0.24, -q / 0.4) : q < WRIST ? mix(0.42, 0.60, (q / WRIST) ** 1.6) : mix(0.62, 1.0, soft(q, WRIST, 0.86)) * (q > 0.93 ? 0.93 : 1)) * size * (w.long ?? 1), side = -out;
    const flight = [];
    for (let i = 0; i < 3; i++) flight.push([-0.34 + 0.13 * i, 2]);
    for (let i = 0; i < 7; i++) flight.push([0.04 + 0.47 * i / 6, 2]);
    for (let i = 0; i < 8; i++) flight.push([0.59 + 0.41 * i / 7, 1]);
    // Le feu, sous les rémiges : de longues langues enracinées dans l'aile, dont seules les pointes dépassent.
    for (let i = 0; i < 13; i++) { const q = 0.98 - 0.90 * i / 12, n = i + (out > 0 ? 11 : 37), g = grow(q); if (g < 0.4) continue; const [x, y] = bones(q), a = angle(q), l = reach(q) * 0.55, rise = ((Math.PI / 2 - a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI, long = reach(q) * mix(0.45 + 0.17 * fire, 0.48 + 0.36 * fire, roll(n)) * g;
      L.plume(x + Math.cos(a) * l, y + Math.sin(a) * l, a - rise * 0.06, long, size * mix(0.085, 0.130, roll(n + 0.4)), KIND.flame, { bend: rise * mix(0.16, 0.34, roll(n + 0.6)), tone: mix(-0.30, -0.12, roll(n + 0.2)), shade: 0.95 * shade * g, back, seed: roll(n) }); }
    // Vue de dos : chaque plume recouvre la suivante vers le bout. Vue de dessous : l'inverse.
    const order = under ? flight : flight.slice().reverse();
    for (const [q, kind] of order) {
      const n = Math.round(q * 100) + (out > 0 ? 300 : 700), g = grow(q); if (g <= 0.01) continue; const [x, y] = bones(q), far = q > WRIST, l = reach(q) * mix(0.96, 1.04, roll(n)) * (0.25 + 0.75 * g);
      L.plume(x, y, angle(q) + (roll(n + 0.3) - 0.5) * 0.035, l, size * (far ? 0.118 : 0.130) * (0.4 + 0.6 * g), kind === 1 ? (q > 0.74 ? KIND.notched : KIND.primary) : KIND.second, { bend: -out * (far ? mix(0.30, 0.10, (q - WRIST) / 0.45) : 0.26) + (w.flex ?? 0) * out * (0.4 + q), side, tone: tone + (roll(n + 0.7) - 0.5) * 0.06, shade: shade * mix(0.86, 1.08, roll(n + 0.5)), heat: heat(q, 0), back, seed: roll(n) });
    }
    // Deux rangs de couvertures, larges, puis des mèches couchées le long du bras : le bord d'attaque est lisse, d'un seul geste.
    [[12, 0.46, 0.098, 0.00, -0.07], [12, 0.29, 0.080, 0.20, -0.02]].forEach(([count, l, wide, up, dark], r) => { for (let j = 0; j < count; j++) {
      const i = under ? j : count - 1 - j, q = mix(-0.40, 0.97, (i + r * 0.5) / (count - 0.5)), n = i + r * 41 + (out > 0 ? 900 : 1300), g = grow(q); if (g <= 0.01) continue; const a = bones(q), b = lead(q);
      L.plume(mix(a[0], b[0], up), mix(a[1], b[1], up), angle(q) + out * (0.04 + r * 0.10) + (roll(n) - 0.5) * 0.05, Math.min(l * size, reach(q) * (r ? 0.5 : 0.72)) * mix(0.94, 1.08, roll(n + 0.4)) * (0.3 + 0.7 * g), wide * size * (0.4 + 0.6 * g), KIND.covert, { bend: -out * 0.28, side, tone: tone + dark + (roll(n + 0.6) - 0.5) * 0.06, shade: shade * mix(0.9, 1.06, roll(n + 0.2)), heat: heat(q, r + 1), back, seed: roll(n + 0.9) });
    } });
    for (let j = 0; j < 22; j++) { const k = j / 21, q = mix(0.90, -0.34, k), n = j + (out > 0 ? 40 : 90), g = grow(q); if (g <= 0.01) continue; const row = (j * 2) % 3, a = bones(q), b = lead(q), up = 0.45 + 0.24 * row, x = mix(a[0], b[0], up), y = mix(a[1], b[1], up), [x2, y2] = lead(Math.max(-0.4, q - 0.1)), along = Math.atan2(y - y2, x - x2) + (q < -0.3 ? 0 : 0);
      let turn = angle(q) - along; while (turn > Math.PI) turn -= 2 * Math.PI; while (turn < -Math.PI) turn += 2 * Math.PI; if (turn * out > 0.6) turn -= out * 2 * Math.PI; const tuck = w.tuck ?? 0; // aile repliée : ces mèches se couchent avec les autres
      L.plume(x, y, along + turn * mix(0.10 + 0.13 * (2 - row) + (q > 0.5 ? 0.22 : 0), 1, tuck), size * mix(0.27, 0.34, roll(n)) * (0.3 + 0.7 * g) * (q > 0.7 ? 0.75 : 1), size * 0.050 * (0.4 + 0.6 * g), KIND.body, { bend: turn * (q > 0.3 ? 0.42 : 0.10) * (1 - tuck), side, tone: tone + 0.02 + 0.08 * row, shade, heat: heat(q, 3), back, seed: roll(n) }); }
    return { E, W, T, tip: (q) => { const [x, y] = bones(q), a = angle(q), l = reach(q); return [x + Math.cos(a) * l, y + Math.sin(a) * l]; } };
  }

  // ---------- Le corps : de longues mèches de soie, de la croupe à la nuque ----------
  function body(L, axis, { heat = () => 0, shade = 1, back = 0, grow = () => 1 } = {}) {
    const m = 40, line = Array.from({ length: m + 1 }, (_, i) => spline(axis, i / m)), unit = Math.max(...axis.map((p) => p[2])), whole = Math.min(grow(0), grow(0.5), grow(1));
    if (whole > 0.98) L.path(line.filter((_, i) => i % 4 === 0).map(([x, y]) => [x, y]), 1, KIND.solid, { tone: 0.30, back, shade: 0.8 * shade, taper: (k) => spline(axis, k)[2] * 0.94 });
    const rows = 14;
    for (let row = 0; row < rows; row++) {
      const q = 0.02 + 0.97 * (row / (rows - 1)) ** 0.92, [x, y, r] = spline(axis, q), [x2, y2] = spline(axis, Math.min(1, q + 0.03)), [x1, y1] = spline(axis, Math.max(0, q - 0.03)), l = Math.hypot(x2 - x1, y2 - y1) || 1, tx = (x2 - x1) / l, ty = (y2 - y1) / l, neck = soft(q, 0.45, 0.75), count = neck > 0.5 ? 5 : 6, back_ = Math.atan2(-ty, -tx), g = grow(q); if (g <= 0.01) continue;
      const [x0, y0] = spline(axis, Math.max(0, q - 0.20)); let bend = q > 0.20 ? Math.atan2(y0 - y, x0 - x) - back_ : 0; while (bend > Math.PI) bend -= 2 * Math.PI; while (bend < -Math.PI) bend += 2 * Math.PI;
      for (let j = 0; j < count; j++) { const i = j % 2 ? count - 1 - (j - 1) / 2 : j / 2, v = ((i + 0.5 + (row % 2 - 0.5) * 0.5) / count) * 2 - 1, n = row * 17 + i, e = v * 0.80, long = unit * mix(1.75, 1.45, neck) * mix(0.9, 1.15, roll(n + 0.3)) * mix(0.75, 1, soft(r / unit, 0.2, 0.7)) * (0.3 + 0.7 * g);
        L.plume(x - ty * e * r, y + tx * e * r, back_ - v * mix(0.16, 0.10, neck), long, (r * 0.46 + unit * 0.05) * (0.5 + 0.5 * g), neck > 0.35 ? KIND.hackle : KIND.body, { bend: bend * 1.4 + v * 0.12, side: roll(n + 0.8) > 0.5 ? 1 : -1, tone: 0.04 + mix(-0.02, 0.10, neck) + 0.20 * e * (tx * -0.6 * 0 + 1) * (ty * 0.55 + 0.2 > 0 ? 1 : -1) + (roll(n + 0.5) - 0.5) * 0.08, shade, heat: heat(q), back, seed: roll(n + 0.1) }); }
    }
  }
  // Les sus-caudales : la croupe s'allonge et coule dans la traîne.
  function rump(L, [x, y], way, size, { shade = 1, t = 0, back = 0, grow = 1, soft: soft_ } = {}) {
    if (grow <= 0.01) return; size *= 0.2 + 0.8 * grow;
    for (let r = 0; r < 3; r++) for (let j = 0; j < 5; j++) { const v = ((j * 2) % 5) / 2 - 1, n = r * 9 + j, k = r / 2; L.plume(x - Math.cos(way) * size * 0.42 * k - Math.sin(way) * v * size * (0.20 + 0.10 * k), y - Math.sin(way) * size * 0.42 * k + Math.cos(way) * v * size * (0.20 + 0.10 * k), way + v * (0.24 - 0.06 * k) + 0.02 * Math.sin(t + n), size * mix(1.7, 0.9, k) * mix(0.85, 1.1, roll(n + 0.2)), size * mix(0.155, 0.150, k), KIND.body, { bend: v * 0.22 - (soft_ ?? 0.25), tone: -0.02 + 0.08 * roll(n), shade: shade * (0.8 + 0.3 * roll(n + 0.5)), side: v > 0 ? 1 : -1, back, seed: roll(n) }); }
  }

  // La tête : at = le milieu du crâne, a = la direction du bec (degrés), face -1 : vers la gauche. Puis l'aigrette, dessous.
  function head(L, { at, a, size, lid = 0, crest = 0 }, { face = -1, t = 0, wave = [t * 1.1, t * 1.3], shade = 1, heat = 0, show = 1 } = {}) {
    const f = [Math.cos(a * RAD), Math.sin(a * RAD)], u = face > 0 ? [-f[1], f[0]] : [f[1], -f[0]], place = (x, y) => [at[0] + f[0] * x * size + u[0] * y * size, at[1] + f[1] * x * size + u[1] * y * size];
    for (let i = 0; i < 4; i++) { const k = i / 3, [x, y] = place(-0.06 - 0.05 * k, 0.085 - 0.035 * k), way = a * RAD + face * (2.62 + 0.34 * k - 0.30 * crest) + 0.05 * Math.sin(wave[0] + i * 0.9); L.plume(x, y, way, size * [0.70, 0.90, 0.80, 0.60][i], size * 0.062, KIND.crest, { bend: face * (0.95 - 0.35 * k) + 0.10 * Math.sin(wave[1] + i), tone: 0.06, shade: shade * show, heat, seed: i }); }
    const c = place(0.10, 0.005); L.paint(...c, f[0] * size, f[1] * size, u[0] * size, u[1] * size, KIND.head, { lid, shade, tone: show });
  }
  // Une serre sur son perchoir, sous une cuisse emplumée. at : le perchoir ; hip : la hanche.
  function leg(L, { at, size }, hip, { show = 1, shade = 1, face = -1, lean = 0 } = {}) {
    const c = Math.cos(lean), s = Math.sin(lean); if (show > 0.01) L.paint(at[0], at[1] + size * 0.02, c * size * -face, s * size * -face, -s * size, c * size, KIND.foot, { tone: show, shade });
    if (!hip) return; const knee = [mix(at[0], hip[0], 0.34) - s * size * 0.1, mix(at[1], hip[1], 0.34) + size * 0.16], way = Math.atan2(knee[1] - hip[1], knee[0] - hip[0]), l = Math.hypot(knee[0] - hip[0], knee[1] - hip[1]);
    for (let i = 6; i >= 0; i--) { const k = (6 - i) / 6, v = ((i * 2) % 3) - 1, z = 1 - k; L.plume(mix(hip[0], knee[0], z * 0.8) - Math.sin(way) * v * l * 0.20 * (0.5 + k * 0.5), mix(hip[1], knee[1], z * 0.8) + Math.cos(way) * v * l * 0.20 * (0.5 + k * 0.5), way + v * 0.10, l * 0.72, l * 0.16, KIND.body, { tone: 0.02 + 0.10 * roll(i), shade: shade * (0.8 + 0.3 * roll(i + 3)), seed: roll(i) }); }
  }
  // Une plume de traîne le long d'un chemin.
  function train(L, pts, wide, o = {}) {
    const m = pts.length - 1, far = [0]; for (let i = 1; i <= m; i++) far.push(far[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const all = far[m], at = (i) => far[i] / Math.max(1e-3, all), g = (i) => pts[clamp(i, 0, m)];
    if (all < wide) return;
    // Le feu, dessous : des langues presque couchées sur la plume, puis trois au bout, qui la prolongent.
    const seed = (o.seed ?? 0) * 13, many = o.flames ?? 9, fire = o.fire ?? 1; for (let i = 0; i < many; i++) { const end = i >= many - 3, k = end ? 0.68 + 0.05 * (i - many + 3) : mix(0.40, 0.70, (i + 0.8 * roll(i + seed)) / (many - 3)), n = i * 3.1 + seed; if (o.calm?.(k)) continue; const ahead = end ? 0.30 : 0.16, e = end && i % 2 ? -1 : 1, [x, y] = spline(pts, k), [x1, y1] = spline(pts, Math.max(0, k - 0.02)), [x2, y2] = spline(pts, Math.min(1, k + 0.02)), [x3, y3] = spline(pts, Math.min(1, k + ahead)), a = Math.atan2(y2 - y1, x2 - x1); let turn = Math.atan2(y3 - y, x3 - x) - a; while (turn > Math.PI) turn -= 2 * Math.PI; while (turn < -Math.PI) turn += 2 * Math.PI;
      const w = wide * (end ? 0.08 : 0.20) * e; L.plume(x - Math.sin(a) * w, y + Math.cos(a) * w, a + e * (end ? 0.02 : 0.10), fire * wide * (end ? Math.min(8, all * 0.40 / wide) * mix(0.80, 1.05, roll(n)) : mix(3.6, 5.0, roll(n))), wide * mix(0.75, 1.10, roll(n + 0.4)), KIND.flame, { bend: turn * (end ? 1.5 : 1.8) + e * (end ? 0.7 : 1) * mix(0.10, 0.34, roll(n + 0.2)), tone: mix(-0.32, -0.12, roll(n + 0.5)), shade: 0.95 * (o.shade ?? 1), back: o.back ?? 0, seed: roll(n + 0.7) }); }
    for (let i = 0; i < m; i++) { const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], k = (i + 0.5) / m, w0 = wide * (o.slim ? o.slim(i / m) : 1), w1 = wide * (o.slim ? o.slim((i + 1) / m) : 1);
      L.push(b[0], b[1], b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1], at(i), at(i + 1), w0, KIND.train, o.seed ?? 0, o.tone ?? 0, o.shade ?? 1, o.heat ? o.heat(k) : 0, 0, o.side ?? 1, o.back ?? 0, w1 / w0); }
  }
  Object.assign(P, { RAD, mix, clamp, soft, blend, spline, wing, body, rump, head, leg, train });
})();
