// Baleine céleste : l'arrivée. La mer est calme, la fille lève sa lanterne ; une lueur monte sous l'eau, la baleine jaillit derrière la barque et passe
// devant le soleil : la nuit tombe, ses étoiles s'allument. Puis elle plonge vers la photo ; l'éclaboussure ouvre la page, et elle s'enroule autour.
(() => {
  const I42 = globalThis.I42, B = I42.signature.baleine, { clamp, seg, ease, mix } = I42.signature.tools;
  const T = { swell: 0.08, out: 0.215, top: 0.42, dive: 0.60, hit: 0.690, open: 0.700, wide: 0.93, home: 0.86 }; // les temps forts, en part de l'arrivée
  const PLAN = {
    box: [-1.12, B.SEA, 2.24, 0.80], size: [2020, 722], fine: 0.85, seed: 4, sun: [0.12, B.SEA + 0.20, 0.235], girl: 470,
    back: [{ x: -0.95, low: 0.30, high: 0.42, wide: 0.15, n: 9 }, { x: -0.36, low: 0.30, high: 0.42, wide: 0.13, n: 9 }, { x: 0.52, low: 0.30, high: 0.41, wide: 0.13, n: 9 }, { x: 1.02, low: 0.30, high: 0.46, wide: 0.15, n: 9 }],
    main: [{ x: -0.80, low: 0.28, high: 0.72, wide: 0.19, n: 17, lean: -0.1 }, { x: -0.55, low: 0.28, high: 0.52, wide: 0.13, n: 11, z: 0.1 }, { x: -1.05, low: 0.28, high: 0.56, wide: 0.17, n: 12, z: 0.1 },
      { x: 0.84, low: 0.28, high: 0.80, wide: 0.27, n: 19, lean: -0.05 }, { x: 0.62, low: 0.28, high: 0.60, wide: 0.14, n: 13, z: 0.1 }, { x: 1.08, low: 0.28, high: 0.70, wide: 0.19, n: 14 }],
  };
  // La page s'ouvre : une couronne d'eau s'élargit depuis la photo, festonnée, avec des langues qui filent en avant.
  const VIEW = () => /* glsl */ `${B.SCENE()} uniform sampler2D uRing; uniform float uOpen, uFlash, uPull; uniform vec3 uHole;
vec4 render(vec2 _) {
  vec2 u = gl_FragCoord.xy / uRes, sp = uView.xy + u * uView.zw, d = sp - uHole.xy; float r = length(d), a = atan(d.y, d.x), px = 1.2 * uView.w / uRes.y; vec4 o = vec4(0);
  if (uOpen <= 0. || r > uOpen * .55) {
    float seen = 9., tone = 0.;
    if (uOpen > 0.) { vec2 q = d / max(r, 1e-4); float big = noise(q * 3.4 + 5. + uOpen * .5), mid = noise(q * 9. + 9. - uOpen * 1.2), fine = noise(q * 26. + r * 3.), edge = uOpen * (.80 + .26 * big + .15 * mid * mid + .035 * fine); seen = r - edge; tone = -seen; }
    if (seen > 0.) { // la scène, aspirée puis repoussée autour du trou
      vec2 at = sp - d * uPull * exp(-r * r * 9.) - (uOpen > 0. ? d / max(r, 1e-4) * .05 * smoothstep(.22, .0, seen) : vec2(0)); vec3 c = scene(at);
      if (uOpen > 0.) c = mix(c, pose(water(0.)), step(seen, .0095));
      if (uFlash > 0.) { float ray = noise(vec2(a * 34., 3.)) * .6 + noise(vec2(a * 90., 8.)) * .4; c = mix(c, pose(mix(hex(0xfff6df), water(3.6), .3)), cut(1. - uFlash * .62, ray * smoothstep(.10, .75, r + uFlash * .35), .02)); }
      o = vec4(c, 1.);
    } else {
      float w = .15 + .16 * noise(vec2(a * 5., uOpen * 3.)) + uOpen * .05, k = tone / w, lick = noise(vec2(a * 22., r * 16. - uOpen * 14.)), str = noise(vec2(a * 60., r * 7. - uOpen * 9.));
      vec3 c = water(4.); c = mix(c, water(3.), cut(.13, k + (lick - .5) * .22, .015)); c = mix(c, water(2.), cut(.30, k + (lick - .5) * .42, .015)); c = mix(c, water(1.), cut(.62, k + (lick - .5) * .5, .02));
      c = mix(c, water(4.), cut(.70, str * (1. - k * .55), .015)); c = mix(c, mix(hex(0xff9fae), water(3.), uTint.a), cut(.72, lick, .015) * .5 * step(.3, k));
      float hole = k + (str - .5) * 1.1 + (lick - .5) * .5, al = smoothstep(.92, .88, hole); c = mix(c, water(0.), smoothstep(.80, .86, hole)); o = vec4(pose(c), 1.) * al;
    }
  }
  vec4 g = splash(u, vec2(0)); if (uOpen > 0.) o = o * (1. - g.a) + g;
  vec4 w = texture(uRing, u); if (uOpen > 0.) o = o * (1. - w.a) + w; return o;
}`;
  B.arrival = (G, FINISH) => {
    const body = B.body(G), splash = B.splash(G, 1500), ribbon = B.ribbon(G), all = G.shader(VIEW()); let layer = null, field = null, ring = null;
    const S = B.stage(G, PLAN, [(u, to) => { const t = G.target(8, 8), t2 = G.target(8, 8); body({ uBone: new Float32Array(192), uView: [0, 0, 1, 1], uLong: 1, uEye: 1 }, t); splash([], 0, [0, 0, 1, 1], t); ribbon({ uWhale: t, uGrow: 1, uSpot: [4, 4, 2] }, t2); all({ ...u, uField: t, uWhale: t, uRing: t, uView: [0, 0, 1, 1], uSpot: [4, 4, 1], uCam: [0, 0, 1], uOpen: 0.5, uHole: [0, 0, 1] }, to); G.free(t); G.free(t2); }]);
    return Object.assign((s) => {
      const { w, h, p, t } = s, a = w / h, view = [-a / 2, 0, a, 1], hole = [(s.spot.x / w - 0.5) * a, 1 - s.spot.y / h, s.spot.r / h], R = hole[2], LONG = B.LONG * R, EYE = B.EYE * R, sec = p * s.length;
      if (layer?.w !== w || layer.h !== h) { for (const one of [layer, field, ring]) G.free(one); layer = G.target(w, h); field = G.target(w >> 1, h >> 1); ring = G.target(w, h); }
      const line = B.SEA - 0.085, wide = Math.min(1, a / 1.6), out = 0.36 * wide; // où elle sort de l'eau

      // Le trajet : (x, y) à l'écran, grosseur, roulis. Il finit exactement sur le cercle du cadre.
      const turn = B.turn(t);
      const big = 1.72 / LONG, at = (x, y, k, roll) => { const z = EYE * (1 - 1 / k); return [(x - hole[0]) / k, (y - hole[1]) / k, z, roll]; };
      const loop = B.ring(-0.24 - 4.35, -0.24, turn, 30).map(([x, y, z, r]) => [x * R, y * R, z, r]);
      const lead = [at(out + 0.24, -1.75, big, 3.0), at(out + 0.20, -0.90, big, 3.0), at(out + 0.13, -0.12, big, 3.0), at(out + 0.05, 0.34, big, 2.95), at(0.17 * wide, 0.74, big * 1.02, 2.80), at(-0.20 * wide, 0.82, big * 0.95, 2.50), at(mix(-0.46 * wide, hole[0], 0.35), 0.66, big * 0.72, 1.85), at(hole[0] + 0.12, hole[1] - 0.10, big * 0.42, 1.20), at(hole[0] + R * 1.9, hole[1] + R * 0.4, Math.max(1.25, big * 0.2), 0.75)];
      const path = B.path([...lead, ...loop], 18), stop = path.long;
      // Où sont, sur ce trajet, la surface, le sommet, la photo : la nage suit ces repères.
      const mark = (i) => { let d = 0; const goal = [...lead, ...loop][i]; let best = 1e9; for (let q = 0; q <= 260; q++) { const v = path.long * q / 260, z = path.read(v), l = Math.hypot(z[0] - goal[0], z[1] - goal[1], z[2] - goal[2]); if (l < best) { best = l; d = v; } } return d; };
      const go = B.curve([[0, mark(1)], [T.swell, mark(1) + 0.02], [T.out, mark(2) + (mark(3) - mark(2)) * 0.50], [T.top - 0.05, mark(4) + (mark(5) - mark(4)) * 0.45], [T.top + 0.09, mark(5) + (mark(6) - mark(5)) * 0.25], [T.dive, mark(6)], [T.hit, mark(8)], [T.hit + 0.05, mark(9) + 0.2 * (stop - mark(9))], [T.home, stop], [1.01, stop]]);
      const d = go(p), late = seg(p, T.hit - 0.02, T.home), pose = B.pose(t), spine = p > T.home ? B.held(t).map((v, i) => i % 8 < 3 ? v * R : v) : B.spine(path, d, LONG, { t, swim: mix(1.5, 0.8, late), beat: mix(3.2, 1.25, ease.both(late)) });
      const far = clamp((1 - late) * 1.4), flap = Math.sin(sec * 3.2);
      const skin = { ...pose, uBone: spine, uLong: LONG, uEye: EYE, uInk: mix(0.017 * R, 0.0068 / big, far), uFin: pose.uFin.map((v, i) => mix(v, [-0.15 + 0.30 * flap, -0.10 + 0.25 * flap, mix(0.30, 1.15, seg(p, 0.55, 0.64)), mix(0.25, 1.05, seg(p, 0.55, 0.64))][i], far)), uFluke: mix(pose.uFluke, 0.25 * Math.sin(sec * 3 - 1), far), uStar: mix(1.55, 0.95, far), uSun: [mix(0.42, PLAN.sun[0] - 0.1, far), mix(0.72, 0.5, far), mix(0.55, 0.30, far), 1], uBack: far * 0.8 };
      const eclipse = seg(p, 0.29, 0.41) * (1 - seg(p, 0.60, 0.68));
      body(s.base({ ...skin, uGlow: skin.uGlow + eclipse * 1.1, uView: [view[0] - hole[0], view[1] - hole[1], a, 1] }), layer);

      // Les gerbes : la sortie (deux rideaux et une colonne), le ruissellement, puis la couronne au moment du plongeon.
      const burst = (T.out - 0.012) * s.length, crash = (T.hit - 0.006) * s.length, jets = p < T.hit - 0.01
        ? [[out + 0.10, line - 0.02, burst, 0.30, 0.17, 1.20, 0.62, 0.10, 0.034, 1.9, 1.25, 1], [out + 0.08, line - 0.02, burst + 0.05, 0.55, 0.12, 0.90, 0.95, -0.05, 0.030, 1.9, 1.10, 1], [out + 0.10, line - 0.02, burst + 0.18, 0.75, 0.15, 0.60, 1.25, 0, 0.026, 1.7, 0.85, 1], ...[11, 15].map((i, n) => { const o = i * 8, z = EYE / Math.max(0.05, EYE - spine[o + 2]); return [hole[0] + spine[o] * z, hole[1] + spine[o + 1] * z - 0.09, burst + 0.25 + n * 0.12, 0.70, 0.05, 0.05, 1.8, 0, 0.0085, 1.0, 0.75, spine[o + 1] * z + hole[1] > line && p < 0.57 ? 0.6 : 0]; }), [out + 0.02, line - 0.02, 0.575 * s.length, 0.22, 0.07, 0.62, 0.8, -0.3, 0.020, 1.7, 0.7, 0.8]]
        : [[hole[0], hole[1], crash, 0.10, R * 0.9, 1.35, 1.9, 0, 0.024, 1.5, 0.52, 1], [hole[0], hole[1], crash, 0.10, R * 0.9, 1.25, 3.1, 0, 0.022, 1.1, 0.48, 1], [hole[0], hole[1], crash + 0.03, 0.12, R, 1.0, 3.1, 0.5, 0.016, 0.9, 0.45, 1], [hole[0], hole[1], crash, 0.10, R, 2.0, 3.1, -0.6, 0.014, 1.2, 0.50, 1]];
      splash(jets, sec, view, field);

      const open = p < T.open ? 0 : (s.far / h * 1.45) * mix(ease.out(seg(p, T.open, T.wide)), seg(p, T.open, T.wide), 0.35) + R * 0.4, gone = 1 - seg(p, T.open, T.open + 0.02);
      S.pose(t, { wind: 0.45 + 0.75 * seg(p, T.out, T.out + 0.10) * (1 - 0.4 * seg(p, 0.45, 0.6)), lift: ease.both(seg(p, 0.02, 0.13)), glow: 1, rock: 0.05 * Math.sin(sec * 5.5) * seg(p, T.out, T.out + 0.08) * (1 - 0.5 * seg(p, 0.4, 0.6)) + 0.012 * Math.sin(t) });
      const zoom = 1 + 0.05 * ease.both(seg(p, 0, 0.3)), shake = seg(p, T.out, T.out + 0.01) * (1 - seg(p, T.out, T.out + 0.09)), size = 0.30 * Math.min(1, 0.55 + wide * 0.45), g = B.girlAt(-0.17 * wide + 0.004 * Math.sin(t), 0.135 + 0.010 * Math.sin(sec * 5.5 + 1) * seg(p, T.out, T.out + 0.08), size);
      // La baleine du cadre, avec son ruban, posée par-dessus dès que l'eau s'ouvre.
      if (open > 0) ribbon(s.base({ uWhale: layer, uGrow: ease.out(seg(p, T.hit + 0.03, T.home + 0.02)) + 1e-3, uTurn: turn }), ring);
      all(s.base({ ...S.uniforms(), uField: field, uWhale: layer, uRing: ring, uView: view, uGirlAt: g, uLamp: [g[0] + (B.lamp[0] - B.girlBox.x) * size, g[1] + (B.lamp[1] - B.girlBox.y) * size], uCam: [0, 0.06 * shake * Math.sin(sec * 70), zoom], uDark: ease.both(eclipse) * 0.92, uWet: 1 - seg(p, 0.622, 0.628), uLine: line, uSwell: ease.both(seg(p, T.swell, T.out)) * (1 - seg(p, T.out + 0.02, T.out + 0.16)), uSwell_x: out + 0.10, uWhaleOn: open > 0 ? 0 : 1, uOpen: open, uFlash: seg(p, T.hit - 0.035, T.hit) * gone, uPull: 0.5 * ease.in(seg(p, T.hit - 0.09, T.open)) * gone, uHole: hole }));
      G.finish(p < T.home ? { ...FINISH, bloom: FINISH.bloom + 0.10 * eclipse, soft: false } : { ...FINISH, soft: false });
    }, { ready: S.ready });
  };
})();
