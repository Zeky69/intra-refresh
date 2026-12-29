// Koï : le cadre. Les deux carpes tournent autour de la photo, tête-bêche ; la queue de chacune rejoint la tête de l'autre et ferme l'anneau. L'arrivée et la bannière sont dans leurs fichiers.
(() => {
  const I42 = globalThis.I42, K = I42.signature.koi, { roll } = K;
  // Le chemin, en rayons de photo : plus serré à gauche, où la carte coupe, plus large en haut, en bas et à droite. Angles d'écran, y vers le bas.
  const RING = K.loop((a) => { const c = Math.cos(a), s = Math.sin(a), r = 1.245 + 0.065 * c + 0.025 * s * s; return [c * r, s * r]; });
  const LONG = 2.10, LAP = 46, START = 226 * Math.PI / 180; // corps, secondes par tour, où est la blanche à t = 3
  const head = (fish, t) => RING.from(START) - (t - 3) / LAP * RING.long + fish * RING.long * 0.5; // elles avancent, l'angle diminue
  const squeeze = (x) => 1 - 0.50 * K.soft(0.45, 1.15, -x); // à gauche, les voiles se resserrent
  // Les gouttes, autour : [x, y, rayon, direction].
  function drops(out, t, x, y, r) { for (let i = 0; i < 9; i++) { const life = (t * 0.10 + roll(i + 0.2)) % 1, a = (roll(i + 0.5) + i / 9) * 6.283 - t * 0.05, d = 1.40 + 0.10 * roll(i + 0.7) + 0.05 * life; out.set([x + Math.cos(a) * d * r, y + Math.sin(a) * d * r, r * (0.010 + 0.016 * roll(i + 0.9)) * Math.sin(life * Math.PI) ** 0.5, -10], i * 4); } return out; }

  // L'eau du cadre : des lames d'eau en arc, l'ombre des carpes, un fil de lune au bord de la photo ; la photo flotte au-dessus.
  const WATER = K.INK + /* glsl */ `uniform sampler2D uFish; uniform float uSee, uHole; out vec4 o; // uSee : l'eau, de rien à tout ; uHole : la photo passe devant
void main() {
  vec2 uv = gl_FragCoord.xy / uRes, p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) - vec2(uSpot.x, uRes.y - uSpot.y); p /= uSpot.z; float l = length(p), px = 1.2 / uSpot.z, g = uT * .05; vec2 d = p / max(l, .001);
  float far = abs(l - 1.21 - .055 * d.x), room = smoothstep(.36, .10, far) - 1.6 * (1. - uSee); vec2 e = rot(g) * d; float wob = .02 * sin(atan(d.y, d.x) * 5. + uT * .5);
  float n1 = noise(vec3(e * 1.4, (l + wob) * 11. - uT * .05)), n2 = noise(vec3(e * 1.9 + 9., (l - wob) * 24. - uT * .12)); vec4 c = vec4(0.);
  float a = cut(n1 - mix(1.02, .50, room), max(fwidth(n1) * 1.3, .004)) * .88; c = vec4(sea(0x16407a) * a, a);
  a = cut(n2 - mix(1.06, .70, room), max(fwidth(n2) * 1.3, .004)); c = mix(c, vec4(sea(0x58a0dc), 1.), a * .85);
  float crest = noise(vec3(e * 1.7 + 4., 2. + uT * .1)); a = cut(crest * .022 - .006 - .03 * (1. - uSee) - abs(l - 1.012 - .010 * crest), px); c = mix(c, vec4(hex(0xe6eefa), 1.), a);
  a = cut((noise(vec3(e * 1.5 + 20., uT * .07)) - .5) * .035 - .03 * (1. - uSee) - abs(l - 1.50 - .02 * sin(atan(d.y, d.x) * 3. + uT * .3)), px); c = mix(c, vec4(sea(0x7fbbe8), 1.), a * .8);
  float sh = texture(uFish, uv + vec2(-.018, .034) * uSpot.z / uRes).a; c = mix(c, vec4(sea(0x071020), 1.), sh * .62);
  // Sous les voiles, un bleu de nuit et un liseré : invisibles sur une page sombre, ils tiennent la soie blanche sur une page claire.
  vec2 q = 2.2 * max(1., uSpot.z / 260.) / uRes; float rim = 0.; for (int i = 0; i < 8; i++) { float b = float(i) * .7854; rim = max(rim, texture(uFish, uv + vec2(cos(b), sin(b)) * q).a); }
  vec4 f = texture(uFish, uv); float veil = max(f.a * .62, rim * .80 * (1. - f.a)) * uSee; c = c * (1. - veil) + vec4(sea(0x182a56), 1.) * veil; c = c * (1. - f.a) + f; c *= cut(l - .985 * uHole, px); o = vec4(light(c.rgb), c.a); }`;

  // Le cadre à l'instant t ; l'arrivée s'en sert pour finir au même endroit.
  function pose(out, form, t, { x, y, r }) {
    for (const f of [0, 1]) { const at = head(f, t); K.swim(out, f, LONG * r, (d) => { const p = RING.at(at + d / r); return [x + p[0] * r, y + p[1] * r, squeeze(p[0])]; }, t, { sway: 0.62 }); form.set([LONG * r, t, 0, 0.92], f * 4); }
  }
  const lineOf = (L) => K.clamp(L / 640, 0.55, 1.9);
  Object.assign(K, { RING, LONG, squeeze, head, pose, ringDrops: drops, FRAME: WATER, lineOf });

  function frame(G) {
    const S = K.shoal(), fish = G.mesh(K.VERTEX, K.PAINT, S.arrays), water = G.raw(WATER), bones = new Float32Array(K.KNOTS * 8), form = new Float32Array(8), wet = K.none(), ready = K.warm(G, [fish], [water]); let T = null;
    const draw = (s) => {
      ready();
      const { w, h, t } = s, at = { x: s.spot.x, y: s.spot.y, r: s.spot.r }; if (T?.w !== w || T.h !== h) { G.free(T); T = G.target(w, h); }
      pose(bones, form, t, at); drops(wet, t, at.x, at.y, at.r);
      fish(s.base({ uSize: [w, h], uMove: [0, 0, 0, 0], uShade: 0, uTuck: 1, uLine: lineOf(LONG * at.r), uSpine: bones, uForm: form, uDrop: wet }), T);
      water(s.base({ uFish: T, uSee: 1, uHole: 1 })); G.finish(K.FINISH);
    };
    return Object.assign(draw, { ready });
  }
  I42.signature.add("koi", { time: 3300, colour: "#e63c1f", span: 1.84, fine: 1.2, ground: "#040812", cover: "#081226", make: (G, kind) => (kind === "cover" && K.banner ? K.banner(G) : kind === "arrive" && K.arrival ? K.arrival(G) : frame(G)) });
})();
