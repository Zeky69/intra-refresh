// Signature « Crumpled paper » : la bannière. Un paysage de papiers déchirés, posés l'un sur l'autre, chacun avec son froissage, son âme
// blanche et son ombre. Tout est calculé une fois ; ensuite, seule la lumière bouge.
(() => {
  const I42 = globalThis.I42;
  const { mix } = I42.signature.tools;
  const { LIGHT, sheet } = I42.signature.paper;
  const LAYERS = 5;
  // Ce qui est posé où : la couleur et l'ombre (rgb, a), puis la pente et l'âme du papier.
  const SHARED = /* glsl */ `
uniform sampler2D uPleat; uniform vec3 uSun, uDeep, uMid, uPale; uniform float uSeed, uUnit, uTall;
float hill(int i, float x) { float n = float(i), k = n / ${LAYERS - 1}.; // la ligne déchirée du papier i ; i = 0 est au fond
  float big = noise(vec2(x * mix(.75, 1.05, k) + n * 7.3 + uSeed, n)) - .5, mid = noise(vec2(x * 2.7 + n * 3.1 + uSeed, n + 9.)) - .5;
  return mix(.80, .10, k) * uTall + big * mix(.62, .34, k) + mid * .16 + (noise(vec2(x * 11., n + uSeed)) - .5) * .030; }
float rag(vec2 p, float n) { return (noise(p * vec2(34., 34.) + n * 5.) - .5) * .014 + (noise(p * 90. + n) - .5) * .008; }
// Distance au bord du papier i, positive dedans ; le dernier, i = -1, est le disque.
float sheetAt(int i, vec2 p) {
  if (i < 0) { vec2 d = p - vec2(uSun.x, clamp(hill(2, uSun.x) + .12, .52 * uTall, uTall - .20)); float a = atan(d.y, d.x); return uSun.z * (1. + (noise(vec2(cos(a), sin(a)) * 1.6 + uSeed) - .5) * .12) - length(d) + rag(p, 40.); }
  float e = .01, y = hill(i, p.x), s = (hill(i, p.x + e) - hill(i, p.x - e)) / (2. * e); return (y - p.y) / sqrt(1. + s * s) + rag(p, float(i)); }
vec4 pleats(vec2 p, int i) { float n = float(i) + 2.; vec2 q = rot(n * 1.9) * p * (1.05 + .12 * n) + n * 3.7; vec4 f = texture(uPleat, fract(q / 6.4)); f.xy = f.xy * rot(n * 1.9); return f; }
// Le papier visible ici : son numéro, la distance à son bord, l'ombre de ceux de devant.
void pile(vec2 p, out int who, out float edge, out float shade) {
  who = -2; edge = 1.; shade = 1.;
  for (int i = ${LAYERS - 1}; i >= -1; i--) { // du plus proche au plus lointain, la lune devant les deux du fond
    int id = i == 1 ? -1 : i < 1 ? i + 1 : i; float d = sheetAt(id, p);
    if (d > 0.) { who = id; edge = d; return; }
    vec2 way = vec2(-.045, .050); float from = sheetAt(id, p + way * -1.); shade *= 1. - .62 * exp(-max(0., -from) / .055) * smoothstep(-.35, 0., d); shade *= 1. - .35 * exp(d / .012);
  }
}
vec2 spot() { return gl_FragCoord.xy / uUnit; }
`;
  const COLOURS = /* glsl */ `${SHARED} out vec4 o; ${LIGHT}
void main() { vec2 p = spot(); int who; float edge, shade; pile(p, who, edge, shade); float k = float(max(who, 0)) / ${LAYERS - 1}.;
  vec3 skin = who == -2 ? uDeep * .55 : who == -1 ? uPale : mix(mix(uDeep, uMid, smoothstep(0., .8, k)), uMid * .55, smoothstep(.72, 1., k));
  vec4 f = who == -2 ? pleats(p, 9) : pleats(p, who); float fibre = noise(p * 120.) * .5 + noise(p * 46. + 3.) * .5;
  skin *= 1. + grain(p * 1.6) * .16 + clamp(-f.a * .012, -.12, .10);
  float core = smoothstep(.006 + .024 * fibre, .002, edge) * step(-1.5, float(who)); // l'âme : blanche, en fibres inégales
  skin = mix(skin, mix(uPale, vec3(.86, .84, .80), .55) * (.62 + .4 * fibre), core * .92);
  o = vec4(skin, shade); }`;
  const SLOPES = /* glsl */ `${SHARED} out vec4 o;
void main() { vec2 p = spot(); int who; float edge, shade; pile(p, who, edge, shade); vec4 f = who == -2 ? pleats(p, 9) : pleats(p, who);
  float e = .004; vec2 up = who == -2 ? vec2(0) : vec2(sheetAt(who, p + vec2(e, 0)) - sheetAt(who, p - vec2(e, 0)), sheetAt(who, p + vec2(0, e)) - sheetAt(who, p - vec2(0, e))) / (2. * e);
  o = vec4(f.xy * .19 + up * exp(-edge / .020) * .9, smoothstep(.2, -1.4, f.b), 1.); }`; // le bord se relève un peu
  const LIVE = /* glsl */ `${LIGHT} uniform sampler2D uColours, uSlopes; uniform vec2 uLook;
vec4 render(vec2 p) { vec2 u = gl_FragCoord.xy / uRes; vec4 c = texture(uColours, u), s = texture(uSlopes, u);
  vec3 n = normalize(vec3(-s.xy, 1.)); float far = length((u - vec2(.5 + uLook.x * .5, .75)) * vec2(1.2, 1.)); // la lampe éclaire surtout devant elle
  return vec4(paper(n, c.rgb, lamp(uLook), c.a * (1. - .25 * s.z)) * mix(1.30, .62, smoothstep(.1, 1., far)), 1.); }`;

  I42.signature.paper.banner = (G) => {
    const bake = sheet(G), colours = G.raw(COLOURS), slopes = G.raw(SLOPES), draw = G.shader(LIVE);
    let pleat = null, skin = null, slope = null, key = "";
    return (s) => {
      const own = s.base({}).uTint, now = JSON.stringify([s.w, s.h, s.unit, s.room, s.seed, own]);
      if (now !== key) {
        key = now;
        G.free(skin); G.free(slope);
        [skin, slope] = [G.target(s.w, s.h), G.target(s.w, s.h)];
        pleat ??= bake(1024, 1024, [0, 0, 6.4, 6.4]);
        // Sans couleur choisie : des papiers bleu nuit et une lune crème.
        const c = own.slice(0, 3), top = Math.max(...c, 0.02), pure = c.map((v) => v / top), grey = (v, k) => mix(v, 0.5, k);
        const [uDeep, uMid, uPale] = own[3] ? [pure.map((v) => 0.012 + v * 0.05), pure.map((v) => 0.03 + v * 0.17), pure.map((v) => grey(v, 0.45) * 0.72 + 0.10)] : [[0.012, 0.020, 0.042], [0.050, 0.088, 0.165], [0.70, 0.60, 0.44]];
        const bright = 0.2126 * uMid[0] + 0.7152 * uMid[1] + 0.0722 * uMid[2];
        if (bright > 0.09) for (let k = 0; k < 3; k++) uMid[k] *= 0.09 / bright; // un papier clair reste assez sombre pour le texte blanc
        const all = s.base({ uPleat: pleat, uSeed: (s.seed % 97) * 1.7, uUnit: s.unit, uTall: s.h / s.unit, uSun: [(s.room.x * s.w) / s.unit, 0, 0.24], uDeep, uMid, uPale });
        colours(all, skin); slopes(all, slope);
      }
      draw(s.base({ uColours: skin, uSlopes: slope, uLook: [s.look.x + Math.sin(s.t * 0.22) * 0.28, s.look.y + Math.sin(s.t * 0.17 + 1) * 0.12] }));
      G.finish({ bloom: 0, gain: 1.1 });
    };
  };
})();
