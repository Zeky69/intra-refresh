// Signature « Golden repair » : la bannière. La même céramique sombre, frappée à un endroit : les fentes partent du choc et l'or les remplit.
// La forme est calculée une fois ; ensuite, seule la lumière glisse sur l'or et l'émail.
(() => {
  const I42 = globalThis.I42;
  const { MATTER, CRACKS } = I42.signature.kintsugi;
  const SEATS = 34;
  const FORM = /* glsl */ `${CRACKS(SEATS)}
uniform vec2 uHit; uniform float uSeed, uUnit; out vec4 o;
float relief(vec2 p, out float metal, out float who, out float edge) {
  vec2 k = crack(p + uSeed, .85); who = k.y; edge = k.x; float far = length(p - uHit);
  // Épais près du choc, l'or s'affine en s'éloignant ; il fait des flaques aux carrefours.
  float wide = (.0055 + .0135 * exp(-far * 1.1)) * (.55 + .9 * noise(p * 4. + uSeed) + .5 * noise(p * 15.)), full = who < 4. && hash(who + floor(uSeed) + 3.) > .60 ? 1. : 0.;
  metal = max(smoothstep(wide, wide * .72, k.x), full);
  return (noise(p * 2.4 + uSeed) - .5) * .035 + sqrt(max(0., wide * wide - k.x * k.x)) * .95 + full * ((noise(p * 9.) - .5) * .040 + (noise(p * 22.) - .5) * .014); }
void main() { vec2 p = gl_FragCoord.xy / uUnit; float e = .8 / uUnit, m, w, d, x, y, z; relief(p, m, w, d);
  vec2 lean = (vec2(hash(w + 11.), hash(w + 17.)) - .5) * .085 * (1. - m); // chaque éclat est recollé un peu de travers
  o = vec4(lean.x + (relief(p + vec2(e, 0), x, y, z) - relief(p - vec2(e, 0), x, y, z)) / (2. * e), lean.y + (relief(p + vec2(0, e), x, y, z) - relief(p - vec2(0, e), x, y, z)) / (2. * e), m, w + clamp(d * 6., 0., .95)); }`;
  const LIVE = /* glsl */ `${MATTER} uniform sampler2D uForm; uniform float uUnit;
vec4 render(vec2 _) {
  vec2 p = gl_FragCoord.xy / uUnit, mid = p - uRes / uUnit * .5; vec4 f = texelFetch(uForm, ivec2(gl_FragCoord.xy), 0); float who = floor(f.a), near = fract(f.a);
  vec3 n = normalize(vec3(-f.xy, 1.)), eye = normalize(vec3(mid * .30, -1.));
  vec3 c = glaze(n, eye, p * 1.1 + hash(who) * .5, 0., hash(who + 5.), 1.) * (.62 + .38 * smoothstep(0., .12, near));
  // Un long reflet, brisé d'un éclat à l'autre : c'est lui qui dit que c'est du verre.
  float ray = mid.x * .55 + mid.y - uLook.x * 1.5 + (n.x + n.y) * 3.2; c += mix(vec3(.50, .66, 1.), uTint.rgb + .25, uTint.a * .6) * (exp(-ray * ray * 7.) * .055 + exp(-pow(ray - .50, 2.) * 60.) * .045);
  vec3 g = gold(n, eye, p * .9); float lit = .50 + .75 * exp(-pow(mid.x * .8 - uLook.x * 1.6, 2.) * 2.2);
  return vec4(mix(c, g * lit, f.b), 1.); }`;
  const roll = (n) => { const x = Math.sin(n * 57.3 + 1.7) * 43758.5453; return x - Math.floor(x); };
  I42.signature.kintsugi.banner = (G) => {
    const deep = (tint) => { const light = 0.2126 * tint[0] + 0.7152 * tint[1] + 0.0722 * tint[2], k = Math.min(1, 0.34 / Math.max(light, 0.01)); return [...tint.slice(0, 3).map((v) => v * k), tint[3]]; }; // un émail clair reste assez sombre pour le texte blanc
    const form = G.raw(FORM), draw = G.shader(LIVE);
    let shape = null, key = "";
    return (s) => {
      const wide = s.w / s.unit, tall = s.h / s.unit, now = JSON.stringify([s.w, s.h, s.unit, s.room, s.seed]), hit = [s.room.x * wide, (1 - s.room.y) * tall];
      if (now !== key) {
        key = now;
        G.free(shape);
        shape = G.target(s.w, s.h, { near: true });
        const seed = (s.seed % 89) * 0.37, seats = new Float32Array(SEATS * 4);
        // Des éclats serrés autour du choc, puis de plus en plus grands.
        for (let i = 0; i < SEATS; i++) {
          const a = i * 2.39996 + roll(i + seed) * 1.1, r = 0.05 + Math.max(wide, tall * 1.6) * 0.85 * (i / SEATS) ** 1.75 * (0.8 + 0.4 * roll(i + seed + 40));
          seats.set([hit[0] + Math.cos(a) * r * 1.25 + seed, hit[1] + Math.sin(a) * r * 0.8 + seed, 0, 0], i * 4);
        }
        form(s.base({ uSeat: seats, uHit: hit, uSeed: seed, uUnit: s.unit }), shape);
      }
      draw(s.base({ uTint: deep(s.base({}).uTint), uForm: shape, uUnit: s.unit, uLook: [s.look.x * 0.5 + Math.sin(s.t * 0.25) * 0.42, s.look.y * 0.5 + Math.sin(s.t * 0.19 + 1) * 0.10] }));
      G.finish({ bloom: 0, gain: 1.05 });
    };
  };
})();
