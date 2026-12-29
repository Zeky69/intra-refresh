// Kitsune : le cadre (un renard blanc veille au pied de la photo, ses neuf queues de soie ouvertes autour d'elle) et l'arrivée
// (la nuit ; la lune est la photo ; le renard traverse l'écran, ses queues déchirent la nuit, il bondit dans la lune et les neuf queues en jaillissent).
(() => {
  const I42 = globalThis.I42, K = I42.signature.kitsune;
  const { V, TAIL, CORD, CROWN_ORDER, WIND } = K, { clamp, seg, ease, mix } = I42.signature.tools;
  const MOON = V.unit([0.55, 0.75, -0.30]), PER = 760; // PER : fils par queue

  // Un feu follet : une goutte de lumière qui s'étire vers le haut, nuit au bord, ivoire au cœur.
  const WISP = /* glsl */ `
vec3 warm() { return mix(vec3(1., .66, .32), uTint.rgb / max(max(uTint.r, max(uTint.g, uTint.b)), .05), uTint.a); }
vec4 wisp(vec2 p, vec2 at, float r, float n) { vec2 q = (p - at) / r; float halo = exp(-dot(q, q) * .55), up = max(0., q.y); q.x += .55 * (noise(vec2(q.y * 1.1 - uT * 2.2, n)) - .5) * min(up, 2.); q.x *= 1. + up * .42; q.y = q.y > 0. ? q.y * .36 : q.y * 1.1; float d = length(q), core = exp(-d * d * 9.), body = smoothstep(1., .1, d);
  return vec4(warm() * (body * body * .55 + halo * .07) + vec3(1., .88, .68) * core * .9, body * .2) * (.7 + .3 * noise(vec2(uT * 3., n * 7.))); }`;

  // ---------- La couronne, partagée par le cadre et la fin de l'arrivée ----------
  const RING = /* glsl */ `${WISP}
uniform float uShow;
vec4 around(vec2 p, vec4 t) {
  float far = length(p), ring = smoothstep(.012, .003, abs(far - 1.004)), a = atan(p.y, p.x + 1e-4); vec3 thread = warm() * (.40 + .75 * pow(.5 + .5 * sin(a - 1.0 + uT * .25), 3.));
  vec4 c = vec4(thread, .9) * ring * uShow; c = t + c * (1. - t.a);
  for (int i = 0; i < 3; i++) { float n = float(i), g = uT * (.16 + .05 * n) + n * 2.3; vec2 at = vec2(cos(g * .9 + n), sin(g + n * 2.)) * vec2(.14, .10) + (i == 0 ? vec2(-1.12, 1.22) : i == 1 ? vec2(.30, -1.62) : vec2(1.22, 1.14)); vec4 w = wisp(p, at, .062 - .012 * n, n + 3.) * uShow; c = w + c * (1. - w.a); }
  return c;
}`;
  function crowned(G) {
    const B = K.brush(G), rig = K.rig();
    // Deux finesses de poil : la fournie pour un grand cadre, l'autre, aux fils moins nombreux et plus larges, pour la taille de la page.
    const comb = (per, steps, n) => ({ per, tails: B.pack(Array.from({ length: 9 }, (_, i) => K.brushOf(TAIL + i, per)).flat(), steps), fur: B.pack([...K.bib(Math.round(1500 * n)), ...K.coat(Math.round(4600 * n), [[1, 0.72], [2, 0.14], [3, 0.14]])], n < 1 ? 4 : 6) }), full = comb(PER, 16, 1), light = comb(Math.round(PER * 0.5), 11, 0.5);
    // grow(i) : la part déployée de chaque queue ; born : la part du renard déjà tissée.
    function draw(s, u, { grow = () => 1, whip = () => 0, born = 1 } = {}) {
      const { r } = s.spot, x = s.spot.x, y = s.h - s.spot.y, place = { at: ([a, b, c]) => [x + a * r, y + b * r, c * r], scale: r }, size = r * 1.22;
      for (let i = 0; i < 9; i++) rig.tube(TAIL + i, K.crown(i, s.t, s.look, grow(i), whip(i)).map((p) => [...p.slice(0, 3), ...p.slice(3).map((e) => e * (0.7 + 0.3 * s.force))]), null, place);
      K.sleeper(rig, { at: ([a, b, c]) => [x - 0.66 * r + a * size, y - 1.17 * r + b * size, c * size], turn: (v) => v, scale: size }, s.t, s.look);
      B.load(rig); const small = r < 260, { per, tails, fur } = small ? light : full, k = small ? 1.45 : 1;
      u = { ...u, uWide: (r / 210) * k, uLoose: 0.06 };
      for (const i of CROWN_ORDER) { if (grow(i) > 0.02) { B.skin({ ...u, uThin: 1.45, uShade: 0.5 }, TAIL + i); B.skin({ ...u, uThin: 0.80 }, TAIL + i); B.hair(tails, u, i * per, per); } if (i === 8) B.punch([x, y, r]); }
      if (born <= 0) return;
      const lid = 1 - 0.75 * Math.max(0, Math.sin(s.t * 0.42 + 0.9)) ** 0.5 * (Math.abs(Math.sin(s.t * 1.7)) > 0.05 ? 1 : 0), f = { ...u, uLid: lid, uFade: Math.min(1, born * 1.3) };
      B.skin({ ...f, uThin: 1.25, uShade: 0.6 }, 0, 2); B.skin(f, 0, 4, true); B.hair(fur, { ...f, uWide: (r / 250) * k, uBib: 1, uDraw: born >= 1 ? 2 : born, uFade: 1 }, 0, fur.count, true); B.skin(f, CORD, 5);
    }
    return { B, rig, tails: full.tails, draw };
  }
  const FINISH = { bloom: 0.15, gain: 1.28, spread: 0.5 };
  function frame(G) {
    const { B, draw } = crowned(G), ring = G.shader(`${RING}\nuniform sampler2D uTails; vec4 render(vec2 p) { return around(p, texture(uTails, gl_FragCoord.xy / uRes)); }`);
    let near = null, key = "";
    return (s) => {
      const now = `${s.w} ${s.h}`; if (now !== key) { key = now; G.free(near); near = G.target(s.w, s.h); }
      B.open(near); draw(s, { ...s.base({}), uEye: [s.spot.x, s.h - s.spot.y, s.spot.r * 9], uMoon: MOON, uLeast: Math.max(1, s.w / 900) }); B.close(near);
      ring(s.base({ uTails: near, uShow: 1 })); G.finish(FINISH);
    };
  }

  // ---------- L'arrivée ----------
  // La déchirure : ce que les queues ont touché s'ouvre, puis s'élargit un peu tout seul ; à la fin, une onde part de la photo.
  const TEAR = /* glsl */ `uniform sampler2D uOld, uFox; uniform vec4 uRump; uniform float uStep, uWave, uFar; out vec4 o;
void main() { vec2 u = gl_FragCoord.xy / uRes, d = 230. * uStep / uRes * uRes.y / 900.; float v = texture(uOld, u).r; for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708 + .4; v = max(v, texture(uOld, u + d * vec2(cos(a), sin(a))).r - uStep * 1.5); }
  v = min(1., v + uStep * .55 * step(.04, v)); vec2 b = u * uSize_ - uRump.xy, p = u * uSize_ - uSpot.xy; v = max(v, smoothstep(.35, .85, texture(uFox, u).a) * smoothstep(.62, .95, dot(b, uRump.zw)) * smoothstep(.42, .60, dot(b, uRump.zw) / (length(b) * length(uRump.zw) + 1e-4))); v = max(v, smoothstep(0., -.10, length(p) / uFar - uWave)); o = vec4(v); }`.replace("uniform float uStep", "uniform vec2 uSize_; uniform float uStep");
  const TOGETHER = /* glsl */ `${RING}\n${WIND}
uniform sampler2D uSky, uMid, uNear, uTear, uFox; uniform float uFar, uWave, uOpen, uPan, uEnd;
vec4 render(vec2 p) {
  vec2 u = gl_FragCoord.xy / uRes, q = gl_FragCoord.xy / uRes.y; float far = length(p);
  // La nuit est un tissu : à ses bords déchirés, elle s'effile en fils de soie couchés dans le sens de la course, chacun à sa longueur.
  float lay = (q.y + q.x * .34 + .010 * sin(q.x * 9. + q.y * 5.)) * 210., one = floor(lay), across = abs(fract(lay) - .5) * 2., tear = texture(uTear, u).r, age = tear - .10 - .62 * pow(hash(one * 1.7), 1.6) * (.7 + .3 * noise(vec2(q.x * 3., one)));
  float thread = 1. - smoothstep(-.06, .16, age), night = mix(1., smoothstep(thread, thread - .45, across - .02), smoothstep(.03, .12, tear)) * step(tear, .97), disc = smoothstep(1.02, 1., far); night *= 1. - disc * uOpen;
  float edge = smoothstep(.10, .45, tear) * (1. - across * .8) * (.35 + .65 * hash(one * 3.1));
  vec2 g = vec2(.035 + u.x * .93, u.y); vec4 mid = texture(uMid, g + gust(u, .08, 1.) + vec2(uPan * .4, 0)), near = texture(uNear, g + gust(u, .0, 1.5) + vec2(uPan, 0)); vec3 c = texture(uSky, u).rgb; c = c * (1. - mid.a) + mid.rgb;
  for (int i = 0; i < 5; i++) { float n = float(i), g = uT * (.5 + .1 * n) + n * 4.; vec2 at = (vec2(uRes.x / uRes.y * (.16 + .19 * n) + .03 * cos(g), .20 + .13 * hash(n + 4.) + .025 * sin(g * 1.3)) * uRes.y - uSpot.xy) / uSpot.z; vec4 w = wisp(p, at, .10, n + 9.) * smoothstep(.0, .06, uP - .012 * n); c = c * (1. - w.a) + w.rgb; }
  c = mix(c, warm() * .62 + vec3(.10, .07, .05), edge * .72); vec4 back = vec4(c, 1.) * night;
  vec4 fox = texture(uFox, u); vec4 o_ = fox + back * (1. - fox.a); near *= night; o_ = near + o_ * (1. - near.a);
  // L'onde : un anneau de fils d'or qui s'écarte de la photo.
  float w = far * uSpot.z / uFar - uWave, a = atan(p.y, p.x + 1e-4), rays = pow(noise(vec2(a * 90., 3.)), 6.); o_.rgb += warm() * (exp(-w * w * 90000.) * .05 + exp(-w * w * mix(420., 3000., hash(floor(a * 90.)))) * rays * .8) * step(.001, uWave) * smoothstep(.75, .15, uWave) * (1. - disc);
  o_.rgb += vec3(1., .85, .6) * disc * uOpen * (1. - uOpen) * .8;
  return uEnd > 0. ? around(p, o_) : o_;
}`;
  // La course, en fractions d'écran, puis en rayons de photo : [x, y, z] à intervalles réguliers.
  const START = 0.02, BEAT = 0.09;
  function arrival(G) {
    const { B, rig, tails, draw } = crowned(G), sky = G.raw(K.SKY), tear = G.raw(TEAR), all = G.shader(TOGETHER), fur = B.pack(K.coat(17000), 5);
    let fox = null, key = "", night = null, holes = null, wide = [1, 1];
    const spline = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    return (s) => {
      const { w, h } = s, S = [s.spot.x, h - s.spot.y], r = s.spot.r, now = `${w} ${h}`;
      if (now !== key) {
        key = now; G.free(fox); fox = G.target(w, h); night?.free();
        night = K.night(G, B, sky, s, { unit: h, moon: [S[0] / h, S[1] / h, r / h * 1.0], land: 0.26, gate: [w / h * 0.80, 0.285, 0.12], seed: 4, fields: {
          far: [{ base: h * 0.10, count: 900, tall: 0.22, plumes: 26, depth: 0 }], near: [{ base: -h * 0.03, count: 620, tall: 0.22, plumes: 15, depth: 0.6 }, { base: -h * 0.09, count: 240, tall: 0.28, plumes: 6, depth: 1, seed: 9 }] } });
        if (!holes) { wide = [Math.round(w / 2), Math.round(h / 2)]; holes = [G.target(...wide), G.target(...wide)]; }
      }
      const p = s.p, L = s.length, keys = [[1.34 * w, 0.27 * h, -0.55 * h], [1.10 * w, 0.29 * h, -0.32 * h], [0.86 * w, 0.33 * h, -0.05 * h], [0.63 * w, 0.40 * h, 0.16 * h], [0.43 * w, 0.52 * h, 0.16 * h], [mix(S[0], 0.43 * w, 0.42), S[1] - 0.05 * h, 0], [S[0] + 0.30 * r, S[1] + 0.12 * r, 0], [S[0] - 0.12 * r, S[1] - 0.02 * r, 0], [S[0] - 0.3 * r, S[1] - 0.1 * r, 0]];
      const where = (q) => { const x = clamp((q - START) / BEAT, 0, 7.999), i = Math.floor(x), k = (n) => keys[clamp(i + n, 0, 8)]; return [0, 1, 2].map((e) => spline(k(-1)[e], k(0)[e], k(1)[e], k(2)[e], x - i)); }, speed = (q) => V.sub(where(q + 0.012), where(q - 0.012));
      const run = p < 0.64, leap = seg(p, 0.36, 0.55), gone = seg(p, 0.585, 0.64), size = mix(0.40 * h, 0.66 * r, ease.both(leap)), x = (0.42 - p) * L, phase = 0.47 - 1.85 * (x + Math.sqrt(x * x + 0.004)) / 2 + 0.10 * leap;
      const moon = V.unit(V.mix(V.unit([(S[0] - 0.55 * w) / h, 0.75, -0.40]), MOON, seg(p, 0.55, 0.80))), u = { ...s.base({}), uMoon: moon, uLeast: 1 };
      let rump = [0, 0, 0, 0];
      B.open(fox);
      if (run) {
        const at = where(p), v = speed(p), F = V.unit([v[0], v[1] * 0.8, v[2] + 0.42 * Math.abs(v[0]) * (1 - leap)]), side = V.unit(V.cross(F, [0, 1, 0])), up = V.cross(side, F), turn = ([a, b, c]) => V.add(V.add(V.add([0, 0, 0], F, a), up, b), side, c);
        const place = { at: ([a, b, c]) => V.add(at, turn([a, b - 0.72, c]), size), turn, scale: size }, pose = K.gallop(phase), body = K.dress(rig, pose, place), tail = place.at(body.tail), back = V.unit(turn(body.back)); rump = [tail[0], tail[1], back[0] / size, back[1] / size];
        K.stream(rig, { from: place.at(V.add(body.tail, body.back, -0.07)), back: turn(body.back), trail: (n) => V.unit(V.sub([0, 0, 0], speed(Math.max(START + 0.01, p - n * 0.10)))), size, long: mix(1.95, 1.15, ease.both(leap)) * (1 - 0.7 * gone), phase, open: 1.12 - 0.35 * leap });
        B.load(rig); const f = { ...u, uEye: [w * 0.5, h * 0.5, h * 1.7], uFade: 1 - gone };
        for (const i of [0, 8, 1, 7, 2, 6, 3, 5, 4]) { B.skin({ ...f, uThin: 1.35, uShade: 0.5 }, TAIL + i); B.skin({ ...f, uThin: 0.80 }, TAIL + i); B.hair(tails, { ...f, uWide: size / 150, uLoose: 0.10, uOut: 0.9 }, i * PER, PER); }
        B.skin(f, 0, 8, true); B.hair(fur, { ...f, uWide: size / 260 }, 0, fur.count, true);
      }
      if (p > 0.60) { const go = (i) => seg(p, 0.60 + 0.010 * CROWN_ORDER.indexOf(i), 0.82 + 0.008 * CROWN_ORDER.indexOf(i)); draw(s, { ...u, uEye: [...S, r * 9] }, { grow: (i) => ease.out(go(i)), whip: (i) => 1.5 * Math.sin(go(i) * 9) * (1 - go(i)) ** 2, born: seg(p, 0.68, 0.88) }); }
      B.close(fox);
      const wave = ease.both(seg(p, 0.57, 0.88)) * 1.12;
      tear(s.base({ uOld: holes[0], uFox: fox, uSize_: [w, h], uStep: s.dt, uRump: rump, uWave: wave, uFar: s.far }), holes[1]); holes.reverse();
      all(s.base({ uSky: night.sky, uMid: night.mid, uNear: night.near, uTear: holes[0], uFox: fox, uFar: s.far, uWave: wave, uOpen: ease.both(seg(p, 0.57, 0.68)), uPan: 0.03 - 0.06 * p, uEnd: p > 0.6 ? 1 : 0, uShow: seg(p, 0.62, 0.78) }));
      G.finish(FINISH);
    };
  }

  I42.signature.add("kitsune", {
    time: 3200, colour: "#f3d9a4", span: 2.1, fine: 1.2, ground: "#04050f", cover: "#1c2250",
    make(G, kind) { G.image("studio", I42.studio); return kind === "cover" ? K.banner(G) : kind === "arrive" ? arrival(G) : frame(G); },
  });
})();
