// Baleine céleste : l'eau qui jaillit. Des centaines de gouttes lancées, qui retombent ; proches, elles fusionnent en une seule nappe,
// découpée ensuite en aplats cernés d'encre, comme une éclaboussure dessinée à la main.
(() => {
  const I42 = globalThis.I42, B = I42.signature.baleine, MOST = 6;
  // Une gerbe : [x, y, départ, durée du jet], [largeur, vitesse, ouverture, penché], [grosseur, pesanteur, vie, nombre 0-1].
  const VERT = `in vec4 aSeed; in vec4 aMore; uniform vec4 uJet[${MOST * 3}], uView; uniform float uNow; out vec2 vC; flat out vec3 vK;
void main() { int i = gl_VertexID % 6, j = int(aMore.w) * 3; vec2 c = vec2(i == 1 || i == 2 || i == 4 ? 1. : -1., i == 2 || i == 4 || i == 5 ? 1. : -1.); vec4 a = uJet[j], b = uJet[j + 1], d = uJet[j + 2];
  float age = uNow - a.z - aSeed.x * a.w, life = d.z * (.55 + .65 * aSeed.y); vC = c; vK = vec3(0); if (d.w <= 0. || aMore.z > d.w || age < 0. || age > life) { gl_Position = vec4(2.); return; }
  float k = age / life, side = aSeed.z * 2. - 1., speed = b.y * (.30 + .85 * aMore.x * aMore.x) * (1. - .45 * abs(side)), ang = side * b.z + b.w; vec2 v = vec2(sin(ang), cos(ang)) * speed, p = a.xy + vec2(side * b.x * (.5 + .5 * aMore.y), 0.) + v * age - vec2(0., .5 * d.y * age * age); v.y -= d.y * age;
  float r = d.x * (.35 + 1.05 * aSeed.w * aSeed.w) * smoothstep(0., .10, k) * pow(1. - k, .55), l = length(v), long_ = 1. + min(l * .55 / max(b.y, .1), 1.) * (1.2 + 1.6 * aMore.y); vec2 t = v / max(l, 1e-4), n = vec2(-t.y, t.x);
  p += (t * c.x * long_ + n * c.y / sqrt(long_)) * r; vK = vec3(k, aMore.y, 1.); gl_Position = vec4((p - uView.xy) / uView.zw * 2. - 1., 0., 1.); }`;
  const FRAG = `in vec2 vC; flat in vec3 vK; out vec4 o; void main() { float d = 1. - dot(vC, vC); if (d <= 0. || vK.z < .5) discard; d *= d; o = vec4(d, d * (1. - vK.x * .7), d * vK.y, 0.); }`;
  const random = I42.signature.anime.random;
  // Rend la nappe : splash(gerbes, temps, vue, toile).
  B.splash = (G, count = 900) => {
    const draw = G.mesh(VERT, FRAG, () => {
      const R = random(9), a = new Float32Array(count * 24), b = new Float32Array(count * 24);
      for (let i = 0; i < count; i++) { const s = [R(), R(), R(), R()], m = [R(), R(), R(), i % MOST]; for (let k = 0; k < 6; k++) { a.set(s, (i * 6 + k) * 4); b.set(m, (i * 6 + k) * 4); } }
      return { aSeed: [4, a], aMore: [4, b] };
    });
    return (jets, uNow, uView, to) => { const list = new Float32Array(MOST * 12); jets.slice(0, MOST).forEach((j, i) => list.set(j, i * 12)); draw({ uJet: list, uNow, uView }, to); };
  };
  // La nappe en aplats : à poser par-dessus. u : place dans la toile ; sun : le côté chaud.
  B.WATER = /* glsl */ `uniform sampler2D uField;
vec4 splash(vec2 u, vec2 sun) {
  vec2 e = 2. / vec2(textureSize(uField, 0)); vec4 f = texture(uField, u); if (f.r < .06) return vec4(0);
  float x = texture(uField, u + vec2(e.x, 0)).r - texture(uField, u - vec2(e.x, 0)).r, y = texture(uField, u + vec2(0, e.y)).r - texture(uField, u - vec2(0, e.y)).r; vec2 n = -vec2(x, y) * 1.5;
  float fresh = f.g / f.r, grain = f.b / f.r, w = max(fwidth(f.r), .01), l = dot(n, normalize(vec2(-.35, .8))) + (grain - .5) * .7 - .10 * min(f.r, 3.); float a = smoothstep(.17 - w * .5, .17 + w * .5, f.r);
  vec3 c = water(1.); c = mix(c, water(2.), cut(-.50, l, .02)); c = mix(c, water(3.), cut(-.16, l, .02)); c = mix(c, water(4.), cut(.10, l, .02)); c = mix(c, mix(hex(0xffb48c), water(4.), uTint.a), cut(.95, dot(n, normalize(sun + 1e-3)), .03) * .7 * min(1., length(sun) * 9.));
  c = mix(c, water(4.), smoothstep(.34, .30, f.r) * .75); c = mix(water(0.), c, smoothstep(.215 - w * .5, .215 + w * .5, f.r)); return vec4(pose(c), 1.) * a;
}`;
})();
