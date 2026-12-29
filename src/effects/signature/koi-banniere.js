// Koï : la bannière. La blanche et la noire tournent lentement autour du reflet de la lune ; il se brise et se recompose, une goutte tombe de temps en temps.
(() => {
  const I42 = globalThis.I42, K = I42.signature.koi, { mix, roll } = K;
  const WATER = K.INK + K.POND + /* glsl */ `uniform sampler2D uFish, uDecor, uGhost; uniform vec4 uAt, uDrip, uNose; uniform float uBroken; out vec4 o; // uAt : centre, échelle ; uDrip : goutte (x, y, âge, force) ; uNose : les deux museaux
void main() {
  vec2 uv = gl_FragCoord.xy / uRes, p = (vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) - uAt.xy) / uAt.z, bend = vec2(0.); float edge = uAt.x / uAt.z;
  float rings = ripple(p - uNose.xy, 27., uT * .22, .85, 2.6, 1., bend); rings = max(rings, ripple(p - uNose.zw, 27., uT * .22 + .5, .75, 2.6, 2., bend));
  rings = max(rings, ripple(p - vec2(-edge * .47, -95.), 24., uT * .13, .50, 3.4, 3., bend)); rings = max(rings, ripple(p - vec2(-edge * .82, 40.), 21., uT * .11, .48, 3.4, 4., bend));
  // La goutte : un train de trois cercles qui s'élargit.
  vec2 e = p - uDrip.xy; float el = length(e), front = uDrip.z * 62., wave = exp(-pow((el - front + 22.) / 26., 2.)) * uDrip.w; bend += e / max(el, 1.) * sin((el - front) * .22) * wave * 13.;
  for (int i = 0; i < 3; i++) { float r = front - float(i) * 17.; rings = max(rings, step(4., r) * cut(3.4 / (1. + float(i) * .5) * uDrip.w * (1.7 * noise(vec3(e / max(el, 1.) * 1.2, float(i) * 3.7 + 40.)) - .35) - abs(el - r), 1.) * uDrip.w); }
  vec3 c = pond(p, bend, 106., 0., uBroken, 1.);
  float px = uAt.z; c = mix(c, sea(0x122a52), texture(uGhost, uv + bend * px / uRes * .5).a * .72); // une troisième ombre, loin dessous
  c = mix(c, sea(0x050b1c), shadow(uFish, uv + (vec2(-17., 30.) + bend * .6) * px / uRes) * .78); c = mix(c, sea(0x02040a), texture(uDecor, uv + vec2(-8., 13.) * px / uRes).a * .72);
  c = mix(c, sea(0x9cc6ec), rings * .72);
  vec4 d = texture(uDecor, uv + bend * vec2(1., -1.) * .22 * px / uRes), f = texture(uFish, uv); c = c * (1. - d.a) + d.rgb * mix(.86, 1., smoothstep(.0, .5, uv.x)); c = c * (1. - f.a) + f.rgb;
  float dot_ = cut(5. * (1. - uDrip.z * 5.) - el, 1.) * step(uDrip.z, .2); c = mix(c, vec3(1.), dot_);
  c *= mix(.86, 1., smoothstep(.10, .62, uv.x)); o = vec4(light(c), 1.); }`;

  // Le chemin : un stade un peu pincé, pour que les corps dessinent des S. Unité : la bannière de 430 de haut.
  const LAKE = K.loop((a) => { const c = Math.cos(a), s = Math.sin(a), x = 146 * Math.tanh(c * 2.6) + 138 * c; return [x, s * (130 - 18 * Math.exp(-((x / 120) ** 2)))]; });
  const LONG = 372, LAP = 52, DEEP = K.loop((a) => [Math.cos(a) * 250 + 40 * Math.sin(a), Math.sin(a) * 92]), EVERY = 7.4;

  K.banner = (G) => {
    const S = K.shoal(), D = K.sheets(), Z = K.shoal({ fishes: [0], fine: 0.4, drops: 0 }), fish = G.mesh(K.VERTEX, K.PAINT, S.arrays), ghost = G.mesh(K.VERTEX, K.PAINT, Z.arrays), still = G.mesh(K.STILL, "#define STILL\n" + K.PAINT, D.arrays), water = G.raw(WATER);
    const bones = new Float32Array(K.KNOTS * 8), form = new Float32Array(8), far = new Float32Array(K.KNOTS * 8), low = new Float32Array(8), dry = K.none(), ready = K.warm(G, [fish, ghost, still], [water]); let T = null, key = "", laid = "";
    // Le décor, depuis le bord gauche : feuilles, fleur, pétales tombés.
    function lay(edge) {
      const x = (k) => k * Math.min(1, edge / 1040); K.leaf(D, [x(40), 26], 88, 0.7, 3); K.leaf(D, [x(92), 392], 104, -0.6, 1); K.leaf(D, [x(246), 424], 66, -2.2, 2); K.leaf(D, [x(352), 372], 44, 2.4, 5); K.leaf(D, [x(520), -8], 58, 1.9, 4); K.leaf(D, [x(596), 14], 27, 0.2, 7);
      K.drop(D, [x(60), 372], 7); K.drop(D, [x(118), 420], 4.5); K.drop(D, [x(262), 408], 5); K.drop(D, [x(535), 18], 4); K.lotus(D, [x(214), 338], 58, 0.3); K.petal(D, [x(604), 296], 34, 2.7); K.petal(D, [x(452), 250], 30, 0.5); K.petal(D, [x(655), 66], 27, -0.7);
    }
    const draw = (s) => {
      ready(); const { w, h, t, room } = s, k = Math.min(h / 430, w / 760), at = [Math.min(room.x * w, w - 374 * k), h * 0.5 - 4 * k], u = (o) => s.base({ uSize: [w, h], uMove: [0, 0, 1, 0], uShade: 0, uTuck: 0, uLine: K.lineOf(LONG * k), uSpine: bones, uForm: form, uDrop: dry, ...o }), now = JSON.stringify([w, h, at, s.base({}).uTint]);
      if (now !== key) { // les cibles et le décor, une seule fois
        key = now; if (T) Object.values(T).forEach(G.free); T = { fish: G.target(w, h), decor: G.target(w, h), ghost: G.target(Math.ceil(w / 3), Math.ceil(h / 3)) };
        if (!laid) { laid = "1"; lay(at[0] / k); still.refill(); } still(u({ uMove: [0, h * 0.5 - 215 * k, k, k * 1.0] }), T.decor);
      }
      const nose = []; for (const f of [0, 1]) { const start = LAKE.from(200 * Math.PI / 180) - (t - 3) / LAP * LAKE.long + f * LAKE.long * 0.5; K.swim(bones, f, LONG * k, (d) => { const p = LAKE.at(start + d / k); return [at[0] + p[0] * k, at[1] + p[1] * k, 1 - 0.42 * Math.max(K.soft(50, 125, Math.abs(p[1])), 0.7 * K.soft(170, 270, p[0])), Math.max(K.soft(40, 110, Math.abs(p[1])), K.soft(170, 260, p[0]))]; }, t, { sway: 1 }); form.set([LONG * k, t, 0, 1], f * 4); nose.push(...LAKE.at(start - 6)); }
      fish(u({}), T.fish);
      const deep = 200, q = DEEP.from(3.6) - t * 13; K.swim(far, 0, deep * k, (d) => { const p = DEEP.at(q + d / k); return [at[0] * 0.44 + p[0] * k, at[1] + p[1] * k - 10 * k]; }, t * 0.8, { sway: 1.2 }); low.set([deep * k, t * 0.8, 0, 1]); ghost(u({ uShade: 1, uSpine: far, uForm: low }), T.ghost);
      // Les gouttes : la première près de la lune, les suivantes un peu partout.
      const n = Math.floor((t + 5.8) / EVERY), age = (t + 5.8) - n * EVERY, spot = n % 3 === 1 ? [-190 + 60 * roll(n), 30 * (roll(n + 0.4) - 0.5)] : n % 3 === 2 ? [40 * (roll(n) - 0.5), 60 * (roll(n + 0.3) - 0.5)] : [-at[0] / k * (0.4 + 0.3 * roll(n)), 200 * (roll(n + 0.6) - 0.5)];
      const force = Math.exp(-age * 0.62) * K.soft(EVERY, EVERY - 1.5, age), hit = n % 3 === 2 ? Math.exp(-(((age - 1.0) / 1.3) ** 2)) * K.soft(0, 0.8, age) : 0, broken = K.clamp(0.52 + 0.40 * Math.sin((t - 3) * 0.29 + 0.6) * Math.sin(t * 0.11 + 1.2) + 0.45 * hit, 0.06, 1);
      water(s.base({ uFish: T.fish, uDecor: T.decor, uGhost: T.ghost, uAt: [...at, k, 0], uDrip: [...spot, age, force], uNose: nose, uBroken: broken })); G.finish(K.FINISH);
    };
    return Object.assign(draw, { ready });
  };
})();
