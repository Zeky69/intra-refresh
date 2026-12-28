// Signature « Golden repair » (kintsugi). Une plaque de céramique couvre l'écran ; elle se fend depuis la photo, l'or coule dans les fentes,
// puis les éclats s'envolent un à un et se recollent en anneau autour de la photo. Les matières sont dans kintsugi-matiere.js.
(() => {
  const I42 = globalThis.I42;
  const { seg, ease } = I42.signature.tools;
  const { MATTER, CRACKS } = I42.signature.kintsugi;
  const SEATS = 15, GOLDEN = 11; // un éclat perdu est remplacé par de l'or plein

  // ---------- L'anneau ----------
  // Sa forme est calculée une fois : pente (rg), or (b) et numéro de l'éclat (a). Ensuite, seule la lumière change.
  const FORM = /* glsl */ `${CRACKS(SEATS)}
uniform float uForce; out vec4 o;
float rimIn(vec2 w) { return 1.012 + (noise(w * 2.2 + 3.) - .5) * .014; }
float rimOut(vec2 w) { return 1.335 + .075 * (uForce - 1.) + (noise(w * 1.4 + 9.) - .5) * .05; }
float relief(vec2 p, out float metal, out float who) {
  float far = length(p); vec2 w = p / max(far, .01); float a = rimIn(w), b = rimOut(w), t = clamp((far - a) / (b - a), 0., 1.);
  float body = pow(max(0., 1. - pow(abs(t * 2. - 1.), 3.6)), .6) * .105; // le profil d'un bord d'assiette
  vec2 k = crack(p, 1.); who = k.y; vec4 seat = uSeat[int(k.y)];
  body += dot(p - seat.xy, (seat.zw - .5) * .10) + (hash(who + 3.) - .5) * .012; // recollé à la main : chaque éclat penche un rien
  body += (noise(p * 5.) - .5) * .012 + sin(far * 150. + noise(p * 4.) * 5.) * .0007; // les tours du potier
  float wide = (.017 + .020 * noise(p * 4.3 + 2.) + .010 * noise(p * 17.)) * (.75 + .25 * uForce), full = who == ${GOLDEN}. ? 1. : 0.;
  metal = max(smoothstep(wide, wide - .006, k.x), full);
  float bead = sqrt(max(0., wide * wide - k.x * k.x)) * .85 + full * (.010 + (noise(p * 13.) - .5) * .030);
  return body + bead; }
void main() { vec2 p = (gl_FragCoord.xy - uSpot.xy) / uSpot.z; float e = .8 / uSpot.z, m, w, x, y; float h = relief(p, m, w);
  o = vec4((relief(p + vec2(e, 0), x, y) - relief(p - vec2(e, 0), x, y)) / (2. * e), (relief(p + vec2(0, e), x, y) - relief(p - vec2(0, e), x, y)) / (2. * e), m, w); }`;
  const RING = /* glsl */ `${MATTER}
uniform sampler2D uForm, uOver; uniform float uForce, uGrow, uHeat, uFull;
float rimIn(vec2 w) { return 1.012 + (noise(w * 2.2 + 3.) - .5) * .014; }
float rimOut(vec2 w) { return 1.335 + .075 * (uForce - 1.) + (noise(w * 1.4 + 9.) - .5) * .05; }
vec4 ring(vec2 p) {
  float far = length(p); vec2 w = p / max(far, .01); float px = 1. / uSpot.z, a = rimIn(w), b = rimOut(w), t = (far - a) / (b - a);
  // L'ombre sur la page, et une plus fine sur la photo.
  vec2 q = p + vec2(-.045, .060); float under = length(q), dark = smoothstep(b + .16, b - .04, under) * smoothstep(a - .16, a + .05, under) * .62 * smoothstep(.2, 1., uGrow);
  float in_ = smoothstep(-px, px, far - a) * smoothstep(px, -px, far - b); if (in_ <= 0.) return vec4(0, 0, 0, dark);
  vec4 f = texelFetch(uForm, ivec2(gl_FragCoord.xy), 0); float turn = hash(f.a + 21.), here = smoothstep(turn * .7, turn * .7 + .10, uGrow), fresh = (1. - smoothstep(turn * .7 + .1, turn * .7 + .42, uGrow)) * here;
  vec3 n = normalize(vec3(-f.xy, 1.)), eye = normalize(vec3(p * .22, -1.)); float thin = smoothstep(.17, .0, min(t, 1. - t)) * .9;
  vec3 c = glaze(n, eye, p * 1.3 + hash(f.a) * .4, thin, hash(f.a + 5.), 0.); vec3 g = gold(n, eye, p);
  float hot = clamp(uHeat + fresh * .9, 0., 1.); c = mix(c, g + molten(hot) * .8, f.b) + molten(hot) * .012 * (1. - f.b);
  in_ *= here; return vec4(c * in_, max(in_, dark * (1. - in_)));
}
vec4 render(vec2 p) {
  vec4 c = length(p) < 1.75 && uGrow > 0. ? ring(p) : vec4(0);
  if (uFull > .5) { vec4 over = texture(uOver, gl_FragCoord.xy / uRes); c = over + c * (1. - clamp(over.a, 0., 1.)); }
  return c;
}`;

  // ---------- La plaque et ses éclats ----------
  const FLY = /* glsl */ `
in vec3 aSpot, aNormal; in vec4 aPiece, aSpin; in float aEdge;
uniform vec2 uSize; uniform vec3 uSpot; uniform float uP, uFarthest;
out vec3 vSheet, vNormal, vWorld; out vec4 vPiece; out float vEdge;
mat3 turn(vec3 a, float r) { float c = cos(r), s = sin(r), t = 1. - c; return mat3(t * a.x * a.x + c, t * a.x * a.y + s * a.z, t * a.x * a.z - s * a.y, t * a.x * a.y - s * a.z, t * a.y * a.y + c, t * a.y * a.z + s * a.x, t * a.x * a.z + s * a.y, t * a.y * a.z - s * a.x, t * a.z * a.z + c); }
void main() {
  vec2 from = aPiece.xy - uSpot.xy; float far = length(from), wait = .33 + .27 * pow(far / uFarthest, .8) + .035 * aPiece.z, k = clamp((uP - wait) / (.20 + .05 * aPiece.w), 0., 1.);
  float in_ = k * k * (3. - 2. * k), pull = in_ * in_, up = sin(3.14159 * min(1., k * 1.15));
  // Il se décolle, tourne autour de la photo et vient prendre sa place dans l'anneau.
  float a = atan(from.y, from.x) + pull * (.5 + .9 * aPiece.z), r = mix(far, uSpot.z * 1.17, pull), size = mix(1., min(1., uSpot.z * .28 / (30. + far * .22)), in_);
  mat3 m = turn(normalize(aSpin.xyz), aSpin.w * .75 * in_ * (1. - pull * .3));
  vec3 mid = vec3(uSpot.xy + vec2(cos(a), sin(a)) * r, up * (70. + 210. * aPiece.w));
  vec3 at = mid + m * vec3(aSpot.xy - aPiece.xy, aSpot.z) * size; float zoom = 1100. / max(200., 1100. - at.z);
  vec2 to = (at.xy - uSize * .5) * zoom + uSize * .5;
  gl_Position = vec4(to / uSize * 2. - 1., -at.z / 2000., 1.); if (k >= 1.) gl_Position = vec4(2, 2, 2, 1);
  vSheet = aSpot; vNormal = m * aNormal; vWorld = at; vPiece = vec4(aPiece.xy, k, aPiece.w); vEdge = aEdge;
}`;
  const PIECE = /* glsl */ `${MATTER}
in vec3 vSheet, vNormal, vWorld; in vec4 vPiece; in float vEdge; uniform float uFront; uniform vec2 uSize; out vec4 o;
void main() {
  if (vEdge > 1e4 && vPiece.z <= 0.) discard;
  vec3 n = normalize(vNormal), eye = normalize(vec3((vWorld.xy - uSize * .5) / 900., -1.)); vec2 q = vSheet.xy / uSpot.z;
  if (n.z < 0.) n = -n;
  float far = length(vSheet.xy - uSpot.xy), past = uFront - far * (.85 + .3 * hash(vPiece.xy)); // la fente, puis l'or qui la suit
  float wide = min(uSpot.z * .055, 1.3 + uSpot.z * (.016 + .022 * noise(q * 3.4) + .010 * noise(q * 14.))) * smoothstep(0., uSpot.z * 1.6, past);
  vec2 wave = vec2(noise(q * .8), noise(q * .8 + 4.)) - .5, skin = vec2(noise(q * 7.), noise(q * 7. + 4.)) - .5; vec3 m = normalize(n + vec3(wave * .06 + skin * .010, 0));
  vec3 c;
  if (vEdge > 1e4) c = mix(vec3(.055, .030, .020) * (.5 + 1.2 * noise(q * 30. + vSheet.z)) * (.4 + max(0., m.y + m.x * -.5)), gold(m, eye, q + vSheet.z * .02), smoothstep(-2., 3., vSheet.z + (noise(q * 9.) - .5) * 16.)); // la tranche : la terre, et l'or qui a débordé
  else {
    float soft = 1. - smoothstep(0., 9., vEdge - wide); c = glaze(m, eye, q * .42, 0., hash(vPiece.xy) * smoothstep(0., 80., past), 1.) * (1. - .35 * soft * step(.01, past));
    // Un long reflet qui glisse sur l'émail.
    vec2 z = vSheet.xy / uSize.y; float ray = z.x * .75 + z.y + m.x * 1.2 + m.y * 1.2 - .35 - uP * 2.3; c += vec3(.55, .70, 1.) * (exp(-ray * ray * 9.) * .020 + exp(-pow(ray - .42, 2.) * 60.) * .012);
    c = mix(c, vec3(0), smoothstep(1.6, .2, vEdge) * smoothstep(0., 20., past));
    float metal = smoothstep(wide, wide - 1.2, vEdge) * step(.5, wide), heat = exp(-max(0., past - uSpot.z * .6) / (uSpot.z * 2.6)) * smoothstep(.34, .0, vPiece.z);
    c = mix(c, gold(normalize(m + vec3(0, .25, 0)), eye, q) + molten(heat) * .9, metal) + molten(heat) * exp(-max(0., vEdge - wide) / (uSpot.z * .10)) * .10 * step(.5, wide);
  }
  o = vec4(c, 1.);
}`;

  const roll = (n) => { const x = Math.sin(n * 91.7 + 2.3) * 43758.5453; return x - Math.floor(x); };
  const seats = new Float32Array(SEATS * 4);
  for (let i = 0; i < SEATS; i++) {
    const small = i > 9, a = ((i % 10) + (small ? 0.45 : 0) + (roll(i) - 0.5) * 0.75) * (small ? 1.3 : 0.6283), r = small ? (i % 2 ? 1.33 : 1.04) : 1.17 + (roll(i + 30) - 0.5) * 0.18;
    seats.set([Math.cos(a) * r, Math.sin(a) * r, roll(i + 50), roll(i + 80)], i * 4);
  }

  I42.signature.add("kintsugi", {
    time: 1800, colour: "#1d3557", span: 1.75, fine: 1.35, ground: "#0a0e16", cover: "#1d3a66",
    make(G, kind) {
      G.image("studio", I42.studio);
      if (kind === "cover") return I42.signature.kintsugi.banner(G);
      const full = kind === "arrive", form = G.raw(FORM), draw = G.shader(RING);
      const pieces = full ? G.mesh(FLY, PIECE, () => I42.signature.shatter(G.plan.w, G.plan.h, G.plan.spot.x, G.plan.h - G.plan.spot.y, { first: 46, step: 1.62, many: 6, rough: 5.5 }), { solid: true }) : null;
      let shape = null, sheet = null, key = "";
      return (s) => {
        const now = JSON.stringify([s.w, s.h, s.spot, s.force]);
        if (now !== key) {
          key = now;
          if (shape?.w !== s.w || shape.h !== s.h) { G.free(shape); G.free(sheet); shape = G.target(s.w, s.h, { near: true }); sheet = full ? G.target(s.w, s.h) : null; }
          form(s.base({ uSeat: seats, uForce: s.force }), shape);
        }
        const look = [s.look.x + Math.sin(s.t * 0.5) * 0.30, s.look.y + Math.sin(s.t * 0.37 + 1) * 0.12];
        if (full && s.p < 0.9) {
          const { w, h, spot } = G.plan;
          pieces({ ...s.base({}), uSpot: [spot.x, h - spot.y, spot.r], uSize: [w, h], uFarthest: Math.hypot(Math.max(spot.x, w - spot.x), Math.max(spot.y, h - spot.y)), uFront: seg(s.p, 0.05, 0.33) ** 1.5 * s.far * 1.75, uLook: [look[0] + (s.p - 0.3) * 0.9, look[1]] }, sheet);
        }
        draw(s.base({ uForm: shape, uOver: sheet ?? shape, uFull: full && s.p < 0.9 ? 1 : 0, uForce: s.force, uGrow: full ? seg(s.p, 0.46, 0.86) : 1, uHeat: full ? 0.5 * (1 - ease.both(seg(s.p, 0.78, 0.98))) : 0, uLook: look }));
        G.finish({ bloom: full ? 0.22 : 0.16, gain: 1.05, spread: 0.55 });
      };
    },
  });
})();
