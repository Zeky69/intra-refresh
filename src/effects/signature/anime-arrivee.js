// Anime : l'arrivée. Le vent se lève ; la comète fend le ciel, sa lumière court sur les nuages, la silhouette tend la main ; trois images d'impact à l'encre ;
// puis l'onde de choc ouvre le ciel depuis la photo, et la lumière se range en ruban autour d'elle.
(() => {
  const I42 = globalThis.I42, A = I42.signature.anime, { clamp, seg, ease, mix } = I42.signature.tools;
  const X = 0.36, T = { rise: 0.19, hit: 0.455, inkB: 0.490, inkC: 0.525, open: 0.570, end: 0.900 }; // les temps forts, en part de l'arrivée
  const PLAN = {
    box: [-1.02, 0, 2.04, 1.10], size: [1840, 992], fine: 0.9, town: [-1.06, -0.02, 2.12, 0.42], roof: [-1.06, -0.02, 2.12, 1.1], pixels: 1000, figPixels: 380, seed: 4, sun: [X + 0.16, 0.10], low: 0.15, fig: [X, 0.194, 0.33],
    back: [[-0.98, 0.14, 0.24], [-0.38, 0.12, 0.20], [-0.12, 0.17, 0.21, 0.05], [0.14, 0.12, 0.19], [0.36, 0.20, 0.22, 0.05], [0.62, 0.14, 0.2], [0.98, 0.2, 0.26]],
    main: [[0.80, 0.90, 0.24, -0.1], [0.56, 0.78, 0.17, -0.05], [1.02, 0.76, 0.22, -0.12], [0.76, 0.60, 0.23], [0.52, 0.44, 0.18, 0.08], [0.98, 0.48, 0.24, 0.05], [0.74, 0.32, 0.24, 0.18], [0.46, 0.20, 0.16, 0.24], [1.02, 0.22, 0.24, 0.22],
      [-0.84, 0.46, 0.17], [-1.02, 0.34, 0.20, 0.04], [-0.66, 0.29, 0.17, 0.10], [-0.88, 0.17, 0.21, 0.18], [-0.46, 0.13, 0.12, 0.2]],
    near: { dark: true, roof: [X - 0.13, 1.2, 0.185], tank: [X + 0.36, 0.86], mast: [[X + 0.60, 0.36, 1]], post: [-0.46, -0.02, 0.70, 0.90], far: [[-1.6, 0.84], [1.6, 0.76]] },
  };

  // ---------- La fumée : une couronne de volutes ----------
  // Des amas en couronne ; chacun porte des boules, qui en portent d'autres. Le relief est celui des nuages, l'éclairage aussi : des tons à bord net.
  const PUFF_V = `in vec4 aSeed, aKnob; in vec2 aLean; uniform vec2 uRes; uniform vec3 uSpot; uniform float uGo, uReach, uAge; out vec2 vQ; flat out vec4 vBall; flat out vec4 vWay;
void main() { int i = gl_VertexID % 6; vec2 c = vec2(i == 1 || i == 2 || i == 4 ? 1. : -1., i == 2 || i == 4 || i == 5 ? 1. : -1.) * 1.22; float a = aSeed.x * 6.2831853, late = aSeed.z;
  float lobe = (.10 * sin(a * 5. + 1.) + .07 * sin(a * 11. + 2.) + .05 * sin(a * 23.)) * (1. - uAge), wide = uGo * (1. + .35 * uAge * uAge), r = wide * (1. + lobe) - late * (.05 + .24 * uGo), size = (.040 + .075 * aSeed.y) * (.22 + 1.15 * uGo) * smoothstep(-.02, .08, uGo);
  float old = 0., turn = (aSeed.w - .5) * (2.2 * uGo + .6 * uAge) ; mat2 m = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)); vec2 d = vec2(cos(a), sin(a)), k = m * aKnob.xy;
  vec2 at = uSpot.xy + (d * r + k * size * (1. + old * .35)) * uReach; float past = wide * (1. + lobe) * mix(.20, .80, uAge) - .10 * (1. - uAge), w = aKnob.w * size * uReach * smoothstep(past, past + .09 + .05 * aKnob.w, length(at - uSpot.xy) / uReach); if (w < .8 || size * uReach * .08 > w) { gl_Position = vec4(2.); return; }
  vQ = c; vBall = vec4(at, aKnob.z * size + aSeed.w * .10 - late * .12, w); vWay = vec4(d, old, a); vec2 lean = m * aLean; vWay.zw = vec2(old, 0.); vBall.xy = lean; c = (c + d * dot(c, d) * old * 1.6) * vec2(1. - .25 * old); gl_Position = vec4((at + c * w) / uRes * 2. - 1., 0., 1.); }`;
  const PUFF_F = () => /* glsl */ `${A.PAINT} in vec2 vQ; flat in vec4 vBall; flat in vec4 vWay; uniform float uReach, uGo, uAge; out vec4 o;
void main() { vec2 w = (gl_FragCoord.xy - uSpot.xy) / uReach; float far = length(w); w *= 1. / (.35 + .65 * uGo); float s = noise(w * 46.), g = noise(w * 150. + 5.); vec2 q = vQ + (vec2(s, noise(w * 46. + 17.)) - .5) * .30 + (vec2(g, noise(w * 150. + 31.)) - .5) * .20; float d = dot(q, q); if (d > 1.) discard;
  float z = sqrt(1. - d); gl_FragDepth = clamp(.5 - (vBall.z + z * vBall.w / uReach) * .9, 0., 1.);
  vec3 n = normalize(vec3(q, z) * .86 + vec3(vBall.xy, .2) * .80), in_ = normalize(vec3(-vWay.xy, .42)), low = normalize(vec3(.25, -.8, .22)); float crease = smoothstep(0., .75, z), k = dot(n, in_) * .95 + (crease - .6) * .50 + .10 - .42 * uGo - .25 * vWay.z, e = dot(n, low) + (crease - .6) * .4;
  vec3 c = mix(hex(0x152647), hex(0x2c4669), cut(.0, n.y * .7 + crease - .6, .05)); c = mix(c, hex(0x5b708b), cut(.02, k, .05)); c = mix(c, mix(hex(0xe08a5a), hex(0xffd09a), cut(.86, e, .02)), cut(.60, e, .025) * step(k, .30) * step(vWay.z, .5) * (1. - uTint.a)); c = mix(c, mix(energy(2.), hex(0xa9bdca), .55), cut(.30, k, .02)); c = mix(c, mix(energy(3.), hex(0xdfe9ea), .5), cut(.55, k, .016)); c = mix(c, vec3(.99, .985, .95), cut(.80, k, .014)); o = vec4(pose(c), 1.); }`;
  function puffs() {
    const R = A.random(11), out = [];
    for (let i = 0; i < 80; i++) {
      const seed = [(i * 0.618034) % 1, R(), i % 3 ? R() * 0.4 : 0.4 + R() * 0.6, R()], put = (x, y, z, r, lx, ly, depth) => {
        out.push([seed, [x, y, z, r], [lx, ly]]); if (!depth) return;
        for (let j = 0, n = depth > 1 ? 8 : 4; j < n; j++) { const a = (j + R() * 0.8) / n * 6.283, up = R() * 0.8 - 0.1, c = Math.sqrt(1 - up * up), d = [Math.cos(a) * c, Math.sin(a) * c, up], k = 0.36 + R() * 0.28, f = 0.80; put(x + d[0] * r * f, y + d[1] * r * f, z + d[2] * r * f, r * k, lx * 0.55 + d[0] * 0.45, ly * 0.55 + d[1] * 0.45, depth - 1); } };
      put(0, 0, 0, 1, 0, 0, 2);
    }
    const n = out.length * 6, a = new Float32Array(n * 4), b = new Float32Array(n * 4), c = new Float32Array(n * 2);
    out.forEach(([s, k, l], i) => { for (let j = i * 6; j < i * 6 + 6; j++) { a.set(s, j * 4); b.set(k, j * 4); c.set(l, j * 2); } });
    return { aSeed: [4, a], aKnob: [4, b], aLean: [2, c] };
  }

  // ---------- L'image ----------
  const ALL = () => /* glsl */ `${A.SCENE()}
uniform sampler2D uSmoke; uniform float uReach, uGo, uAge, uInk, uLate, uRingOn, uPush, uFlash; uniform vec2 uHit;
// Des traits radiaux à l'encre : des coins qui s'effilent vers le centre ; chacun a son départ et son épaisseur.
float rays(vec2 p, float n, float seed, float from, float thick) { float a = atan(p.y, p.x) / TAU + .5, r = length(p), i = floor(a * n), h = hash(vec2(i, seed)), f = abs(fract(a * n) - .5 - (h - .5) * .5) * 2.; float start = from * (.55 + 1.3 * hash(vec2(i, seed + 3.))), w = thick * (.25 + h * h) * smoothstep(start, start + 1.1, r) + .10 * (noise(vec2(r * 30., i)) - .5) * thick; return smoothstep(.02, -.02, f - w) * step(start, r); }
// Une déflagration à pointes, dessinée d'un trait.
float burst(vec2 p, float size, float seed) { float a = atan(p.y, p.x) / TAU + .5, n = 17., i = floor(a * n), f = abs(fract(a * n) - .5) * 2.; float r = size * mix(.42 + .16 * hash(vec2(i, seed)), .8 + .75 * hash(vec2(i, seed + 2.)), pow(1. - f, 1.7)); return smoothstep(.006, -.006, length(p) - r); }
vec4 render(vec2 p) {
  vec2 u = gl_FragCoord.xy / uRes, sp = uView.xy + u * uView.zw, h = sp - uHit; float r = length(h), far = length(p) * uSpot.z / uReach;
  // Le souffle repousse le décor devant lui.
  float front = uGo * uReach / uRes.y * uView.w, near = exp(-max(0., r - front) * 5.) * uPush; vec2 from = sp - normalize(h + 1e-5) * near * .16;
  // Là où la page est déjà ouverte, le décor n'est plus calculé.
  float ang = atan(p.y, p.x), open_ = uGo * (1. + .35 * uAge * uAge), gone = open_ * (.95 + (.10 * sin(ang * 5. + 1.) + .07 * sin(ang * 11. + 2.) + .05 * sin(ang * 23.)) * (1. - uAge)); float ink = 0.; vec3 c = vec3(0); bool there = uGo <= 0. || far >= gone - .004; if (there) c = scene(from, ink);
  if (uLate > 0.) { float a = atan(h.y, h.x), l = rays(h, 210., 4., .16, .32) * uLate; c = mix(c, pose(energy(3.)), l * .75 * (1. - ink * .85)); } // les lignes de vitesse après l'impact
  if (uInk > .5) { float v = luma(c / (1. + c)), g = noise(gl_FragCoord.xy * .9) * .10 + noise(gl_FragCoord.xy * .13) * .10; float b;
    if (uInk < 1.5) { b = max(rays(h, 150., 1., .20, .62), burst(h, .115, 2.)); b = max(b, cut(.33 + g, v, .02) * smoothstep(.2, .75, r) * .92 * (1. - ink)); b = mix(b, cut(.075 + g * .4, v, .012), ink); b = mix(b, 0., burst(h, .05, 7.)); c = pose(mix(hex(0x05070f), hex(0xf4f1e6), b)); }
    else if (uInk < 2.5) { b = 1. - max(rays(h, 118., 5., .30, .74), burst(h, .25, 9.)); b = max(b, burst(h, .165, 11.)); b *= 1. - cut(.40 - g, 1. - v * 1.7, .02) * .0; b = min(b, 1. - ink); b = min(b, 1. - burst(h, .045, 3.)); c = pose(mix(hex(0x05070f), hex(0xe9e5d8), b)); }
    else { vec2 d = normalize(vec2(.94, .34)); float along = dot(h, d), side = abs(dot(h, vec2(-d.y, d.x))), w = .030 * exp(-abs(along) * 1.5) + .0022; b = 0.; vec3 k = hex(0x05070f); k = mix(k, energy(1.), smoothstep(.003, -.003, side - w * 1.9)); k = mix(k, energy(2.5), smoothstep(.003, -.003, side - w * 1.25)); k = mix(k, energy(4.), max(smoothstep(.003, -.003, side - w * .6), burst(h, .085, 5.)));
      k = mix(k, energy(3.), rays(h, 90., 8., .42, .16)); k = mix(k, mix(hex(0x05070f), energy(3.6), cut(.10, v, .015)), ink); c = pose(k); }
    return vec4(c, 1.); }
  c = mix(c, pose(energy(3.)), uFlash);
  float hole = 0.; vec4 o_ = vec4(c, 1.);
  if (uGo > 0.) { float a = atan(p.y, p.x), lobe = (.10 * sin(a * 5. + 1.) + .07 * sin(a * 11. + 2.) + .05 * sin(a * 23.)) * (1. - uAge); float edge = open_ * (.95 + lobe); hole = smoothstep(0., -.004, far - edge); o_ *= 1. - hole;
    // Des débris étirés filent devant la fumée : encre au dos, lumière du côté de la photo.
    for (int i = 0; i < 2; i++) { float n = i == 0 ? 46. : 83., x = (a / TAU + .5) * n, id = floor(x), h1 = hash(vec2(id, 3. + float(i))), h2 = hash(vec2(id, 7. + float(i))), h3 = hash(vec2(id, 12.)), mid = uGo * (1.02 + .55 * h1 * h1) + .02, l = (.012 + .050 * h2) * (1.25 - uGo * .6), at = (far - mid) / l, wide_ = (i == 0 ? .20 : .11) * h3 * (1. - at * at) * smoothstep(1., -.4, at); float y = abs(fract(x) - .5 - (h2 - .5) * .4) * 2.;
      if (abs(at) < 1. && h3 > .35) { float in_ = smoothstep(.03, -.03, y - wide_); vec3 k = mix(hex(0x0a1430), energy(3.4), step(at, -.15 + y * .8)); o_ = mix(o_, vec4(pose(k), 1.), in_ * smoothstep(1.25, .8, uGo)); } }
    vec4 sm = texture(uSmoke, u); o_ = sm + o_ * (1. - sm.a); }
  if (uRingOn > .5) { vec4 fx = texture(uFx, u); o_ = fx + o_ * (1. - fx.a); }
  return o_;
}`;

  A.arrival = (G, finish) => {
    const puff = G.mesh(PUFF_V, PUFF_F(), puffs, { solid: true });
    const energy = A.energy(G), all = G.shader(ALL()), S = A.stage(G, PLAN, [() => A.warm(G, energy), () => { const t = G.target(8, 8); puff({ uSpot: [4, 4, 1], uGo: .5, uReach: 8, uAge: 0 }, t); G.free(t); }, (u) => { const t = G.target(8, 8); all({ ...u, uFx: t, uSmoke: t, uView: [0, 0, 1, 1], uSpot: [4, 4, 1], uCam: [0, 0, 1], uSun: [0, 0, 1], uComet: [0, 0, 1, 1], uReach: 8 }, A.spare(G)); G.free(t); }]); let fx = null, smoke = null;
    let clock = 0, begun = 0;
    const draw = (s) => {
      const { w, h, p, spot } = s, L = s.length, W = w / h;
      if (fx?.w !== w || fx.h !== h) { G.free(fx); G.free(smoke); fx = G.target(w, h); smoke = G.target(w, h); }
      // Le cadrage : tout l'écran, et la silhouette toujours dedans.
      const tall = Math.min(0.98, 1.84 / W), wide = tall * W, x0 = clamp(-wide / 2, X + 0.22 - wide, 0.92 - wide), view = [x0, 0.012, wide, tall], unit = h / tall, S0 = [x0 + spot.x / unit, view[1] + (h - spot.y) / unit];
      const go = p < T.open ? 0 : (1 - (1 - seg(p, T.open, T.end)) ** 2.3) * 1.34, ink = p >= T.hit && p < T.inkB ? 1 : p >= T.inkB && p < T.inkC ? 2 : p >= T.inkC && p < T.open ? 3 : 0, held = ink ? T.hit : p; // l'image tenue : rien ne bouge
      if (ink) { if (!begun) begun = s.t; clock = begun; } else clock = s.t;
      // Le vent : un souffle retenu, puis une rafale ; après l'impact, il emporte tout.
      const gust = 0.38 + 0.10 * Math.sin(held * 20) + 0.72 * ease.both(seg(held, 0.07, 0.24)) + 0.35 * seg(held, 0.36, 0.47) + 0.8 * seg(p, T.open, 0.66), reach = ease.both(seg(held, 0.24, 0.40)) * (1 + 0.04 * Math.sin(held * 60) * seg(held, 0.40, 0.46));
      S.pose(clock, { wind: gust, reach, lean: 0.03 * seg(held, 0.36, 0.47) + 0.10 * seg(p, T.open, 0.68) });
      // La comète : un point qui s'allume au coin du ciel, puis tombe de plus en plus vite sur la photo.
      const k = seg(held, T.rise, T.hit), fall = k ** 2.1, from = [x0 + wide * 0.86, view[1] + tall * 1.0], at = (q) => [mix(from[0], S0[0], q), mix(from[1], S0[1], q) + 0.10 * Math.sin(q * Math.PI)], head = at(fall), next = at(fall + 0.02), dir = [next[0] - head[0], next[1] - head[1]], norm = Math.hypot(...dir) || 1;
      const age = ease.both(seg(p, 0.61, 0.77)), u = s.base({}), bits = new Float32Array(24), broke = seg(held, 0.375, T.hit), late = p >= T.open ? 1 : 0;
      for (let i = 0; i < 6; i++) { const side = (i - 2.5) * 0.040 * broke ** 0.8, lag = -0.02 - 0.06 * ((i * 5) % 6) / 5 * broke, l = 0.05 + 0.10 * broke * (0.5 + ((i * 7) % 4) / 4), d = [dir[0] / norm, dir[1] / norm], q = [head[0] - d[1] * side - d[0] * lag, head[1] + d[0] * side - d[1] * lag]; bits.set(broke > 0 && !late ? [q[0], q[1], q[0] - d[0] * l, q[1] - d[1] * l] : [9, 9, 9.1, 9], i * 4); }
      const ring = seg(p, T.open - 0.005, 0.83), ringOn = p >= T.open;
      if (ringOn) { // la lumière se range : un large tourbillon qui se resserre sur la photo et finit exactement sur le cadre
        const q = ease.out(ring), wideRing = 1 + 1.15 * (1 - q) ** 1.6; energy({ ...s }, { spot: { ...spot, r: spot.r * wideRing }, way: [A.HEAD], ring: 1, show: mix(0.30, 1, ease.both(ring)), spin: -3.6 * (1 - q) + 0.05 * Math.sin(s.t * 0.9) }, fx);
      } else if (k > 0) energy({ ...s, t: clock }, { spot: { x: (head[0] - x0) * unit, y: h - (head[1] - view[1]) * unit, r: mix(0.045, 0.125, ease.out(k)) * unit }, way: [dir[0], dir[1], mix(0.5, 1.7, fall)], rich: 1, show: clamp(0.25 + k * 1.2) }, fx);
      if (go > 0) puff({ ...u, uGo: go, uReach: s.far, uAge: age }, smoke);
      const glint = p < T.rise ? 0 : 1, after = seg(p, T.open, 0.70), shake = p >= T.open ? 0.006 * (1 - after) * Math.sin(p * 900) : 0;
      all({ ...s.base({}), uT: clock, ...S.uniforms(), uFx: fx, uFxOn: k > 0 && !ringOn ? 1 : 0, uRingOn: ringOn ? 1 : 0, uSmoke: smoke, uView: view, uStars: 1, uBits: bits, uHit: S0, uReach: s.far, uGo: go, uAge: age, uInk: ink, uLate: late * (1 - after), uPush: late * (0.4 + 0.6 * seg(p, T.open, 0.66)), uFlash: late * 0.05 * (1 - seg(p, T.open, T.open + 0.03)),
        uCam: [mix(-0.055, 0.045, ease.both(seg(held, 0, 0.52))) + shake, 0.012 * seg(held, 0, 0.5) + shake * 0.6, 1 + 0.075 * ease.both(seg(held, 0, 0.5))], uSun: [...PLAN.sun, 1], uComet: [...(late ? S0 : head), mix(0.30, 0.16, fall), late ? 2.6 * (1 - after * 0.5) : glint * (0.25 + 1.75 * ease.both(k))] });
      G.finish(ringOn && ring >= 1 ? finish : { ...finish, bloom: ink ? 0.02 : finish.bloom });
    };
    return S.ready ? Object.assign(draw, { ready: S.ready }) : draw;
  };
})();
