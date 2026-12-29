// Signature « Exo-armour » : l'atelier. De vraies pièces usinées (plaques à gradins, vis, vérins, câbles) posées sur un squelette articulé,
// et leur lumière : titane, carbone, anodisé, chrome ; ombre et occlusion entre pièces. Le cadre et l'arrivée sont dans armure.js, la bannière dans armure-banniere.js.
(() => {
  const I42 = globalThis.I42;
  const { PI, cos, sin, hypot, min, max, abs } = Math;

  // ---------- Le squelette : une articulation = une rotation (quaternion), une place, une taille ----------
  const Q = {
    axis: (x, y, z, a) => { const k = sin(a / 2) / (hypot(x, y, z) || 1); return [x * k, y * k, z * k, cos(a / 2)]; },
    mul: ([a, b, c, d], [x, y, z, w]) => [d * x + a * w + b * z - c * y, d * y - a * z + b * w + c * x, d * z + a * y - b * x + c * w, d * w - a * x - b * y - c * z],
    turn: ([a, b, c, d], [x, y, z]) => { const p = 2 * (b * z - c * y), q = 2 * (c * x - a * z), r = 2 * (a * y - b * x); return [x + d * p + b * r - c * q, y + d * q + c * p - a * r, z + d * r + a * q - b * p]; },
  };
  const REST = { q: [0, 0, 0, 1], p: [0, 0, 0], k: 1 };
  // La place d'une pièce portée par une autre.
  const on = (a, b) => { const v = Q.turn(a.q, b.p); return { q: Q.mul(a.q, b.q), p: [a.p[0] + v[0] * a.k, a.p[1] + v[1] * a.k, a.p[2] + v[2] * a.k], k: a.k * (b.k ?? 1) }; };
  const pose = (x = 0, y = 0, z = 0, a = 0, k = 1) => ({ q: a ? Q.axis(0, 0, 1, a) : REST.q, p: [x, y, z], k });
  const hinge = ([x, y, z], [ax, ay, az], a) => { const q = Q.axis(ax, ay, az, a), v = Q.turn(q, [-x, -y, -z]); return { q, p: [x + v[0], y + v[1], z + v[2]], k: 1 }; };

  // ---------- Les formes ----------
  const area = (s) => s.reduce((sum, [x, y], i) => { const [a, b] = s[(i + 1) % s.length]; return sum + x * b - a * y; }, 0) / 2;
  const round = (s) => (area(s) < 0 ? s.toReversed() : s); // toujours dans le même sens
  // Le contour rentré de d. Un côté trop court pour survivre s'efface, ses deux coins se rejoignent : autant de points qu'au départ.
  function inset(s, d) {
    if (!d) return s;
    const n = s.length, sides = s.map(([x, y], i) => { const [a, b] = s[(i + 1) % n], l = hypot(a - x, b - y) || 1, u = (a - x) / l, v = (b - y) / l; return { u, v, x: x - v * d, y: y + u * d, on: hypot(a - x, b - y) > 1e-6 }; });
    const meet = (a, b) => { const k = a.u * b.v - a.v * b.u; if (abs(k) < 1e-3) return [b.x, b.y]; const t = ((b.x - a.x) * b.v - (b.y - a.y) * b.u) / k; return [a.x + a.u * t, a.y + a.v * t]; };
    const next = (i, step) => { let k = i; do k = (k + step + n) % n; while (!sides[k].on && k !== i); return k; };
    for (let left = sides.filter((e) => e.on).length; left > 3; left--) {
      let worst = -1, low = 1e-6;
      for (let i = 0; i < n; i++) if (sides[i].on) { const e = sides[i], a = meet(sides[next(i, -1)], e), b = meet(e, sides[next(i, 1)]), long = (b[0] - a[0]) * e.u + (b[1] - a[1]) * e.v; if (long < low) { low = long; worst = i; } }
      if (worst < 0) break;
      sides[worst].on = false;
    }
    return s.map((_, i) => { const after = sides[i].on ? i : next(i, 1); return meet(sides[next(i, -1) === after ? i : next(i, -1)], sides[after]); });
  }
  // Le milieu d'une plaque, et la place libre autour.
  const middle = (s) => { const n = s.length, c = [0, 1].map((k) => s.reduce((sum, p) => sum + p[k], 0) / n); let room = 1e9; s.forEach((p, i) => { const q = s[(i + 1) % n], l = hypot(q[0] - p[0], q[1] - p[1]); if (l > 1e-4) room = min(room, abs((q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0])) / l); }); return [...c, room]; };
  // Un coin coupé : [x, y, coupe] ; négatif : arrondi.
  function shape(list) {
    const out = [];
    list.forEach(([x, y, cut = 0], i) => {
      if (!cut) return void out.push([x, y]);
      const before = list[(i + list.length - 1) % list.length], after = list[(i + 1) % list.length], to = ([a, b], d) => { const l = hypot(a - x, b - y), k = min(d / l, 0.49); return [x + (a - x) * k, y + (b - y) * k]; };
      const a = to(before, abs(cut)), b = to(after, abs(cut));
      if (cut > 0) return void out.push(a, b);
      for (let n = 0; n <= 5; n++) { const t = n / 5, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * x + t * t * b[0], u * u * a[1] + 2 * u * t * y + t * t * b[1]]); }
    });
    return round(out);
  }
  const RAD = PI / 180, polar = (r, a) => [r * cos(a * RAD), r * sin(a * RAD)];
  const arc = (r, from, to, n = max(2, Math.ceil(abs(to - from) / 5))) => Array.from({ length: n + 1 }, (_, i) => polar(r, from + ((to - from) * i) / n));
  // Découpe en triangles d'un contour quelconque, sans trou.
  function fill(s) {
    const left = s.map((_, i) => i), out = [], side = (a, b, c) => (s[b][0] - s[a][0]) * (s[c][1] - s[a][1]) - (s[b][1] - s[a][1]) * (s[c][0] - s[a][0]);
    for (let guard = 0; left.length > 3 && guard < 4000; guard++) {
      let best = -1, most = -1;
      for (let i = 0; i < left.length; i++) {
        const [a, b, c] = [left[(i + left.length - 1) % left.length], left[i], left[(i + 1) % left.length]], big = side(a, b, c);
        if (big <= 1e-10 || left.some((k) => k !== a && k !== b && k !== c && side(a, b, k) > -1e-10 && side(b, c, k) > -1e-10 && side(c, a, k) > -1e-10)) continue;
        const fat = big / (hypot(s[a][0] - s[b][0], s[a][1] - s[b][1]) + hypot(s[b][0] - s[c][0], s[b][1] - s[c][1]) + hypot(s[c][0] - s[a][0], s[c][1] - s[a][1])) ** 2;
        if (fat > most) { most = fat; best = i; }
      }
      if (best < 0) best = 0; // contour abîmé : on avance quand même
      out.push(left[(best + left.length - 1) % left.length], left[best], left[(best + 1) % left.length]);
      left.splice(best, 1);
    }
    out.push(...left);
    return out;
  }

  // ---------- Les matières, par numéro ----------
  const M = { titane: 0, carbone: 1, anodise: 2, chrome: 3, acier: 4, cable: 5, lumiere: 6, clair: 7, joint: 8 };

  // Un établi : on y pose des pièces, il rend les triangles.
  function bench() {
    // Un sommet : place, sens, plan, détails, pièce, bord. Dans une seule suite de nombres : près de 400 000 sommets, à écrire d'un trait.
    const WIDE = 18, PARTS = { aPos: [3, 0], aNor: [3, 3], aUv: [2, 6], aMore: [4, 8], aInfo: [4, 12], aEdge: [2, 16] };
    let count = 0, all = new Float32Array(WIDE * 4096);
    // relief : un détail gravé du catalogue { n, x, y, w, a } ; mark : un marquage, pareil.
    const flat = { n: -1 };
    function place(r, x, y, at) {
      if (!r) { all[at] = all[at + 1] = 9; return; }
      const c = cos(r.a ?? 0), s = sin(r.a ?? 0), a = x - r.x, b = y - r.y;
      all[at] = (a * c + b * s) / r.w + 0.5; all[at + 1] = (b * c - a * s) / (r.h ?? r.w) + 0.5;
    }
    function vertex(p, n, o, edge) {
      const at = count++ * WIDE;
      if (at + WIDE > all.length) { const more = new Float32Array(all.length * 2); more.set(all); all = more; }
      all[at] = p[0]; all[at + 1] = p[1]; all[at + 2] = p[2]; all[at + 3] = n[0]; all[at + 4] = n[1]; all[at + 5] = n[2];
      if (o.uv) { const q = o.uv(p); all[at + 6] = q[0]; all[at + 7] = q[1]; } else { all[at + 6] = p[0]; all[at + 7] = p[1]; }
      place(o.relief, p[0], p[1], at + 8); place(o.mark, p[0], p[1], at + 10);
      all[at + 12] = o.node ?? 0; all[at + 13] = o.mat ?? 0; all[at + 14] = o.seed ?? 0; all[at + 15] = (o.relief?.n ?? -1) + 1 + 32 * ((o.mark?.n ?? -1) + 1);
      all[at + 16] = edge; all[at + 17] = o.heat ?? 0;
    }
    const cross = (a, b, c) => { const [x, y, z, u, v, w] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [y * w - z * v, z * u - x * w, x * v - y * u], l = hypot(...n) || 1; return n.map((k) => k / l); };
    // Des contours successifs reliés entre eux. steps : [matière, douceur] entre deux contours ; douceur 1 : l'arête tourne au lieu de casser.
    function loft(loops, o, { soft = [], along = [], edges = [], mats = [], heats = [], top = [0, 0, 1] } = {}) {
      for (let k = 0; k + 1 < loops.length; k++) {
        const [a, b] = [loops[k], loops[k + 1]], n = a.length, face = a.map((_, i) => cross(a[i], a[(i + 1) % n], b[(i + 1) % n]).map((v, c) => v || cross(a[i], b[(i + 1) % n], b[i])[c]));
        const own = mats[k] === undefined ? o : { ...o, mat: mats[k] };
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, f = face[i];
          let [n1, n2, n3, n4] = [f, f, f, f];
          if (along[k]) { const g = (m) => { const v = face[(m + n - 1) % n].map((c, q) => c + face[m][q]), l = hypot(...v) || 1; return v.map((c) => c / l); }; n1 = n4 = g(i); n2 = n3 = g(j); }
          if (soft[k]) { const side = hypot(f[0], f[1]) || 1, out = [f[0] / side, f[1] / side, 0]; const lo = soft[k] > 0 ? out : top, hi = soft[k] > 0 ? top : out; const m = (v) => { const w = v.map((c, q) => c * 0.8 + f[q] * 0.2), l = hypot(...w); return w.map((c) => c / l); }; n1 = n2 = m(lo); n3 = n4 = m(hi); }
          const [e1, e2] = [edges[k] ?? 1, edges[k + 1] ?? 1], lo = heats[k] === undefined ? own : { ...own, heat: heats[k] }, hi = heats[k + 1] === undefined ? own : { ...own, heat: heats[k + 1] };
          vertex(a[i], n1, lo, e1); vertex(a[j], n2, lo, e1); vertex(b[j], n3, hi, e2); vertex(a[i], n1, lo, e1); vertex(b[j], n3, hi, e2); vertex(b[i], n4, hi, e2);
        }
      }
    }
    function cap(loop, o, up = 1, edge = 1, n = [0, 0, up]) { loop = loop.filter((p, i) => { const q = loop[(i + 1) % loop.length]; return hypot(p[0] - q[0], p[1] - q[1]) > 1e-5; }); if (loop.length < 3) return; const t = fill(loop); if (up < 0) t.reverse(); for (const i of t) vertex(loop[i], n, o, edge); }
    // Une plaque usinée : son contour, puis des gradins [retrait, hauteur, douceur, matière du pan qui mène à ce gradin].
    // lean : [pente x, pente y, x, y], le dessus penche autour de ce point.
    function plate(outline, steps, o = {}) {
      const s = round(outline), [gx, gy, x0, y0] = o.lean ?? [0, 0, 0, 0], l = hypot(gx, gy, 1), top = [-gx / l, -gy / l, 1 / l];
      const loops = steps.map(([d, z], i) => inset(s, d).map(([x, y]) => [x, y, i || o.whole ? z + gx * (x - x0) + gy * (y - y0) : z]));
      loft(loops, o, { top, soft: steps.slice(1).map((a) => a[2] ?? 0), mats: steps.slice(1).map((a) => a[3]), heats: steps.map((a) => a[4]), edges: steps.map(([d], i) => (i < 1 ? -1 : i < 4 ? min(1, d * 14) : 1)) });
      if (o.cap !== false) cap(loops.at(-1), { ...o, mat: o.top ?? o.mat }, 1, 1, top);
      if (o.belly) { // le dessous : un cadre raidisseur, un fond en retrait
        const [frame, deep] = o.belly, z = steps[0][1], back = [[0, z], [frame, z], [frame * 1.12, z + deep]].map(([d, h]) => inset(s, d).map(([x, y]) => [x, y, h]).toReversed()), dull = { ...o, mat: M.titane, relief: o.back ?? null, mark: null };
        loft(back, dull); cap(back.at(-1).toReversed(), dull, -1);
      } else if (o.under !== false) cap(loops[0], { ...o, mat: M.acier, relief: null, mark: null }, -1);
    }
    // Une nappe : des rangs de points [x, y, z, chauffe], pour une teinte qui varie sur la pièce.
    function sheet(rows, o = {}) { for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k + 1 < rows[i].length; k++) { const q = [rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]], n = cross(q[0], q[1], q[2]); for (const m of [0, 1, 2, 0, 2, 3]) vertex(q[m].slice(0, 3), n, { ...o, heat: q[m][3] ?? 0 }, 1); } }
    // Une pièce tournée : [rayon, hauteur] ; sides : combien de côtés ; frame : où et dans quelle direction (z devient son axe).
    function turned(profile, sides, o = {}, frame = REST, { soft = [], hollow = false, smooth = true, phase = 0 } = {}) {
      const loops = profile.map(([r, z, ring]) => Array.from({ length: sides }, (_, i) => { const a = (i / sides) * 2 * PI + phase, k = ring === "hex" ? cos(PI / 6) / cos(((a + PI / 6) % (PI / 3) + PI / 3) % (PI / 3) - PI / 6) : 1; const v = Q.turn(frame.q, [cos(a) * r * k, sin(a) * r * k, z]); return [v[0] * frame.k + frame.p[0], v[1] * frame.k + frame.p[1], v[2] * frame.k + frame.p[2]]; }));
      const at = count;
      loft(loops, o, { along: profile.map((p) => smooth && p[2] !== "hex"), edges: profile.map((p) => p[3] ?? 1) });
      if (!hollow) { const n = Q.turn(frame.q, [0, 0, 1]), last = loops.at(-1); for (let i = 1; i + 1 < last.length; i++) for (const k of [0, i, i + 1]) vertex(last[k], n, o, 1); }
      return at;
    }
    // Une vis à six pans creux.
    // Il y en a des centaines : tournée une fois, puis recopiée à sa place, à sa taille et à son angle.
    let model = null;
    function bolt(x, y, z, r, o = {}) {
      const first = count, c = cos(o.turn ?? 0), s = sin(o.turn ?? 0), more = { mat: M.chrome, ...o };
      if (!model) { turned([[1.35, 0], [1.35, 0.12], [1, 0.12], [1, 0.5], [0.82, 0.68], [0.52, 0.68, "hex"], [0.5, 0.2, "hex"]], 12); model = all.slice(first * WIDE, count * WIDE); count = first; }
      const p = [0, 0, 0], n = [0, 0, 0];
      for (let i = 0; i < model.length; i += WIDE) {
        p[0] = x + (model[i] * c - model[i + 1] * s) * r; p[1] = y + (model[i] * s + model[i + 1] * c) * r; p[2] = z + model[i + 2] * r;
        n[0] = model[i + 3] * c - model[i + 4] * s; n[1] = model[i + 3] * s + model[i + 4] * c; n[2] = model[i + 5];
        vertex(p, n, more, 1);
      }
    }
    // Un câble le long d'une courbe : points [x, y, z].
    function tube(points, r, o = {}, sides = 9) {
      let run = 0; const loops = points.map((p, i) => {
        const a = points[max(0, i - 1)], b = points[min(points.length - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...t), u = t.map((v) => v / l), w0 = [-u[1], u[0], 0], wl = hypot(...w0) || 1, w = w0.map((v) => v / wl), v = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        if (i) run += hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1], p[2] - points[i - 1][2]);
        return { run, ring: Array.from({ length: sides }, (_, k) => { const q = (k / sides) * 2 * PI, n = w.map((c, m) => c * cos(q) + v[m] * sin(q)); return { p: p.map((c, m) => c + n[m] * r), n, a: k / sides }; }) };
      });
      for (let i = 0; i + 1 < loops.length; i++) for (let k = 0; k < sides; k++) for (const [m, j] of [[i, k], [i, k + 1], [i + 1, k + 1], [i, k], [i + 1, k + 1], [i + 1, k]]) { const { p, n, a } = loops[m].ring[j % sides], u = [loops[m].run / r, j === sides ? 1 : a]; vertex(p, n, { mat: M.cable, ...o, uv: () => u }, 1); }
    }
    // Un vérin : le fût d'un côté, la tige chromée de l'autre. Longueur le long de x, dans deux articulations.
    function piston(nodeA, nodeB, [x1, y1, z1], [x2, y2, z2], r, o = {}) {
      const d = [x2 - x1, y2 - y1, z2 - z1], l = hypot(...d), a = Math.atan2(d[1], d[0]), tilt = Math.acos(d[2] / l), q = Q.mul(Q.axis(0, 0, 1, a), Q.axis(0, 1, 0, tilt)), A = { q, p: [x1, y1, z1], k: 1 }, B = { q, p: [x1, y1, z1], k: 1 };
      turned([[r * 0.6, 0], [r * 0.95, r * 0.15], [r * 0.95, l * 0.12], [r * 1.12, l * 0.125], [r * 1.12, l * 0.17], [r, l * 0.18], [r, l * 0.52], [r * 1.18, l * 0.53], [r * 1.18, l * 0.60], [r * 1.02, l * 0.615], [r * 0.6, l * 0.62]], 14, { mat: M.acier, heat: 0, ...o, node: nodeA }, A);
      turned([[r * 1.125, l * 0.137], [r * 1.16, l * 0.14], [r * 1.16, l * 0.155], [r * 1.125, l * 0.158]], 14, { mat: M.anodise, heat: 0.7, node: nodeA }, A, { hollow: true });
      turned([[r * 0.55, l * 0.3], [r * 0.55, l * 0.92], [r * 0.85, l * 0.925], [r * 0.85, l]], 14, { mat: M.chrome, node: nodeB }, B);
    }
    // Rangé de l'avant vers l'arrière, par tranches de profondeur : la carte graphique ne calcule pas ce qui sera caché.
    function sort() {
      const SLICES = 4096, many = count / 3, slice = new Uint16Array(many), depth = new Float32Array(many), first = new Uint32Array(SLICES + 1), order = new Uint32Array(many);
      let low = Infinity, high = -Infinity;
      for (let i = 0; i < many; i++) { const at = i * 3 * WIDE + 2, z = depth[i] = all[at] + all[at + WIDE] + all[at + 2 * WIDE]; low = min(low, z); high = max(high, z); }
      for (let i = 0; i < many; i++) { slice[i] = (high - depth[i]) / (high - low || 1) * (SLICES - 1); first[slice[i] + 1]++; }
      for (let i = 0; i < SLICES; i++) first[i + 1] += first[i];
      for (let i = 0; i < many; i++) order[first[slice[i]]++] = i;
      return order;
    }
    function* arrays() { // une étape par suite de nombres
      const order = sort(), done = {};
      for (const [name, [n, start]] of Object.entries(PARTS)) {
        yield;
        const out = new Float32Array(count * n);
        let to = 0;
        for (const tri of order) for (let k = 0; k < 3; k++) { const at = (tri * 3 + k) * WIDE + start; for (let c = 0; c < n; c++) out[to++] = all[at + c]; }
        done[name] = [n, out];
      }
      return done;
    }
    return { shape, inset, round, plate, sheet, turned, bolt, tube, piston, loft, cap, arrays, get size() { return count; }, flat };
  }

  // Le dessus d'une plaque de coque, en cinq sortes : pleine, en deux pans, cadre et carbone, rapportée au chanfrein bleui, ou en lames.
  function cell(b, { quad, tall, upper, R, top, gap, bevel, kind, bare = false, upright = 0 }) {
    const S = Math.sqrt(tall), [cx, cy] = middle(quad), v = { node: upper, uv: R(3) > 0.5 ? ([x, y]) => [y, x] : ([x, y]) => [x, y] }, lift = 0.05 + 0.045 * S, tiltBy = (i, m = 0.05) => [(R(i) - 0.5) * m, (R(i + 1) - 0.5) * m, cx, cy];
    // Un détail gravé et un marquage tiennent toujours dans leur plaque.
    const quarter = R(6) > 0.5 ? Math.PI / 2 : 0, fit = (s, both = true) => { const [x, y, room] = middle(s), n = Math.floor(R(5) * 8); return { relief: { n, x, y: y + (both ? room * 0.22 : 0), w: Math.min(room * (both ? 1.15 : 1.4), 1.7), a: quarter }, mark: both ? label(x, y - room * 0.60, room * 0.85) : null }; };
    const label = (x, y, w) => ({ n: Math.floor(R(7) * 32), x, y, w: Math.min(w, 1.2), h: Math.min(w, 1.2) / 2, a: upright }), only = (s, k = 0.8) => { const [x, y, room] = middle(s); return label(x, y, room * 2 * k); };
    const inner = b.inset(quad, gap + bevel * 0.9);
    const slab = (s, z0, up, more = {}) => b.plate(s, [[0, z0], [0, z0 + up - bevel], [bevel, z0 + up, 1], [bevel * 2, z0 + up], [bevel * 2.35, z0 + up - bevel * 0.6, 0, M.joint], [bevel * 2.9, z0 + up - bevel * 0.6, 0, M.joint], [bevel * 3.25, z0 + up]], { ...v, mat: M.titane, seed: R(9), ...more });
    const bolts = (s, z0, r) => b.inset(s, bevel * 5.2).forEach(([x, y], i, all) => { const [a, d] = all[(i + 1) % all.length]; if (Math.hypot(a - x, d - y) > tall * 0.18) b.bolt(x, y, z0, r, { node: upper, turn: R(i + 40) * 3 }); });
    const split = (s, a, off) => [1, -1].map((side) => { const nrm = [Math.cos(a) * side, Math.sin(a) * side], at = ([x, y]) => (x - cx - Math.cos(a) * off) * nrm[0] + (y - cy - Math.sin(a) * off) * nrm[1], out = []; s.forEach((p, i) => { const q = s[(i + 1) % s.length], [e, f] = [at(p), at(q)]; if (e >= 0) out.push(p); if (e * f < 0) { const m = e / (e - f); out.push([p[0] + (q[0] - p[0]) * m, p[1] + (q[1] - p[1]) * m]); } }); return out; });
    if (kind === 1) { // deux plaques de hauteurs différentes, joint en biais
      split(inner, 0.5 + R(10) * 2.2, (R(11) - 0.5) * tall * 0.3).forEach((s, i) => { if (s.length > 2) { const flat = b.inset(s, gap * 0.8); slab(flat, top, lift * (i ? 0.8 : 1.35), { seed: R(12 + i), lean: tiltBy(14 + i * 2, 0.10), ...(i ? { mark: only(flat, 0.7) } : fit(flat, false)) }); } });
    } else if (kind === 2) { // un cadre de titane, du carbone dedans
      b.plate(inner, [[0, top], [0, top + lift - bevel], [bevel, top + lift, 1], [bevel * 4.5, top + lift], [bevel * 5.2, top + lift - bevel * 1.6], [bevel * 5.6, top + lift - bevel * 1.6, 0, M.joint]], { ...v, mat: M.titane, top: M.carbone, seed: R(9), mark: only(inner, 0.42) }); bolts(inner, top + lift, 0.016 + 0.012 * S);
    } else if (kind === 3) { // une plaque basse, une plaque rapportée au chanfrein bleui
      slab(inner, top, lift * 0.7, { lean: tiltBy(14, 0.03) }); const over = b.inset(inner, tall * 0.17); b.plate(over, [[0, top + lift * 0.6], [0, top + lift * 1.35 - bevel], [bevel * 1.5, top + lift * 1.35, 1, M.anodise, 0.85], [bevel * 1.8, top + lift * 1.35]], { ...v, mat: M.titane, seed: R(12), ...fit(over, false), heat: 0.6 }); bolts(inner, top + lift * 0.7, 0.016 + 0.012 * S);
    } else if (kind === 4) { // des lames parallèles, entrouvertes
      let rest = inner; const strips = 3 + Math.floor(R(15) * 2), a = Math.PI / 2; for (let i = 0; i < strips; i++) { const [far, near] = split(rest, a, -tall / 2 + (tall * (i + 1)) / strips); if (near.length > 2) slab(b.inset(near, gap * 0.5), top, lift, { seed: R(16 + i), lean: [0, 0.16, cx, cy - tall / 2 + (tall * (i + 0.5)) / strips], mark: i === 1 ? only(near, 0.75) : null }); rest = far; if (rest.length < 3) break; }
    } else { slab(inner, top, lift, { lean: tiltBy(14, 0.07), ...(bare ? {} : fit(inner)) }); bolts(inner, top + lift, 0.016 + 0.012 * S); }
  }

  // ---------- Les textures d'atelier : calculées une fois, sur la carte graphique ----------
  // Huit détails usinés, en relief : rg pente, b creux (occlusion), a matière du fond.
  const RELIEF = /* glsl */ `out vec4 o; uniform float uKind;
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float dip(float d, float soft) { return smoothstep(soft, -soft, d); }
float groove(float d, float w) { return 1. - smoothstep(w * .45, w, abs(d)); }
float hexa(vec2 p) { p = abs(p); return max(p.x * .866 + p.y * .5, p.y); }
float screw(vec2 p, float r) { float d = length(p), h = -dip(d - r * 1.25, .003) * .5; h += dip(d - r, .004) * .75 - dip(hexa(p) - r * .48, .003) * .8; return h; }
float relief(vec2 p, float k) { // p de -.5 à .5 ; rend une hauteur, de -1 (fond) à .5
  float h = 0.; vec2 a = abs(p);
  if (k < .5) { // ouïes : six lames inclinées dans un logement
    float well = box(p, vec2(.36, .27), .05); h -= dip(well, .010); float y = (p.y + .25) / .5 * 6., f = fract(y); if (well < -.02) h += (1. - f) * .85 * smoothstep(0., .12, f) * step(a.x, .33); h -= groove(box(p, vec2(.43, .34), .08), .007) * .7;
    vec2 q = vec2(a.x - .395, a.y - .305); h += screw(q, .020);
  } else if (k < 1.5) { // trappe : un joint, quatre vis imperdables, une poignée encastrée
    float d = box(p, vec2(.42, .33), .07); h -= groove(d, .010); h -= groove(box(p, vec2(.36, .27), .04), .005) * .35; h += screw(vec2(a.x - .36, a.y - .27), .026);
    float g = box(p - vec2(.0, -.02), vec2(.16, .060), .055); h -= dip(g, .012) * .9; h += dip(box(p - vec2(0., .005), vec2(.125, .017), .015), .010) * .7;
  } else if (k < 2.5) { // rainures de part et d'autre d'un rang de vis
    h -= groove(abs(p.y) - .10 - .05 * smoothstep(.02, .06, p.x) , .008); vec2 q = vec2(mod(p.x + .5, .125) - .0625, p.y); h += screw(q, .017); h -= groove(abs(p.x) - .47, .006) * step(a.y, .12) * .6;
  } else if (k < 3.5) { // un port rond
    float d = length(p), t = atan(p.y, p.x); h -= groove(d - .40, .012); h += dip(abs(d - .325) - .045, .010) * .35; h -= dip(d - .235, .012) * .8; h += dip(abs(d - .17) - .03, .008) * .5; float s = mod(t + .5236, 1.0472) - .5236; h += screw(d * vec2(cos(s), sin(s)) - vec2(.325, 0.), .024); h -= dip(hexa(p) - .075, .006) * .3;
  } else if (k < 4.5) { // tôle percée
    float well = box(p, vec2(.42, .30), .04); h -= dip(well, .010) * .35; vec2 q = p / .052, i = floor(vec2(q.x - .5 * mod(floor(q.y / .866), 2.), q.y / .866)); q.x -= .5 * mod(i.y, 2.); vec2 c = vec2(fract(q.x) - .5, (fract(q.y / .866) - .5) * .866); if (well < -.03) h -= dip((length(c) - .32) * .052, .004) * .65; h -= groove(box(p, vec2(.47, .35), .07), .006) * .6;
  } else if (k < 5.5) { // connecteur
    h -= dip(box(p, vec2(.30, .16), .03), .010) * .8; h += dip(box(p, vec2(.255, .115), .02), .008) * .45; vec2 q = vec2(mod(p.x + .30, .075) - .0375, a.y - .05); if (a.x < .24) h -= dip(length(q) - .017, .005) * .8; h += screw(vec2(a.x - .37, p.y), .028); h -= groove(box(p, vec2(.44, .22), .06), .007) * .7;
  } else if (k < 6.5) { // deux longues fentes et un jonc
    float d = box(vec2(p.x, a.y - .12), vec2(.40, .030), .030); h -= dip(d, .010); h -= groove(d - .030, .006) * .4; h += dip(box(p, vec2(.44, .010), .01), .006) * .3; h -= groove(box(p, vec2(.47, .24), .05), .006) * .6;
  } else { // nervures
    float well = box(p, vec2(.40, .30), .03); float f = abs(fract((p.x + .4) / .10) - .5) * 2.; if (well < 0.) h -= smoothstep(.35, .60, f) * dip(well, .02) * .7; h -= groove(box(p, vec2(.45, .35), .06), .007) * .7; h += screw(vec2(a.x - .425, a.y), .018);
  }
  return h; }
void main() { vec2 u = gl_FragCoord.xy / uRes * vec2(4., 2.), i = floor(u), p = fract(u) - .5; float k = i.x + i.y * 4., e = .0022;
  float h = relief(p, k); vec2 g = vec2(relief(p + vec2(e, 0), k) - relief(p - vec2(e, 0), k), relief(p + vec2(0, e), k) - relief(p - vec2(0, e), k)) / (2. * e) * .022;
  float around = 0.; for (int n = 0; n < 16; n++) { float a = float(n) * 2.39996, r = sqrt((float(n) + .5) / 16.) * .035; around += clamp((relief(p + vec2(cos(a), sin(a)) * r, k) - h) * 1.4, 0., 1.); }
  float edge = smoothstep(.5, .485, max(abs(p.x), abs(p.y))); o = vec4(clamp(-g * edge * .5 + .5, 0., 1.), 1. - around / 16. * edge, clamp(-h, 0., 1.) * edge); }`;
  // La main : rg grain (rayures longues le long de x, taches), b éraflures, a poussière d'usure.
  const GRAIN = /* glsl */ `out vec4 o;
float wrap(vec2 p, vec2 n) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(mod(i, n)), hash(mod(i + vec2(1, 0), n)), f.x), mix(hash(mod(i + vec2(0, 1), n)), hash(mod(i + 1., n)), f.x), f.y); }
void main() { vec2 u = gl_FragCoord.xy / uRes; float streak = wrap(u * vec2(10., 512.), vec2(10., 512.)) * .5 + wrap(u * vec2(26., 256.) + 3.7, vec2(26., 256.)) * .5, blot = 0., a = .5; for (int i = 0; i < 5; i++) { float n = 5. * exp2(float(i)); blot += a * wrap(u * n + float(i) * 7.3, vec2(n)); a *= .5; }
  float marks = 0.; for (int i = 0; i < 46; i++) { float n = float(i); vec2 c = hash2(vec2(n, 3.)), d = u - c; d -= floor(d + .5); float t = hash(n * 1.7) * TAU, l = .02 + .10 * hash(n * 2.9); vec2 q = rot(t) * d; q.y += q.x * q.x * (hash(n * 4.1) - .5) * 3.; marks += smoothstep(.0016, .0004, abs(q.y)) * smoothstep(l, l * .3, abs(q.x)) * (.3 + .7 * hash(n * 5.3)); }
  o = vec4(streak, blot, clamp(marks, 0., 1.), wrap(u * 170., vec2(170.)) * .6 + wrap(u * 60., vec2(60.)) * .4); }`;
  // Une texture avec ses versions réduites : nette de près, sans grouillement de loin.
  function baked(G, code, w, h, wrap) {
    const { gl } = G, tex = gl.createTexture(), fbo = gl.createFramebuffer(), draw = G.raw(code);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 9, gl.RGBA8, w, h);
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    let done = false;
    return { tex, fill(base) { if (done) return; done = true; draw(base, { w, h, fbo }); gl.bindTexture(gl.TEXTURE_2D, tex); gl.generateMipmap(gl.TEXTURE_2D); } };
  }
  // Les marquages : 4 colonnes, 8 rangs. Fins, comme sur un avion.
  function marks() {
    const c = document.createElement("canvas"); c.width = c.height = 1024;
    const x = c.getContext("2d"), font = (n, w = 600) => { x.font = `${w} ${n}px "DIN Alternate", Bahnschrift, "Barlow Condensed", "Roboto Condensed", "Arial Narrow", sans-serif`; };
    x.fillStyle = x.strokeStyle = "#fff";
    const cell = (n, draw) => { x.save(); x.translate((n % 4) * 256, Math.floor(n / 4) * 128); x.beginPath(); x.rect(2, 2, 252, 124); x.clip(); draw(); x.restore(); };
    const text = (t, a, b, size, space = 1, w = 600) => { font(size, w); x.letterSpacing = `${space}px`; x.fillText(t, a, b); };
    const words = [["EXO-42", "OUTER HULL / SEG 07"], ["LOCK 03", "TURN 90\u00b0 TO RELEASE"], ["NO STEP", "TI-6AL-4V  t 3.2"], ["A7", "SERVICE HATCH"], ["CAUTION", "MOVING BLADES"], ["B-12", "TORQUE 24 N\u00b7m"], ["IRIS", "SEQ 01 \u2013 10"], ["0042", "CARBON 2/2 TWILL"]];
    words.forEach(([a, b], i) => cell(i, () => { text(a, 14, 66, 52, 2, 700); text(b, 15, 92, 17, 1.6, 500); x.fillRect(15, 102, 150, 2); text("\u25b8 " + String(1000 + i * 137), 172, 107, 13, 1, 500); }));
    for (let i = 8; i < 12; i++) cell(i, () => { for (let k = -2; k < 13; k++) { x.beginPath(); x.moveTo(k * 26, 84); x.lineTo(k * 26 + 14, 84); x.lineTo(k * 26 + 44, 54); x.lineTo(k * 26 + 30, 54); x.fill(); } }); // zébrures
    for (let i = 12; i < 16; i++) cell(i, () => { x.lineWidth = 2; for (let k = 0; k < 31; k++) x.fillRect(16 + k * 7.4, 60, 1.6, k % 5 ? 10 : 20); text(["000", "090", "180", "270"][i - 12], 14, 50, 26, 2); text("DEG", 66, 50, 13, 2); }); // graduation
    for (let i = 16; i < 20; i++) cell(i, () => { for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) if (!a || b === 11 || (Math.sin(a * 12.9 + b * 78.2 + i) * 43758.5 % 1 + 1) % 1 > 0.52) x.fillRect(16 + a * 7, 22 + b * 7, 6.4, 6.4); text("SN 42-" + (2210 + i * 31), 112, 44, 20, 1); text("LOT 0" + (i - 9), 112, 66, 15, 1, 500); text("INSP. OK", 112, 104, 15, 1, 500); });
    for (let i = 20; i < 24; i++) cell(i, () => { x.beginPath(); x.moveTo(20, 100); x.lineTo(50, 40); x.lineTo(80, 100); x.closePath(); x.lineWidth = 5; x.stroke(); x.fillRect(47.5, 58, 5, 22); x.fillRect(47.5, 86, 5, 5); text(["PINCH POINT", "HOT SURFACE", "HIGH PRESSURE", "KEEP CLEAR"][i - 20], 96, 68, 20, 1); text("SEE MANUAL 4.2", 96, 90, 13, 1, 500); });
    ["42", "07", "03", "XII"].forEach((t, i) => cell(24 + i, () => { text(t, 12, 116, 138, -4, 800); }));
    for (let i = 28; i < 32; i++) cell(i, () => { x.lineWidth = 3; x.beginPath(); x.arc(62, 64, 34, 0, 7); x.stroke(); x.fillRect(18, 62.5, 88, 3); x.fillRect(60.5, 20, 3, 88); text("DATUM " + "ABCD"[i - 28], 116, 72, 22, 2); });
    return c;
  }

  // ---------- Les pièces à l'écran ----------
  const VERTEX = /* glsl */ `
in vec3 aPos, aNor; in vec2 aUv, aEdge; in vec4 aMore, aInfo; uniform highp sampler2D uRig; uniform vec2 uSize; uniform vec3 uSpot, uShift; uniform vec4 uView; uniform float uDeepness;
out vec3 vPos, vNor; out vec2 vUv, vEdge; out vec4 vMore; flat out vec4 vInfo, vLife;
vec3 turn(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() { int n = int(aInfo.x + .5); vec4 q = texelFetch(uRig, ivec2(0, n), 0), p = texelFetch(uRig, ivec2(1, n), 0); vLife = texelFetch(uRig, ivec2(2, n), 0);
  vPos = turn(uView, turn(q, aPos) * p.w + p.xyz) + uShift; vNor = turn(uView, turn(q, aNor)); vUv = aUv; vMore = aMore; vInfo = aInfo; vEdge = aEdge;
  float d = uDeepness - vPos.z, near = .35, far = uDeepness + 60.; vec2 at = uSpot.xy + vPos.xy * uDeepness / max(d, .001) * uSpot.z;
  gl_Position = p.w <= 0. ? vec4(9., 9., 9., 1.) : vec4((uSpot.xy / uSize * 2. - 1.) * d + vPos.xy * uDeepness * uSpot.z / uSize * 2., (far + near) / (far - near) * d - 2. * far * near / (far - near), d); }`;
  const DEEP = /* glsl */ `in vec3 vPos, vNor; out vec4 o; void main() { float l = length(vNor); o = vec4(vPos.z, l > 1e-6 ? vNor.xy / l : vec2(0), 1.); }`;
  // Ombre portée (on remonte vers la lampe dans la carte des profondeurs) et occlusion entre pièces, à demi-taille.
  const SHADE = /* glsl */ `uniform sampler2D uDeep; uniform vec3 uSun; uniform float uDeepness, uReach, uFloor, uLong; out vec4 o;
vec3 spot(vec2 u) { vec4 d = textureLod(uDeep, u, 0.); float z = d.a > .5 ? d.r / d.a : uFloor; return vec3((u * uRes - uSpot.xy) / uSpot.z * (uDeepness - z) / uDeepness, z); }
void main() { vec2 u = gl_FragCoord.xy / uRes; vec4 d = textureLod(uDeep, u, 0.); vec3 p = spot(u); if (d.a < .01 && uFloor > -.1 && uDeepness < 20. && (dot(p.xy, p.xy) < .62 || dot(p.xy, p.xy) > 3.2)) { o = vec4(1, 1, p.z, 1); return; } vec3 n = d.a > .5 ? vec3(d.gb, sqrt(max(.02, 1. - dot(d.gb, d.gb)))) : vec3(0, 0, 1); n = normalize(n);
  float k = uDeepness / (uDeepness - p.z) * uSpot.z, grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), a = grain * TAU, dark = 0., total = 0.;
  for (int i = 0; i < 10; i++) { float r = (float(i) + .5 + (grain - .5) * .8) / 10.; r = r * r * uReach + .012; vec3 s = spot(u + vec2(cos(a), sin(a)) * r * k / uRes) - p; a += 2.39996; float l = length(s); dark += clamp(dot(n, s) / l - .10, 0., 1.) * smoothstep(uReach * 2.6, uReach * .5, l); }
  float ao = clamp(1. - dark / 10. * 2.4, 0., 1.);
  float lit = 1.; vec3 q = p + n * .006; float side = length(uSun.xy);
  for (int i = 0; i < 12; i++) { float t = (float(i) + .35 + .65 * grain) / 12.; t = t * t * uLong; vec3 at = q + uSun * t; vec2 v = (uSpot.xy + at.xy * uDeepness / (uDeepness - at.z) * uSpot.z) / uRes; float over = spot(v).z - at.z; if (over > 0. && over < .9 + t * 2.) lit = min(lit, 1. - smoothstep(0., .022 + t * .16, over)); }
  o = vec4(ao, lit, p.z, 1.); }`;
  const LOOK = /* glsl */ `
in vec3 vPos, vNor; in vec2 vUv, vEdge; in vec4 vMore; flat in vec4 vInfo, vLife; out vec4 o;
uniform sampler2D uShade, uRelief, uGrain, uMarks; uniform vec3 uSun, uGlow; uniform vec4 uLamp; uniform float uDeepness, uFine; // uLamp : lampe, studio, contre-jour, lumière des joints
// Le studio de photo : une grande boîte au-dessus, une bande à droite, un sol sombre. Plus la matière est mate, plus les bords fondent.
float panel(vec3 d, vec3 to, vec3 x, vec2 half_, float soft) { float k = dot(d, to); if (k < .02) return 0.; vec3 y = cross(to, x); vec2 q = abs(vec2(dot(d, x), dot(d, y)) / k) - half_; float s = .02 + soft; return smoothstep(s, -s, q.x) * smoothstep(s, -s, q.y); }
vec3 room(vec3 d, float rough) { float s = rough * rough * 1.7 + rough * .10, up = d.y * .5 + .5;
  vec3 c = mix(vec3(.022, .026, .034), vec3(.46, .49, .54), pow(smoothstep(-.75, 1.05, d.y * .80 - d.x * .42 + d.z * .30), 1.7));
  c += vec3(.16, .17, .19) * smoothstep(.30, -.05, abs(d.x * .8 + d.y * .6 - .16)) * smoothstep(.5, 1., d.z); // une rampe de face, pour que deux plans voisins se distinguent
  float key = panel(d, normalize(vec3(-.42, .62, .66)), normalize(vec3(.84, .54, 0.)), vec2(1.05, .26), s) / (1. + s * 2.2), strip = panel(d, normalize(vec3(.86, -.10, .42)), normalize(vec3(.1, 1., 0.)), vec2(1.7, .10), s) / (1. + s * 5.), low = panel(d, normalize(vec3(-.55, -.72, .38)), normalize(vec3(.8, -.6, 0.)), vec2(1.2, .05), s) / (1. + s * 7.);
  return c * uLamp.y + vec3(1.9, 1.84, 1.74) * key * uLamp.x + vec3(1.25, 1.45, 1.75) * strip * uLamp.z + vec3(.75, .85, 1.0) * low * uLamp.z; }
// La couleur d'un titane anodisé : une couche d'oxyde si fine que la lumière y interfère. thick : trajet, en nanomètres.
vec3 film(float thick) { vec3 a = 3.14159 * (thick / vec3(640., 535., 455.) - .5); a = cos(a); return vec3(1.) - vec3(.93, .90, .92) * a * a; }
float ggx(float nh, float r) { float a = r * r, q = nh * nh * (a * a - 1.) + 1.; return a * a / (3.14159 * q * q); }
void main() {
  float mat = vInfo.y, seed = vInfo.z, code = vInfo.w + .5, what = mod(floor(code), 32.) - 1., sign_ = floor(code / 32.) - 1.; vec3 n0 = normalize(vNor), n = n0, eye = normalize(vPos - vec3(0, 0, uDeepness));
  if (!gl_FrontFacing && dot(n, eye) > 0.) n = n0 = -n0;
  vec3 sh = vec3(0); { vec2 e = 1. / vec2(textureSize(uShade, 0)), u = gl_FragCoord.xy / uRes; float all_ = 0.; for (int i = 0; i < 4; i++) { vec4 s = textureLod(uShade, u + vec2(i < 2 ? -1. : 1., (i & 1) == 0 ? -1. : 1.) * e, 0.); float w = 1. / (.006 + abs(s.b - vPos.z)); sh += s.rgb * w; all_ += w; } sh /= all_; }
  float ao = sh.r, lit = sh.g;
  // Le repère de la surface, tiré du dessin de la plaque.
  vec3 px = dFdx(vPos), py = dFdy(vPos); vec2 ux = dFdx(vUv), uy = dFdy(vUv); vec3 T = px * uy.y - py * ux.y, B = py * ux.x - px * uy.x; T -= n * dot(n, T); B -= n * dot(n, B); float tl = length(T), bl = length(B); T = tl > 1e-9 ? T / tl : vec3(1, 0, 0); B = bl > 1e-9 ? B / bl : cross(n, T);
  vec4 g = texture(uGrain, vUv * .9 + seed * vec2(3.1, 7.7)), g2 = texture(uGrain, vUv.yx * 2.7 + seed * 5.3);
  float cavity = 1., pit = 0.;
  if (what >= 0. && n0.z > .0 ) { vec2 q = vMore.xy; vec2 dx = dFdx(q) * vec2(.25, .5), dy = dFdy(q) * vec2(.25, .5); if (max(abs(q.x - .5), abs(q.y - .5)) < .497) { vec4 r = textureGrad(uRelief, (vec2(mod(what, 4.), floor(what / 4.)) + q) / vec2(4., 2.), dx, dy); vec2 qx = dFdx(vMore.xy), qy = dFdy(vMore.xy); vec3 A = px * qy.y - py * qx.y, C = py * qx.x - px * qy.x; vec2 s = (r.rg - .5) * 2.; float al = length(A), cl = length(C); if (al > 1e-12 && cl > 1e-12) n = normalize(n + (A / al * s.x + C / cl * s.y) * 1.15); cavity = r.b; pit = r.a; } }
  vec3 f0 = vec3(.5), body = vec3(0); float rough = .35, stretch = 0.; vec3 light = vec3(0), way = T;
  float edge = abs(vEdge.x), worn = smoothstep(.62, .0, edge + (g2.a - .5) * .9) * smoothstep(.35, .62, g.g + .12);
  vec3 tintHue = uTint.rgb / max(luma(uTint.rgb), .04); float gray = 1. - smoothstep(.0, .25, max(uTint.r, max(uTint.g, uTint.b)) - min(uTint.r, min(uTint.g, uTint.b)));
  if (mat < .5 || mat > 6.5 && mat < 7.5) { // titane microbillé, puis brossé ; « clair » : une céramique ivoire à peine satinée
    float tone = vLife.y + (seed - .5) * .16;
    if (mat < .5) { f0 = mix(vec3(.42, .425, .44), vec3(.47, .465, .46), g.g) * max(.2, .74 + tone); rough = .29 + .07 * (g.g - .5) + .14 * (g.r - .5); stretch = .6; n = normalize(n + B * (g.r - .5) * .05 + (T * (g2.a - .5) + B * (g.a - .5)) * .035); f0 *= .86 + .28 * g.r; }
    else { f0 = vec3(.045); body = mix(vec3(.56, .55, .53), vec3(.62, .60, .575), g.g) * (.92 + .3 * tone); rough = .30 + .12 * (g.g - .5); n = normalize(n + (T * (g2.a - .5) + B * (g.a - .5)) * .03); body = mix(body, body * mix(vec3(1), min(tintHue, vec3(1.6)), .10), uTint.a); }
    f0 = mix(f0, vec3(.52, .52, .53), worn * .75); body *= 1. - worn * .8; rough = mix(rough, .22, worn * .6); f0 *= 1. - g.b * .25; rough += g.b * .10;
  } else if (mat < 1.5) { // carbone sergé 2/2 sous vernis
    vec2 q = vUv * 44.; vec2 i = floor(q), f = fract(q); float over = step(1.5, mod(i.x + i.y, 4.)); float fade = smoothstep(.75, .25, max(length(dFdx(q)), length(dFdy(q))));
    vec2 l = over > .5 ? f : f.yx; float hump = (l.y - .5) * 2.; vec3 across = over > .5 ? B : T; way = over > .5 ? T : B; vec3 m = normalize(n + across * hump * .55 * fade); vec3 c = vec3(0); for (int k = 0; k < 2; k++) c += room(reflect(eye, normalize(m + across * (float(k) - .5) * .56)), .45); c *= .5;
    body = vec3(0); light += c * mix(vec3(.085, .088, .096), vec3(.05, .052, .058), 1. - over * fade) * (1. - .5 * pow(abs(hump), 4.) * fade) * ao * cavity * 1.25; f0 = vec3(.045); rough = .10 + .05 * g.g; stretch = 0.;
  } else if (mat < 2.5) { // titane anodisé
    float hot = clamp(vEdge.y + (g.g - .5) * .16, 0., 1.), thick = mix(150., 350., hot); float c = clamp(dot(-eye, n), 0., 1.); thick *= sqrt(1. - (1. - c * c) / 5.) * 1.03; f0 = mix(vec3(.27, .275, .29) * (1. + vLife.y), film(thick) * .74 + .04, smoothstep(.0, .22, hot)); f0 = mix(f0, mix(tintHue, vec3(1), .25) * .40 * (.55 + .45 * luma(f0)), uTint.a * .8); rough = .20 + .10 * (g.r - .5); stretch = .5; n = normalize(n + B * (g.r - .5) * .05); f0 *= .88 + .24 * g.r; f0 = mix(f0, vec3(.5), worn * .25);
  } else if (mat < 3.5) { f0 = vec3(.60, .615, .63); rough = .115 + .05 * g.g; stretch = 0.; // chrome
  } else if (mat < 4.5) { f0 = vec3(.082, .086, .094) * (.8 + .4 * g.g); rough = .40 + .12 * (g.r - .5); stretch = .3; f0 = mix(f0, vec3(.26), worn * .55); n = normalize(n + (T * (g2.a - .5) + B * (g.a - .5)) * .05); // acier bruni
  } else if (mat < 5.5) { // gaine tressée
    vec2 q = vec2(vUv.x * 1.15, vUv.y * 10.); float a = q.x + q.y, b = q.x - q.y; float fa = fract(a) - .5, fb = fract(b) - .5, over = step(.5, fract((floor(a) + floor(b)) * .5)); float fade = smoothstep(.9, .3, length(fwidth(vUv.x))); float h = over > .5 ? fa : fb; n = normalize(n + (T + B * (over > .5 ? 1. : -1.)) * h * 1.1 * fade); body = vec3(.020, .021, .024) * (1.1 - abs(h) * 1.3 * fade); f0 = vec3(.075); rough = .38;
  } else if (mat < 6.5) { light += uGlow * (1.6 + 4. * vLife.x) * uLamp.w; f0 = vec3(.04); rough = .2;
  } else { body = vec3(.010, .0105, .012); f0 = vec3(.03); rough = .55; } // joint de caoutchouc
  if (sign_ >= 0. && n0.z > .3) { vec2 q = vMore.zw; if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) { vec2 dx = dFdx(q) * vec2(.25, .125), dy = dFdy(q) * vec2(.25, .125); float ink = textureGrad(uMarks, vec2(mod(sign_, 4.) + q.x, 8. - (floor(sign_ / 4.) + 1. - q.y)) / vec2(4., 8.), dx, dy).a; ink *= smoothstep(.20, .42, g2.a * .5 + g.g * .6) * (1. - g.b); bool pale = mat > 6.5; vec3 paint = pale ? vec3(.05) : vec3(.50, .51, .52); body = mix(body, paint, ink * .85); f0 = mix(f0, vec3(.04), ink * .85); rough = mix(rough, .45, ink); } }
  // Le fond d'un creux est sombre et mat.
  f0 *= mix(1., .45, pit * .8); body *= mix(1., .5, pit); rough = clamp(mix(rough, .5, pit * .5), .06, .9);
  float nv = clamp(dot(-eye, n), .02, 1.); vec3 r = reflect(eye, n), across = normalize(cross(n, way) + 1e-5), sky = vec3(0);
  if (stretch > 0.) { for (int i = 0; i < 2; i++) sky += room(reflect(eye, normalize(n + across * (float(i) - .5) * stretch * .36)), rough + .03); sky *= .5; } else sky = room(r, rough);
  vec3 F = f0 + (max(vec3(1. - rough), f0) - f0) * pow(1. - nv, 5.); float shut = clamp(ao * ao * 1.05, 0., 1.) * cavity * cavity;
  float reflectShut = mix(shut, 1., 0.) * mix(.55, 1., lit);
  vec3 c = sky * F * reflectShut + body * (vec3(.20, .21, .235) * uLamp.y * (.6 + .4 * n.y)) * ao * cavity;
  vec3 h = normalize(uSun - eye); float nl = max(dot(n, uSun), 0.), nh = max(dot(n, h), 0.); vec3 sun = vec3(3.1, 2.95, 2.75) * uLamp.x * nl * lit;
  c += sun * (body * .32 + F * min(ggx(nh, max(rough, .16)) / max(4. * nv * max(nl, .1), .12) * nl * .55, 6.)) * mix(cavity, 1., .3);
  vec3 back = normalize(vec3(.80, -.38, .30)); float nb = max(dot(n, back), 0.); c += vec3(.75, 1., 1.5) * uLamp.z * nb * (body * .4 + F * min(ggx(max(dot(n, normalize(back - eye)), 0.), max(rough, .2)) * .35, 3.)) * ao;
  // La lumière des joints remonte sur les flancs et les chanfreins : plus on est au fond, plus elle est forte.
  float foot = clamp(-vEdge.x, 0., 1.); vec3 leak = uGlow * uLamp.w * vLife.x; c += leak * (F + body * .6 + .02) * (foot * foot * 3.2 + (1. - ao) * (1. - ao) * .9 * (1. - abs(n0.z) * .7));
  c += light; c *= vLife.z; float all_ = c.r + c.g + c.b; o = all_ >= 0. && all_ < 1e3 ? vec4(c, 1.) : vec4(0, 0, 0, 1); }`;
  // Une scène : ses pièces, son squelette, et tout ce qu'il faut pour l'éclairer.
  function stage(G) {
    const { gl } = G;
    const relief = baked(G, RELIEF, 2048, 1024, gl.CLAMP_TO_EDGE), grain = baked(G, GRAIN, 512, 512, gl.REPEAT), sheet = G.picture(marks());
    const shade = G.raw(SHADE);
    let rig = null, data = null, nodes = 0, arrays = null, deep = null, half = null, full = null, key = "";
    const lazy = () => arrays;
    const under = G.mesh(VERTEX, DEEP, lazy, { solid: true }), look = G.mesh(VERTEX, LOOK, lazy, { solid: true });
    return {
      // Par étapes, comme la construction des pièces : voir « work ».
      *load(bench_, count) {
        arrays = yield* bench_.arrays(); nodes = count; data = new Float32Array(count * 12);
        rig = { tex: gl.createTexture() };
        gl.bindTexture(gl.TEXTURE_2D, rig.tex);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 3, count);
        for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST);
      },
      // Pose une articulation. glow : lumière des joints ; tone : plus clair ou plus sombre ; dim : 0 noir, 1 normal.
      set(n, { q, p, k }, glow = 0.35, tone = 0, dim = 1) { data.set([q[0], q[1], q[2], q[3], p[0], p[1], p[2], k, glow, tone, dim, 0], n * 12); },
      draw(s, { view = [0, 0, 0, 1], shift = [0, 0, 0], sun = [-0.46, 0.60, 0.655], lamp = [1, 1, 1, 1], glow, reach = 0.28, floor = -0.06, long = 0.9, deepness = 9, spot, rest = 1100 }) {
        const now = `${s.w} ${s.h}`;
        if (now !== key) { key = now; for (const t of [deep, half, full]) G.free(t); const part = max(2, s.w / rest); [deep, half] = [0, 1].map(() => G.target(Math.ceil(s.w / part), Math.ceil(s.h / part))); full = G.target(s.w, s.h); }
        relief.fill(s.base({})); grain.fill(s.base({}));
        gl.bindTexture(gl.TEXTURE_2D, rig.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 3, nodes, gl.RGBA, gl.FLOAT, data);
        const l = hypot(...sun), uSun = sun.map((v) => v / l), base = s.base({ uRig: rig, uSize: [s.w, s.h], uView: view, uShift: shift, uDeepness: deepness, uSun }, spot);
        const [x, y, r] = base.uSpot, small = [x * half.w / s.w, y * half.h / s.h, r * half.w / s.w];
        under({ ...base, uSize: [half.w, half.h], uSpot: small }, deep);
        shade({ ...base, uDeep: deep, uSpot: small, uReach: reach, uFloor: floor, uLong: long }, half);
        look({ ...base, uShade: half, uRelief: relief, uGrain: grain, uMarks: sheet, uLamp: lamp, uGlow: glow }, full);
        return { image: full, shade: half, deep };
      },
    };
  }
  // La lumière des joints : une seule couleur. Une couleur choisie la remplace ; un gris reste un gris.
  const glow = ([r, g, b, a]) => { if (!a) return [1.0, 0.30, 0.055]; const m = max(r, g, b, 0.02); return [r, g, b].map((v) => 0.06 + 0.94 * v / m); };
  I42.signature.armure = { Q, on, pose, hinge, REST, shape, round, inset, middle, polar, arc, bench, cell, stage, M, glow, RAD };
})();
