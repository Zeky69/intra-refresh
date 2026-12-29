// Kitsune : la nuit de l'arrivée et de la bannière. Un paysage d'estampe : lune basse, crêtes dans la brume, un torii au loin, et un champ de susuki (hautes herbes à plumeaux).
// Peinte une seule fois en deux couches (loin, devant) ; le vent les fait bouger au moment de les poser.
(() => {
  const I42 = globalThis.I42, K = I42.signature.kitsune, { roll } = K;
  const SKY = /* glsl */ `uniform float uUnit, uSeed, uLand; uniform vec3 uMoonAt, uGate; out vec4 o;
// Une bande de brume d'estampe : longue, aux bouts ronds, pleine en haut et fondue vers le bas.
float haze(vec2 p, float y, float a, float b, float r) { float x = clamp(p.x, a + r, b - r); float d = length(vec2(p.x - x, p.y - y)) - r; return smoothstep(.004, -.004, d) * mix(.16, 1., smoothstep(-r, r, p.y - y)); }
float ridge(float x, float n, float rough) { return noise(vec2(x * 1.3 + n, n)) * .62 + noise(vec2(x * 3.7 + n * 2., n)) * .26 * rough + noise(vec2(x * 11. + n, n)) * .07 * rough + noise(vec2(x * 34. + n, n)) * .02 * rough; }
float bar(vec2 p, vec2 a, vec2 b) { vec2 q = max(a - p, p - b); return max(q.x, q.y); }
void main() {
  vec2 p = gl_FragCoord.xy / uUnit; float top = uRes.y / uUnit; vec3 hue = uTint.rgb / max(max(uTint.r, max(uTint.g, uTint.b)), .05);
  float far = length((p - uMoonAt.xy) * vec2(.8, 1.)); vec3 pale = mix(vec3(1., .86, .62), hue, uTint.a * .6), blue = mix(vec3(.019, .026, .088), hue * .036 + vec3(.008, .009, .020), uTint.a * .7);
  vec3 c = mix(blue * .85, blue * .12, smoothstep(uLand - .05, top * 1.05, p.y)) + pale * (.022 * exp(-far * far * 5.) + .085 * exp(-far * 8.));
  vec2 g = p * 46. + uSeed; float star = hash(floor(g)); c += vec3(.8, .85, 1.) * smoothstep(.10, .0, length(fract(g) - .5 - (hash2(floor(g)) - .5) * .6)) * step(.972, star) * (star - .97) * 14. * smoothstep(uLand + .1, uLand + .4, p.y);
  // La lune : un disque net, à peine marqué.
  float d = length(p - uMoonAt.xy) - uMoonAt.z, disc = smoothstep(.0022, -.0022, d); vec2 m = (p - uMoonAt.xy) / uMoonAt.z; float sea = smoothstep(.42, .74, fbm(m * 1.7 + 3.1)); c = mix(c, pale * (1.02 - .30 * sea - .16 * dot(m, m)), disc);
  for (int i = 0; i < 4; i++) { float n = float(i) + uSeed, w = .34 + .5 * hash(n + 2.), x = uMoonAt.x + (hash(n + 5.) - .5) * 1.5, y = uMoonAt.y + uMoonAt.z * (float(i) * .62 - 1.05) + (hash(n) - .5) * .05; float a = haze(p, y, x - w, x + w, .016 + .014 * hash(n + 9.)); c = mix(c, blue * (.42 + .3 * hash(n)) + pale * .030 * exp(-far * 3.), a * .92); }
  // Les crêtes, de plus en plus sombres, chacune noyée à son pied.
  for (int i = 0; i < 3; i++) { float k = float(i), y = uLand + .235 - k * .085 + (ridge(p.x * (1. + k * .45), uSeed * 3. + k * 17., 1. + k) - .5) * (.30 - k * .05), a = smoothstep(.002, -.002, p.y - y), foot = smoothstep(.0, .24 - k * .03, y - p.y); vec3 r = mix(blue * (.36 - .11 * k), blue * (1.1 - .15 * k) + pale * .035 * exp(-far * far * 2.), foot); r += pale * .05 * smoothstep(.006, .0, y - p.y) * exp(-far * far * 3.); c = mix(c, r, a);
    // Le torii, entre deux crêtes : le seul rouge du paysage.
    if (i == 2 && uGate.z > 0.) { vec2 q = (p - uGate.xy) / uGate.z; q.x = abs(q.x); float bend = q.x * q.x * .10, s = bar(q - vec2(q.y * -.05, 0), vec2(.36, -.2), vec2(.44, .92)); s = min(s, bar(q - vec2(0, bend), vec2(0, .92), vec2(.74, 1.02))); s = min(s, bar(q, vec2(0, .66), vec2(.55, .735))); s = min(s, bar(q, vec2(0, .7), vec2(.045, .95))); float a = smoothstep(.012, -.012, s), low = smoothstep(.55, -.05, q.y); vec3 red = mix(vec3(.62, .055, .022), vec3(.95, .22, .08), smoothstep(.9, 1.02, q.y - bend)); red = mix(red, vec3(.02, .014, .04), smoothstep(.985, 1.0, q.y - bend) * .8); c = mix(c, mix(red * .62, blue * .9, low), a); } }
  c = mix(c, blue * .75 + pale * .05 * exp(-far * far * 2.5), smoothstep(uLand + .09, uLand - .02, p.y) * (.55 + .45 * noise(vec2(p.x * 1.5 + uSeed, p.y * 9.))) * .85); c *= mix(1., .16, smoothstep(uLand, uLand - .34, p.y));
  o = vec4(c, 1.);
}`;
  // Un champ : des feuilles et des plumeaux. depth 0 (loin) à 1 (tout près) ; keep(x) de 0 à 1 : la hauteur permise à cet endroit.
  function field({ w, base, unit, count, tall, plumes, depth, seed, keep = () => 1 }) {
    const list = [], r = (n) => roll(n + seed);
    for (let i = 0; i < count; i++) { const x = (i + r(i * 1.3)) / count * w * 1.06 - w * 0.03, k = keep(x / w), long = tall * unit * (0.35 + 0.65 * r(i * 2.1)) * k; list.push([x, base - unit * 0.02, (r(i * 3.7) - 0.5) * 0.7, long, (r(i * 4.3) - 0.42) * 1.9, unit * (0.0028 + 0.0050 * r(i * 5.9)) * (0.6 + 0.9 * depth), r(i * 6.1), depth]); }
    for (let i = 0; i < plumes; i++) { // une tige qui ploie, puis une centaine de soies qui retombent du même côté
      const n = i * 11.3 + 500, x = (i + 0.15 + 0.7 * r(n)) / plumes * w, k = keep(x / w), long = tall * unit * (0.95 + 0.45 * r(n + 1)) * k, lean = (r(n + 2) - 0.35) * 0.35, bend = (0.35 + 0.65 * r(n + 3)) * (r(n + 4) > 0.25 ? 1 : -1), size = unit * (0.075 + 0.055 * r(n + 5)) * (0.55 + 0.75 * depth);
      if (k < 0.25) continue;
      list.push([x, base - unit * 0.02, lean, long, bend * 0.7, unit * 0.0042 * (0.6 + 0.7 * depth), 0.9, depth]);
      for (let j = 0; j < 74; j++) { const v = 0.70 + 0.30 * r(n + j * 0.17), b = lean + bend * 0.7 * 0.5 * v * v, here = [x + Math.sin(b) * long * v, base - unit * 0.02 + Math.cos(b) * long * v], open = (r(n + j * 0.31) - 0.5) * 0.9 * (1.25 - v); list.push([...here, lean + bend * 0.75 * v * v + open + bend * 0.2, size * (0.55 + 0.6 * r(n + j * 0.71)) * (1.5 - v * 0.7), bend * (0.7 + 0.9 * r(n + j * 0.43)), unit * 0.0021 * (0.7 + 0.8 * depth), r(n + j * 0.9), 2 + depth]); }
    }
    return list;
  }
  // Prépare les couches. Rend { far, near } ; « near » est transparente.
  function night(G, B, sky, s, { unit, moon, land, gate, fields, seed }) {
    const [far, near, one] = [G.target(s.w, s.h), G.target(s.w, s.h), G.target(s.w, s.h)], at = { ...s.base({}), uMoonAt: [moon[0] * unit, moon[1] * unit], uReach: unit * 0.62, uLeast: 1.1 };
    sky(s.base({ uUnit: unit, uSeed: seed, uLand: land, uMoonAt: moon, uGate: gate }), one);
    const sow = (list, to) => { B.open(to); for (const one of list) B.grass(B.pack(field({ w: s.w, unit, seed, ...one }), 7, B.blades), at); B.close(to); };
    sow(fields.near, near); const mid = G.target(s.w, s.h); sow(fields.far, mid);
    return { sky: one, far, near, mid, free() { for (const t of [one, far, near, mid]) G.free(t); } };
  }
  // Le vent : une rafale qui traverse le champ, plus forte en haut des tiges. À coller dans un nuanceur : gust(u, hauteur du sol) rend le décalage de lecture.
  const WIND = /* glsl */ `vec2 gust(vec2 u, float land, float force) { float up = max(0., u.y - land), t = uT; return vec2((sin(u.x * 7. - t * 1.7) * .6 + sin(u.x * 17. - t * 2.9 + 1.) * .25 + sin(u.x * 41. - t * 4.1) * .08) * up * up * .055 * force, 0); }`;
  Object.assign(K, { SKY, night, WIND });
})();
