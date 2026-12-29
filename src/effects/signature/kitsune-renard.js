// Kitsune : le renard. Un squelette (bassin, épaules, tête, quatre pattes) mis en pose, puis habillé de tubes. Unité : la hauteur au garrot ; x vers l'avant, y vers le haut.
(() => {
  const K = globalThis.I42.signature.kitsune, { V } = K;
  const DEG = Math.PI / 180;
  // Un cycle de galop, en huit temps : angle de chaque os depuis la verticale, positif vers l'avant [haut, avant-bras, canon, doigts].
  // 0 : ramassé en l'air ; 2 : poussée des postérieurs ; 4 : allongé en l'air ; 6 : appui des antérieurs.
  const FORE = [[-44, -8, -104, -120], [-20, 40, -74, -96], [14, 74, -8, -24], [34, 84, 40, 40], [32, 70, 60, 66], [6, 30, 34, 78], [-26, -2, 12, 86], [-46, -34, -40, 6]];
  const HIND = [[66, -14, 44, 78], [58, -20, 24, 88], [32, -36, 6, 88], [0, -48, -26, 40], [-26, -58, -60, -62], [-12, -88, -86, -104], [24, -88, -44, -70], [58, -58, 18, 10]];
  // Le bond : les antérieurs repliés sous le poitrail, les postérieurs qui poussent, puis se ramassent sous le ventre.
  const LEAP = { fore: [[34, 98, 10, -34], [22, 84, -14, -56]], push: [[-26, -52, -50, -40], [-14, -62, -44, -46]], fold: [[44, -76, 14, -30], [30, -84, -2, -44]] };
  const at = (keys, phase) => { const x = (((phase % 1) + 1) % 1) * 8, i = Math.floor(x), t = x - i, k = (n) => keys[(i + n + 8) % 8]; return k(0).map((_, j) => { const [a, b, c, d] = [k(-1)[j], k(0)[j], k(1)[j], k(2)[j]]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }); };

  // ---------- Les poses ----------
  function gallop(phase) {
    const f = Math.cos(2 * Math.PI * phase), g = Math.sin(2 * Math.PI * phase); // f : 1 ramassé, -1 allongé
    return {
      hip: [-0.350 + 0.045 * f, 0.86 + 0.018 * f - 0.02 * g], chest: [0.325 - 0.030 * f, 0.84 + 0.02 * g - 0.01 * f], arch: 0.012 + 0.036 * f, rump: -16 - 14 * f, // rump : pente de la croupe
      neck: 21 + 4 * f + 6 * g, reach: 0.25 - 0.015 * f, head: -11 - 3 * f - 4 * g, yaw: 0, tilt: 0, ears: -46 - 7 * g, spread: 1,
      legs: [at(FORE, phase + 0.02), at(FORE, phase - 0.10), at(HIND, phase + 0.055), at(HIND, phase - 0.055)],
    };
  }
  const blend = (a, b, k) => (typeof a === "number" ? a + (b - a) * k : Array.isArray(a) ? a.map((v, i) => blend(v, b[i], k)) : Object.fromEntries(Object.keys(a).map((n) => [n, blend(a[n], b[n], k)])));
  // Du galop au bond : k de 0 (il court) à 1 (il se pose).
  function bound(phase, k) {
    const e = (a, b) => { const x = Math.max(0, Math.min(1, (k - a) / (b - a))); return x * x * (3 - 2 * x); }, run = gallop(phase), hind = blend(LEAP.push, LEAP.fold, e(0.22, 0.75));
    const air = { ...run, hip: [-0.335, 0.85], chest: [0.315, 0.85], arch: 0.02 + 0.05 * e(0.2, 0.8), rump: -14 - 16 * e(0.2, 0.8), neck: 30, reach: 0.235, head: -20, legs: [...LEAP.fore, ...hind] };
    return blend(run, air, e(0, 0.24));
  }
  const LONG = { fore: [0.20, 0.250, 0.110, 0.078], hind: [0.25, 0.265, 0.19, 0.086] };
  // Les os d'une patte, puis son enveloppe : [avant, arrière, côté] à chaque articulation.
  function leg(from, angles, long, z0, z1, wraps) {
    const p = [[from[0], from[1]]];
    angles.forEach((a, i) => { const [x, y] = p[i]; p.push([x + Math.sin(a * DEG) * long[i], y - Math.cos(a * DEG) * long[i]]); });
    const j = (i, k = 0) => { const a = p[i], b = p[Math.min(4, i + 1)], t = (i + k) / 4; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, z0 + (z1 - z0) * Math.min(1, t * 1.6)]; };
    return wraps.map(([i, k, ...r]) => [...j(i, k), ...r]);
  }
  const WRAP = {
    fore: [[0, -0.35, 0.050, 0.050, 0.035], [0, 0.1, 0.098, 0.105, 0.058], [0, 0.6, 0.080, 0.088, 0.052], [1, 0, 0.056, 0.062, 0.042], [1, 0.45, 0.038, 0.037, 0.031], [1, 0.9, 0.027, 0.026, 0.024], [2, 0.1, 0.027, 0.026, 0.024], [2, 0.7, 0.021, 0.022, 0.021], [3, 0, 0.027, 0.024, 0.026], [3, 0.55, 0.030, 0.015, 0.036], [3, 0.88, 0.021, 0.010, 0.033], [4, 0, 0.007, 0.005, 0.018]],
    hind: [[0, -0.40, 0.060, 0.060, 0.045], [0, 0.05, 0.130, 0.120, 0.070], [0, 0.55, 0.112, 0.108, 0.066], [1, 0, 0.070, 0.085, 0.050], [1, 0.45, 0.043, 0.052, 0.034], [1, 0.9, 0.025, 0.030, 0.023], [2, 0.08, 0.022, 0.030, 0.021], [2, 0.6, 0.020, 0.021, 0.019], [3, 0, 0.026, 0.023, 0.026], [3, 0.55, 0.029, 0.015, 0.036], [3, 0.88, 0.021, 0.010, 0.033], [4, 0, 0.007, 0.005, 0.018]],
  };
  // De la nuque au bout du nez : [avancée, hauteur de l'axe, dessus, dessous, côté].
  const BIG = 1.12; // la tête, un rien plus grande que nature : le visage se lit de loin
  const HEAD = [[-0.075, -0.020, 0.050, 0.070, 0.074], [0.00, -0.004, 0.088, 0.108, 0.124], [0.075, 0.000, 0.098, 0.118, 0.160], [0.145, -0.004, 0.086, 0.104, 0.130], [0.200, -0.016, 0.064, 0.080, 0.080], [0.248, -0.030, 0.046, 0.058, 0.050], [0.305, -0.044, 0.035, 0.043, 0.036], [0.362, -0.053, 0.027, 0.030, 0.027], [0.392, -0.054, 0.021, 0.018, 0.020], [0.404, -0.052, 0.0006, 0.0006, 0.0006]];

  // La tête et les oreilles, dans leur propre repère : tangage, lacet, roulis.
  function skull(rig, nape, pose, place) {
    const h = pose.head * DEG, y = (pose.yaw ?? 0) * DEG, w = (pose.tilt ?? 0) * DEG, F = [Math.cos(h) * Math.cos(y), Math.sin(h), Math.cos(h) * Math.sin(y)], S0 = V.unit(V.cross(F, [0, 1, 0])), U0 = V.cross(S0, F);
    const S = V.add(V.add([0, 0, 0], S0, Math.cos(w)), U0, Math.sin(w)), U = V.cross(S, F), O = [nape[0], nape[1], nape[2] ?? 0];
    const local = (x, u, s) => V.add(V.add(V.add(O, F, x), U, u), S, s);
    rig.tube(1, HEAD.map(([x, u, ...rest]) => [...local(x * BIG, u * BIG, 0), ...rest.map((e) => e * BIG)]), S, place);
    for (const k of [-1, 1]) { // oreilles : larges, fines, tournées vers l'avant, couchées par la vitesse
      const e = (pose.ears + (pose.twitch?.[k > 0 ? 1 : 0] ?? 0)) * DEG, up = (v, out) => { const a = 0.040 + v * Math.sin(e), b = 0.066 + v * Math.cos(e); return [...local(a, b, k * (0.078 + out * v)), 0]; };
      const line = [[-0.03, 0.30], [0.05, 0.34], [0.12, 0.34], [0.19, 0.30], [0.275, 0.22]].map(([v, out], i) => [...up(v, out).slice(0, 3), ...[[0.040, 0.034, 0.066], [0.032, 0.024, 0.080], [0.022, 0.014, 0.064], [0.013, 0.007, 0.038], [0.002, 0.002, 0.003]][i]]);
      const face = V.unit(V.add(V.add([0, 0, 0], F, Math.cos(e) * 0.9), S, k * 0.42)), axis = V.unit(V.sub(line[3], line[0])); // le pavillon regarde devant et dehors
      rig.tube(k > 0 ? 3 : 2, line, V.unit(V.cross(axis, face)), place);
    }
    return local;
  }

  // Pose, puis tubes. place : { at(point) → pixels, turn(direction), scale }.
  function dress(rig, pose, place) {
    const { hip, chest, legs } = pose, r = pose.rump * DEG, n = pose.neck * DEG, side = [0, 0, 1], mid = (k) => [hip[0] + (chest[0] - hip[0]) * k, hip[1] + (chest[1] - hip[1]) * k + pose.arch * Math.sin(k * Math.PI)];
    const tail = [hip[0] - 0.20 * Math.cos(r), hip[1] + 0.045 - 0.20 * Math.sin(-r) * 0.8], withers = [chest[0] + 0.10, chest[1] + 0.03], nape = [withers[0] + Math.cos(n) * pose.reach, withers[1] + 0.02 + Math.sin(n) * pose.reach], half = (k) => [withers[0] + (nape[0] - withers[0]) * k, withers[1] + (nape[1] - withers[1]) * k - 0.02 * Math.sin(k * Math.PI)];
    rig.tube(0, [[...tail, 0, 0.040, 0.045, 0.040], [hip[0] - 0.12, hip[1] + 0.02 - 0.05 * Math.sin(-r), 0, 0.092, 0.110, 0.088], [...hip, 0, 0.122, 0.155, 0.120], [...mid(0.30), 0, 0.108, 0.098, 0.108], [...mid(0.55), 0, 0.112, 0.130, 0.126], [...mid(0.80), 0, 0.122, 0.200, 0.138], [...chest, 0, 0.128, 0.228, 0.142], [...withers, 0, 0.128, 0.222, 0.140], [...half(0.45), 0, 0.122, 0.190, 0.140], [...half(0.80), 0, 0.106, 0.150, 0.130], [...nape, 0, 0.084, 0.110, 0.105]], side, place);
    const local = skull(rig, nape, pose, place);
    const z = 0.062;
    const shoulder = [chest[0] + 0.045, chest[1] - 0.085], hipJoint = [hip[0] - 0.005, hip[1] - 0.045];
    rig.tube(4, leg(shoulder, legs[0], LONG.fore, z, 0.055, WRAP.fore), side, place); rig.tube(5, leg(shoulder, legs[1], LONG.fore, -z, -0.055, WRAP.fore), side, place);
    rig.tube(6, leg(hipJoint, legs[2], LONG.hind, z, 0.060, WRAP.hind), side, place); rig.tube(7, leg(hipJoint, legs[3], LONG.hind, -z, -0.060, WRAP.hind), side, place);
    return { tail: [...tail, 0], back: [-Math.cos(r), Math.sin(r), 0], head: local(0.1, 0, 0) };
  }

  // ---------- La couronne : neuf queues parties d'un même point, ouvertes autour de la photo (en rayons de photo) ----------
  // [angle d'arrivée, distance au milieu, distance au bout, épaisseur, enroulement de la pointe] ; en degrés : trois queues montent à gauche, cinq à droite, une passe derrière la photo.
  const ROOT = -113, AWAY = 1.24, CROWN = [
    [-296, 1.17, 1.38, 0.200, 0.55], [ 70, 1.17, 1.40, 0.205, -1.15], [-250, 1.25, 1.56, 0.225, 0.95], [ 34, 1.25, 1.50, 0.225, -0.95], [-210, 1.31, 1.62, 0.220, 1.0],
    [4, 1.31, 1.62, 0.215, 0.9], [-29, 1.36, 1.62, 0.200, 1.0], [-60, 1.40, 1.60, 0.165, 1.2], [88, 0.30, 1.66, 0.235, -0.75]];
  const CROWN_ORDER = [8, 1, 0, 3, 2, 5, 4, 6, 7], POINTS = 16; // de la plus lointaine à la plus proche
  const brushShape = (u) => Math.min(1, 0.17 + 1.40 * u ** 1.25) * Math.pow(Math.max(0, 1 - u ** 3.2), 0.95); // mince à l'attache, pleine aux deux tiers, en pointe
  const root = [Math.cos(ROOT * DEG) * AWAY, Math.sin(ROOT * DEG) * AWAY];
  // grow : la part déjà déployée ; whip : le coup de fouet de l'arrivée.
  function crown(i, t, look = { x: 0, y: 0 }, grow = 1, whip = 0) {
    const [end, mid, tip, fat, curl] = CROWN[i], a0 = ROOT * DEG, base = [], out = [];
    for (let k = 0; k < POINTS; k++) {
      const u = k / (POINTS - 1), late = Math.max(0, (u - 0.45) / 0.55);
      if (i === 8) base.push([root[0] * 0.66 * (1 - u) + 0.44 * u + 0.16 * Math.sin(u * 3.1), root[1] * 0.66 + (tip - root[1] * 0.66) * u]); // toute son attache est derrière la photo
      else { const go = 1 - (1 - u) ** 1.45, a = a0 + (end * DEG - a0) * (0.30 * u + 0.70 * go), d = AWAY + (mid - AWAY) * Math.min(1, u * 2.6) ** 0.8 + (tip - mid) * late ** 1.6; base.push([Math.cos(a) * d, Math.sin(a) * d]); }
    }
    // Le mouvement : chaque tronçon tourne avec du retard sur le précédent, la vague court jusqu'à la pointe.
    if (grow < 1) { const full = base.map((p) => p); base.forEach((_, k) => { const at = (k / (POINTS - 1)) * grow * (POINTS - 1), n = Math.min(POINTS - 2, Math.floor(at)); base[k] = [0, 1].map((e) => full[n][e] + (full[n + 1][e] - full[n][e]) * (at - n)); }); }
    let [x, y] = base[0];
    for (let k = 0; k < POINTS; k++) {
      const u = k / (POINTS - 1), late = Math.max(0, (u - 0.5) / 0.5), r = fat * brushShape(u) * grow ** 0.6;
      out.push([x + look.x * 0.05 * u, y + look.y * 0.05 * u, (i === 8 ? -0.5 : 0.10 * Math.sin(u * 5 + i)) * u, r, r, r]);
      if (k === POINTS - 1) break;
      const turn = curl * late ** 1.5 * (1 + 0.22 * Math.sin(t * 0.9 + i * 1.7)) + u ** 1.2 * (0.17 * Math.sin(t * 0.85 - u * 3.6 + i * 2.1) + 0.09 * Math.sin(t * 1.6 - u * 6.2 + i * 4.3)) + whip * u * Math.sin(3.4 * u - 1.2 + i), dx = base[k + 1][0] - base[k][0], dy = base[k + 1][1] - base[k][1], c = Math.cos(turn), d = Math.sin(turn);
      x += dx * c - dy * d; y += dx * d + dy * c;
    }
    return out;
  }
  // Le cordon vermillon noué sous sa gorge : deux boucles, deux brins, et le tour de nœud. at(u, v) : u vers le bas, v vers le côté.
  function cord(t, at) {
    const w = 0.0125, lines = [], sway = (k) => 0.02 * Math.sin(t * 1.1 + k * 2);
    for (const k of [-1, 1]) lines.push([[0, 0], [-0.015, 0.06], [0.005, 0.135], [0.055, 0.155], [0.085, 0.115], [0.05, 0.05], [0.01, 0]].map(([u, v]) => [...at(u + sway(k) * v * 3, v * k, 0.02), w, w, w]));
    for (const k of [-1, 1]) lines.push(Array.from({ length: 6 }, (_, i) => { const u = i / 5; return [...at(0.01 + (0.24 + 0.04 * k) * u, k * 0.045 * u + sway(k) * u * 1.6 + 0.016 * Math.sin(u * 5 + k), 0.03), w, w, w]; }));
    lines.push([-1, -0.5, 0, 0.5, 1].map((v) => [...at(-0.005 + 0.010 * v * v, v * 0.034, 0.05 - 0.03 * v * v), w * 1.7, w * 1.7, w * 1.7]));
    return lines;
  }
  // Le renard qui dort au pied de la couronne, le museau sur ses queues : la tête et une bavette de poils. Il entrouvre un œil, une oreille frémit.
  function sleeper(rig, place, t, look) {
    const twitch = (k) => 16 * Math.max(0, Math.sin(t * 0.9 + k * 2.6)) ** 24 * Math.sin(t * 34), breath = 0.006 * Math.sin(t * 1.3);
    const local = skull(rig, [0, breath, 0], { head: -14 + 5 * look.y + 1.2 * Math.sin(t * 0.65), yaw: 62 - 16 * look.x, tilt: 9 + 1.5 * Math.sin(t * 0.43), ears: -20, twitch: [twitch(0), twitch(1)] }, place), n = local(0.0, -0.02, 0), c = local(0.05, -0.12, 0);
    rig.tube(0, [[c[0] + 0.05, c[1] - 0.40, c[2] - 0.10, 0.010, 0.010, 0.010], [c[0] + 0.01, c[1] - 0.29, c[2] - 0.08, 0.070, 0.070, 0.080], [c[0] - 0.01, c[1] - 0.15, c[2] - 0.05, 0.122, 0.122, 0.130], [...n, 0.110, 0.110, 0.120]], [0, 0, 1], place);
    const [gx, gy, gz] = local(0.02, -0.255, 0); cord(t, (u, v, z) => [gx + v * 0.82 + 0.02, gy - u * 0.82, gz + 0.10 + z]).forEach((line, i) => rig.tube(K.CORD + i, line, null, place));
  }
  // Les queues d'un renard qui court : chaque tronçon garde la direction qu'avait la course un instant plus tôt, s'ouvre en éventail et ondule.
  const spinBy = ([x, y, z], a) => { const c = Math.cos(a), d = Math.sin(a); return [x * c - y * d, x * d + y * c, z]; };
  function stream(rig, { from, back, trail, size, long, phase, open = 1 }) {
    for (let j = 0; j < 9; j++) {
      const f = (j - 4) / 4, step = (long * size * (1 - 0.10 * Math.abs(f))) / (POINTS - 1), line = []; let p = [from[0], from[1], from[2] + f * size * 0.02];
      for (let k = 0; k < POINTS; k++) {
        const u = k / (POINTS - 1), r = 0.185 * size * Math.max(brushShape(u), 0.34 * (1 - u * 3)) * Math.min(1, long); line.push([...p, r, r, r]);
        const way = V.unit(V.mix(back, trail(u), Math.min(1, u * 2.6))), a = f * 0.74 * open * Math.min(1, 0.25 + u * 2.4) * (1 - 0.62 * u) + (0.10 + 0.42 * u) * Math.sin(phase * 2 * Math.PI - u * 4.4 + j * 1.15) * Math.min(1, u * 3);
        const d = V.unit(V.add(spinBy(way, a), [0, 0, Math.sin(j * 2.4) * 0.35 * u]));
        p = V.add(p, d, step);
      }
      rig.tube(K.TAIL + j, line, null);
    }
  }
  Object.assign(K, { stream, sleeper, gallop, bound, dress, crown, cord, CROWN_ORDER, POINTS, brushShape });
})();
