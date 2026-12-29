// Signature « Exo-armour » : la bannière. La coque de l'armure vue de tout près, en biais : trois volets d'aérofrein se lèvent sur leurs vérins,
// l'un après l'autre, et laissent voir la mécanique éclairée dessous. À gauche, la coque file dans l'ombre, sous le texte.
(() => {
  const I42 = globalThis.I42;
  const { Q, on, hinge, REST, bench, cell, stage, M, glow } = I42.signature.armure;
  const FLAPS = 3, WIDE = 1.50, DEEP = 1.18, BAY = [-1.68, 1.68, -1.98, 1.98]; // largeur (moitié) et profondeur d'un volet, et la baie qui les porte
  const roll = (n) => { const x = Math.sin(n * 57.3 + 8.1) * 43758.5453; return x - Math.floor(x); };
  const low = (i) => 1.78 - (i + 1) * DEEP - 0.0; // le bord libre de chaque volet ; sa charnière est DEEP plus haut

  function build() {
    const b = bench(), list = { count: 1, tops: [], flaps: [] }, next = () => list.count++;
    // La coque autour de la baie : des rangs de plaques, de tailles inégales.
    const xs = [-13.2, -11.4, -9.9, -8.2, -6.9, -5.2, -3.6, BAY[0], -0.35, 0.75, BAY[1], 3.1, 4.9, 6.8], ys = [-6.6, -4.9, -3.3, BAY[2], -0.55, 0.65, BAY[3], 3.2, 4.8, 6.7, 9];
    for (let r = 0; r + 1 < ys.length; r++) for (let c = 0; c + 1 < xs.length; c++) {
      const [x0, x1, y0, y1] = [xs[c], xs[c + 1], ys[r], ys[r + 1]];
      if (x0 >= BAY[0] && x1 <= BAY[1] && y0 >= BAY[2] && y1 <= BAY[3]) continue;
      const s = r * 31 + c * 7, R = (i) => roll(s + i * 3.3), tall = Math.min(y1 - y0, x1 - x0), S = Math.sqrt(tall), gap = 0.022, bevel = 0.018 + 0.010 * S;
      const slide = (y) => (x) => (x === BAY[0] || x === BAY[1] ? x : x + 0.22 * Math.sin(y * 1.7 + x)), A = slide(y0), B = slide(y1), cut = (i) => (R(i) > 0.5 ? tall * (0.12 + 0.16 * R(i + 5)) : 0);
      const quad = b.shape([[A(x0), y0, cut(20)], [B(x0), y1, cut(21)], [B(x1), y1, cut(22)], [A(x1), y0, cut(23)]]), base = b.inset(quad, gap), upper = next(); list.tops.push({ node: upper, late: R(2) });
      b.plate(base, [[0, -0.22], [0, -0.02], [0.015, 0, 1]], { mat: M.acier, node: 0, seed: R(1), under: false });
      cell(b, { quad, tall, upper, R, top: 0, gap, bevel, kind: Math.floor(R(4) * 5) });
    }
    // La baie : un cadre massif, un fond sombre, des nervures, des tubes, une rampe de lumière sous chaque volet.
    const [X0, X1, Y0, Y1] = BAY, frame = (d, z, seed) => [[[X0 + d, Y0 + d], [X0 + d, Y1 - d], [X0 + 0.16, Y1 - 0.16], [X0 + 0.16, Y0 + 0.16]], [[X1 - d, Y1 - d], [X1 - d, Y0 + d], [X1 - 0.16, Y0 + 0.16], [X1 - 0.16, Y1 - 0.16]], [[X0 + d, Y1 - d], [X1 - d, Y1 - d], [X1 - 0.16, Y1 - 0.16], [X0 + 0.16, Y1 - 0.16]], [[X1 - d, Y0 + d], [X0 + d, Y0 + d], [X0 + 0.16, Y0 + 0.16], [X1 - 0.16, Y0 + 0.16]]].forEach((s, i) => b.plate(b.inset(b.round(s), 0.003), [[0, -0.7], [0, z - 0.02], [0.02, z, 1], [0.045, z], [0.050, z - 0.012], [0.060, z - 0.012], [0.065, z]], { mat: M.titane, node: 0, seed: seed + i * 0.2, uv: i < 2 ? ([x, y]) => [y, x] : undefined, under: false }));
    frame(0.02, 0.10, 0.2);
    for (let i = 0; i < 26; i++) { const t = i / 26, side = i % 2 ? X0 + 0.09 : X1 - 0.09; b.bolt(side, Y0 + 0.2 + (Y1 - Y0 - 0.4) * t, 0.10, 0.022, { node: 0, turn: i }); }
    b.plate([[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]], [[0, -0.78], [0, -0.74], [0.01, -0.73]], { mat: M.acier, node: 0, seed: 0.3, relief: { n: 7, x: 0, y: 0, w: 3.2 } });
    for (let i = 0; i < FLAPS; i++) {
      const y = low(i);
      b.plate([[X0 + 0.16, y + DEEP - 0.10], [X1 - 0.16, y + DEEP - 0.10], [X1 - 0.16, y + DEEP + 0.02], [X0 + 0.16, y + DEEP + 0.02]], [[0, -0.75], [0, -0.10], [0.02, -0.08, 1]], { mat: M.titane, node: 0, seed: 0.4 + i * 0.1, uv: ([x, y]) => [x, y] });
      b.plate([[X0 + 0.30, y + DEEP - 0.135], [X1 - 0.30, y + DEEP - 0.135], [X1 - 0.30, y + DEEP - 0.105], [X0 + 0.30, y + DEEP - 0.105]], [[0, -0.34], [0, -0.26], [0.008, -0.25]], { mat: M.lumiere, node: 0 });
      for (let k = 0; k < 6; k++) { const x = -1.25 + k * 0.5; b.plate([[x - 0.03, y + 0.05], [x + 0.03, y + 0.05], [x + 0.03, y + DEEP - 0.12], [x - 0.03, y + DEEP - 0.12]], [[0, -0.75], [0, -0.60], [0.012, -0.588, 1]], { mat: M.acier, node: 0, seed: roll(k) }); }
      for (let k = 0; k < 3; k++) { const h = y + 0.24 + k * 0.10; b.tube(Array.from({ length: 30 }, (_, n) => { const t = n / 29; return [X0 + 0.12 + t * (X1 - X0 - 0.24), h + 0.05 * Math.sin(t * 9 + k * 2 + i), -0.56 + 0.05 * Math.sin(t * 14 + k)]; }), 0.034, { node: 0 }); }
    }
    // Les volets et leurs vérins.
    for (let i = 0; i < FLAPS; i++) {
      const node = next(), pins = [-0.92, 0.92].map((x) => ({ x, barrel: next(), rod: next() })), y = low(i), w = WIDE - 0.012, o = { node, seed: roll(i + 4), uv: ([x, v]) => [x, v] };
      const outline = b.shape([[-w, y + 0.02, 0.16], [w, y + 0.02, 0.16], [w, y + DEEP - 0.03, 0.03], [-w, y + DEEP - 0.03, 0.03]]);
      b.plate(outline, [[0, 0], [0, 0.085], [0.022, 0.108, 1], [0.05, 0.108], [0.056, 0.092], [0.068, 0.092], [0.074, 0.108]], { ...o, mat: M.titane, belly: [0.10, 0.035], back: { n: 7, x: 0, y: y + DEEP / 2, w: 1.7, h: 1.2 }, heat: 0 });
      // Le bord d'attaque, bleui par la chaleur.
      b.sheet([0, 1].map((e) => Array.from({ length: 9 }, (_, m) => { const c = m / 8, v = y + 0.105 + 0.26 * c; return [(e ? 1 : -1) * (w - 0.10), v, 0.1105, 0.97 * (1 - c) ** 1.3]; })).toReversed(), { ...o, mat: M.anodise });
      const insert = b.shape([[-1.22, y + 0.42, 0.07], [-0.10, y + 0.42, 0.10], [0.06, y + DEEP - 0.14, 0.05], [-1.22, y + DEEP - 0.14, 0.07]]), second = b.shape([[0.06, y + 0.42, 0.10], [1.22, y + 0.42, 0.07], [1.22, y + DEEP - 0.14, 0.07], [0.22, y + DEEP - 0.14, 0.05]]);
      b.plate(insert, [[0, 0.108], [0, 0.132], [0.016, 0.148, 1], [0.045, 0.148], [0.052, 0.130], [0.058, 0.130, 0, M.joint]], { ...o, mat: M.titane, top: M.carbone, mark: i === 1 ? { n: 0, x: -0.72, y: y + 0.73, w: 0.62, h: 0.31 } : { n: 16 + i, x: -0.85, y: y + 0.73, w: 0.42, h: 0.21 } });
      b.plate(second, [[0, 0.108], [0, 0.128], [0.016, 0.144, 1, M.anodise, 0.8], [0.02, 0.144]], { ...o, mat: M.titane, heat: 0.7, relief: { n: [0, 4, 6][i], x: 0.86, y: y + 0.73, w: 0.52 }, mark: { n: 8 + i, x: 0.40, y: y + 0.62, w: 0.34, h: 0.17 } });
      for (const [x, v] of [[-1.36, 0.50], [-1.36, 0.95], [1.36, 0.50], [1.36, 0.95], [0.02, 0.50]]) b.bolt(x, y + v, 0.108, 0.026, { node, turn: x + v });
      for (let k = 0; k < 5; k++) b.turned([[0.035, 0], [0.05, 0.012], [0.05, 0.30], [0.035, 0.312]], 16, { node: k % 2 ? node : 0, mat: k % 2 ? M.titane : M.acier, seed: 0.5 }, { q: Q.axis(0, 1, 0, Math.PI / 2), p: [-1.35 + k * 0.60, y + DEEP - 0.02, 0.02], k: 1 });
      for (const { barrel, rod } of pins) {
        b.turned([[0.05, -0.02], [0.085, 0.0], [0.085, 0.10], [0.074, 0.11], [0.074, 0.40], [0.088, 0.41], [0.088, 0.47], [0.078, 0.485], [0.05, 0.49]], 20, { node: barrel, mat: M.titane, seed: 0.3 });
        b.turned([[0.0885, 0.42], [0.092, 0.425], [0.092, 0.455], [0.0885, 0.46]], 20, { node: barrel, mat: M.anodise, heat: 0.8 }, REST, { hollow: true });
        b.turned([[0.040, 0], [0.040, 0.60], [0.062, 0.605], [0.062, 0.68], [0.05, 0.69]], 20, { node: rod, mat: M.chrome });
      }
      list.flaps.push({ node, pins, y });
    }
    return { b, list };
  }

  // Un volet se lève, tient, puis se referme : une butée franche, un petit recul.
  const reach = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-5.5 * x) * Math.cos(7 * x) * (1 - x) ** 0.8), ROUND = 9;
  const swing = (t, a, b_, long) => reach((t - a) / long) - reach((t - b_) / long);
  const toward = (a, b_) => { const d = b_.map((v, k) => v - a[k]), l = Math.hypot(...d); return Q.mul(Q.axis(0, 0, 1, Math.atan2(d[1], d[0])), Q.axis(0, 1, 0, Math.acos(d[2] / l))); };

  const COMPOSE = /* glsl */ `uniform sampler2D uImage, uShadow; uniform vec2 uRoom; uniform float uUnit;
vec4 render(vec2 _) { vec2 u = gl_FragCoord.xy / uRes, near = 1. / uRes; float z = texture(uShadow, u).b, wide = clamp((abs(z - .15) - .75) * .0028, 0., .0075) * uUnit / uRes.x * 1.4, a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * TAU; vec3 c = vec3(0);
  for (int i = 0; i < 7; i++) { float r = sqrt((float(i) + .5) / 7.) * wide; c += texture(uImage, u + vec2(cos(a), sin(a) * uRes.x / uRes.y) * r).rgb; a += 2.39996; } c /= 7.;
  vec2 d = (gl_FragCoord.xy - uRoom * uRes) / uUnit; float hero = exp(-dot(d * vec2(.62, .55), d * vec2(.62, .55))), side = smoothstep(-.1, .75, u.x / uRoom.x - .12);
  return vec4(c * mix(.055, 1.08, clamp(hero * .95 + side * side * side * .24, 0., 1.)), 1.); }`;

  I42.signature.armure.banner = (G) => {
    const world = stage(G), draw = G.shader(COMPOSE);
    let list = null;
    const ready = I42.signature.tools.work((function* () { const made = build(); yield; yield* world.load(made.b, made.list.count); list = made.list; })());
    return Object.assign((s) => {
      ready();
      const t = s.t % ROUND, uGlow = glow(s.base({}).uTint), set = world.set;
      set(0, REST, 0.30);
      for (const { node, late } of list.tops) set(node, { q: REST.q, p: [0, 0, 0.012 * swing((s.t + late * 40) % 23, 1, 3.5, 0.6)], k: 1 }, 0.07, (roll(node) - 0.5) * 0.5 - 0.10);
      list.flaps.forEach(({ node, pins, y }, i) => {
        const open = 0.24 + 0.26 * swing(t, 0.4 + i * 0.30, 5.2 + (FLAPS - 1 - i) * 0.30, 1.4) + 0.012 * Math.sin(s.t * 0.8 + i * 1.7) - 0.05 * i, at = hinge([0, y + DEEP - 0.02, 0.02], [1, 0, 0], -open);
        set(node, at, 0.8, 0.10 + (i - 1) * 0.10);
        for (const { x, barrel, rod } of pins) { const from = [x, y + 0.78, -0.66], to = on(at, { q: REST.q, p: [x, y + 0.36, 0.0], k: 1 }).p, q = toward(from, to), l = Math.hypot(...to.map((v, k) => v - from[k])), d = to.map((v, k) => (v - from[k]) / l); set(barrel, { q, p: from, k: 1 }, 0.9); set(rod, { q, p: from.map((v, k) => v + d[k] * (l - 0.66)), k: 1 }, 0.7); }
      });
      const sway = Math.sin(s.t * 0.21) * 0.035, view = Q.mul(Q.axis(1, 0, 0, -0.76 + s.look.y * 0.05), Q.mul(Q.axis(0, 0, 1, -0.30 + sway + s.look.x * 0.05), REST.q));
      const spot = { x: s.room.x * s.w - s.unit * 0.24, y: s.room.y * s.h, r: s.unit * 0.36 }, sweep = Math.sin(s.t * 0.33) * 0.35;
      const { image, shade } = world.draw(s, { spot, view, shift: [0.05, 0.05, 0], sun: [-0.62 + sweep, 0.62, 0.52], glow: uGlow, reach: 0.34, floor: -3, long: 1.3, deepness: 6.5, lamp: [1.05, 1, 1.3, 1] });
      draw(s.base({ uImage: image, uShadow: shade, uRoom: [s.room.x, 1 - s.room.y], uUnit: s.unit }));
      G.finish({ bloom: 0, gain: 1.10 });
    }, { ready });
  };
})();
