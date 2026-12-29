// Koï : l'arrivée. Eau noire, la lune entière ; une goutte, puis deux ombres montent des profondeurs et tournent, de plus en plus vite. Le tourbillon s'ouvre, elles jaillissent,
// l'eau s'écarte jusqu'aux bords et découvre la page ; elles plongent vers la photo et se referment en anneau.
(() => {
  const I42 = globalThis.I42, K = I42.signature.koi, { mix, soft, roll, clamp } = K, { seg, ease } = I42.signature.tools;
  const WATER = K.INK + K.POND + /* glsl */ `uniform sampler2D uFish; uniform vec4 uEye, uDrip; uniform vec4 uMood; uniform float uDeep, uShown; out vec4 o; // uEye : centre, échelle, trou ; uMood : lune, tourbillon, éclats, brillance
void main() {
  vec2 uv = gl_FragCoord.xy / uRes, p = (vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) - uEye.xy) / uEye.z, bend = vec2(0.); float l = length(p), hole = uEye.w, px = 1.3 / uEye.z; vec2 d = p / max(l, 1.);
  // Le bord de l'eau : des langues qui tournent avec le tourbillon.
  vec2 v = rot(uMood.y * .55 + l * .004) * d; float amp = min(hole * .34, 62.), tongue = noise(vec3(v * 1.7, uT * .9)) - .5 + .45 * (noise(vec3(v * 4.2 + 5., uT * 1.3)) - .5), rim = l - hole - amp * tongue * 1.7; rim = hole > 0. ? rim : 999.;
  vec4 f = texture(uFish, uv); float sh = shadow(uFish, uv + vec2(-14., 26.) * uEye.z / uRes); vec4 c;
  if (rim < -90.) c = vec4(0.);
  else {
    vec2 e = p - uDrip.xy; float el = length(e), front = uDrip.z, wave = exp(-pow((el - front + 26.) / 34., 2.)) * uDrip.w; bend += e / max(el, 1.) * sin((el - front) * .17) * wave * 15.;
    vec3 w = pond(p, bend, uMood.x, uMood.y, uMood.z, uMood.w);
    for (int i = 0; i < 4; i++) { float r = front - float(i) * 21.; w = mix(w, sea(0xa9d0f2), step(4., r) * uDrip.w * .8 * cut(4.2 / (1. + float(i) * .5) * uDrip.w * (1.7 * noise(vec3(e / max(el, 1.) * 1.2, float(i) * 3.7 + 40.)) - .35) - abs(el - r), px)); }
    // Au bord : un creux d'encre, une lame claire, puis l'écume, découpée.
    float s = noise(vec3(v * 3.4 + 8., rim * .055 - uT * 1.2)), t = noise(vec3(v * 2.2 + 30., rim * .020));
    w = mix(w, sea(0x2f74bd), cut(34. * t - 4. - rim, px)); w = mix(w, sea(0x0b2148), cut(22. * t + 1. - rim, px)); w = mix(w, sea(0x6db4ea), cut(15. * s + 3. - rim, px)); w = mix(w, hex(0xf4f9ff), cut(11. * t + 1.5 - rim, px));
    w = mix(w, hex(0xeaf4ff), cut(s - .70 - smoothstep(0., 95., rim) * .30, max(fwidth(s) * 1.3, .004)) * step(0., rim));
    float wet = cut(rim, px); c = vec4(w * wet, wet);
    // Sous la lèvre, son ombre sur la page ; quelques filets d'eau s'en détachent.
    float under = (1. - wet) * exp(rim / 20.) * .60; c.a += under; float lace = cut(noise(vec3(v * 2.8 + 60., uT * .8)) * 5.5 - 2.6 - abs(rim + 15. + 14. * t), px) * step(8., hole); c = mix(c, vec4(mix(sea(0x6db4ea), hex(0xffffff), step(.5, t)), 1.), lace * (1. - wet));
  }
  c = mix(c, vec4(sea(0x050b1c), 1.), sh * .55 * (1. - uDeep)); f *= uShown; c = c * (1. - f.a) + f; o = vec4(light(c.rgb), c.a); }`;

  K.arrival = (G) => {
    const S = K.shoal(), fish = G.mesh(K.VERTEX, K.PAINT, S.arrays), water = G.raw(WATER), ring = G.raw(K.FRAME), bones = new Float32Array(K.KNOTS * 8), form = new Float32Array(8), wet = K.none(), { RING, LONG } = K, ready = K.warm(G, [fish], [water, ring]); let T = null;
    const LAND = 0.905, HIT = 0.030;
    const draw = (s) => {
      ready(); const { w, h, p, t } = s, r = s.spot.r, eye = [w * 0.5, h * 0.5], home = [s.spot.x, s.spot.y]; if (T?.w !== w || T.h !== h) { G.free(T); T = G.target(w, h); }
      // ---- La danse : où est le centre de l'anneau, sa taille, combien de tours il lui reste ----
      const rise = (q) => ease.both(seg(q, 0.05, 0.40)), hold = (q) => soft(0.395, 0.465, q) * (1 - soft(0.465, 0.52, q)), leap = (q) => 1 - (1 - seg(q, 0.462, 0.645)) ** 2.4, dive = (q) => ease.both(seg(q, 0.600, LAND));
      const size = (q) => { const big = Math.min(h * 0.40, w * 0.30), a = mix(h * 0.130, h * 0.225, rise(q)) * (1 - 0.20 * hold(q)); return Math.exp(mix(Math.log(mix(a, big, leap(q))), Math.log(r), dive(q))); };
      const centre = (q) => { const k = ease.both(seg(q, 0.575, LAND - 0.02)), bow = Math.sin(k * Math.PI) * 0.05 * h; return [mix(eye[0], home[0], k) + bow, mix(eye[1], home[1], k) + bow]; };
      const left = (q) => { const k = clamp(q / LAND); return 3.15 * (1 - k ** 2.5 * (1 + 2.5 * (1 - k))); }; // tours restants : lent, de plus en plus vite, puis il se pose
      const land = soft(0.78, LAND, p), lag = 0.050 * soft(0.05, 0.3, p) * (1 - soft(0.74, LAND, p));
      for (const f of [0, 1]) {
        const L = LONG * size(p), start = K.head(f, t);
        K.swim(bones, f, L, (d) => { const e = d / L, q = Math.max(0, p - lag * Math.max(0, e)), m = RING.at(start + Math.max(-2, left(q)) * RING.long + e * LONG), k = size(q), c = centre(q); return [c[0] + m[0] * k, c[1] + m[1] * k, mix(1, K.squeeze(m[0]), land)]; }, t + 0.6 * (1 - land) * Math.sin(p * 9), { sway: mix(1.15, 0.62, land) });
        form.set([L, t, 1 - soft(0.20, 0.43, p), mix(mix(0.75, 1.06, leap(p)), 0.92, land)], f * 4);
      }
      // ---- L'eau s'ouvre ----
      const far = Math.hypot(w, h) * 0.5 / (h / 520) * 1.55, open = seg(p, 0.448, 0.785), hole = open <= 0 ? 0 : far * (0.30 * (1 - (1 - open) ** 3) + 0.70 * open ** 2.6), unit = h / 520, mid = centre(Math.max(0, p - 0.03)), at = [mix(eye[0], mid[0], 0.45), mix(eye[1], mid[1], 0.45)];
      // ---- Les gouttes : la gerbe, puis celles du cadre ----
      wet.fill(0); K.ringDrops(wet, t, ...home, r); const calm = ease.out(seg(p, 0.84, 0.93)); for (let i = 0; i < 9; i++) wet[i * 4 + 2] *= calm;
      if (p < 0.85) for (let i = 0; i < K.DROPS; i++) { const born = 0.455 + 0.13 * roll(i + 0.1) ** 1.5, age = (p - born) * s.length; if (age <= 0 || age > 0.85) continue; const a = roll(i + 0.3) * 6.283 - 1.1 * age, k = age / 0.85, go = h * (0.10 + 0.20 * seg(born, 0.455, 0.6) + (0.55 + 0.55 * roll(i + 0.6)) * (1 - (1 - k) ** 2)), big = h * (0.005 + 0.013 * roll(i + 0.8) ** 2) * Math.sin(Math.PI * (0.12 + 0.88 * k)) ** 0.8; wet.set([eye[0] + Math.cos(a) * go, eye[1] + Math.sin(a) * go, big, a - 0.5], i * 4); }
      const u = (o) => s.base({ uSize: [w, h], uMove: [0, 0, 0, 0], uShade: 0, uTuck: land, uLine: K.lineOf(LONG * size(p)), uSpine: bones, uForm: form, uDrop: wet, ...o });
      fish(u({}), T);
      if (open < 1) {
        const age = Math.max(0, p - HIT) * s.length, spin = seg(p, 0.12, 0.60), swirl = 11 * spin ** 2.2;
        water(s.base({ uFish: T, uEye: [...at, unit, hole], uDrip: [0, 0, age * 290, p > HIT ? 1.15 * Math.exp(-age * 0.95) : 0], uDeep: 1 - soft(0.16, 0.40, p), uShown: soft(0.055, 0.17, p) * mix(0.80, 1, soft(0.17, 0.30, p)), uMood: [112 * (1 - soft(0.40, 0.50, p)) * (1 + 0.04 * rise(p)), swirl, clamp(0.02 + 0.45 * Math.exp(-(((age - 0.35) / 0.28) ** 2)) * (p > HIT ? 1 : 0) + soft(0.20, 0.42, p)), mix(-1.1, 2.3, soft(0.06, 0.48, p))] }));
      } else ring(s.base({ uFish: T, uSee: ease.out(seg(p, 0.80, 0.93)), uHole: ease.both(seg(p, 0.80, LAND)) }));
      G.finish(K.FINISH);
    };
    return Object.assign(draw, { ready });
  };
})();
