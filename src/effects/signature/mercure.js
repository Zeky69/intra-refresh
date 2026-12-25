// Signature « Liquid metal » : du chrome liquide. La surface est une somme de formes rondes qui se fondent l'une dans l'autre ;
// sa pente exacte donne le reflet d'un vrai studio photo. L'écran est noyé, le métal se rassemble en dôme, puis s'ouvre en anneau.
(() => {
  const I42 = globalThis.I42;
  const { seg, mix, ease } = I42.signature.tools;
  const CODE = /* glsl */ `
uniform float uPool, uBulge, uRing, uWide, uSea, uLoose, uDrops, uFull; uniform vec2 uLook;
// Toutes les formes sont des hauteurs au carré : une boule de rayon w vaut w² - d². Le maximum adouci les soude comme de vraies gouttes.
float join(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return max(a, b) + h * h * k * .25; }
float wave(vec2 q) { // de grands plis lents, tordus par eux-mêmes
  vec2 w = vec2(noise(vec3(q * .55, uT * .9)), noise(vec3(q * .55 + 7.3, uT * .9 + 3.)));
  return noise(vec3(q * .42 + w * 2.3, uT * .6)) + .32 * noise(vec3(q * 1.1 + w * 3.1, uT * .9 + 9.));
}
float height2(vec2 p) {
  float far = length(p), a = atan(p.y, p.x), f = -9.;
  // L'anneau : une épaisseur vivante, plus lourde en bas.
  float w = uWide * (1. + .20 * sin(a * 2. - uT * .9) + .13 * sin(a * 3. + uT * 1.3 + 1.) + .07 * sin(a * 7. - uT * 2.1) - .16 * sin(a));
  if (uFull < .5 || uPool < 1.) { float d = far - uRing; f = w * w - d * d; }
  // Les gouttes : elles se détachent, font un tour, et reviennent se fondre.
  for (int i = 0; i < 7; i++) {
    float n = float(i), life = fract(uT * (.105 + .03 * hash(n + 2.)) + hash(n + 5.)), up = sin(life * 3.14159);
    float turn = hash(n + 9.) * TAU + uT * (.22 + .2 * hash(n)) * (i % 2 == 0 ? 1. : -1.), out_ = uRing + up * up * (.30 + .24 * hash(n + 4.));
    float size = (.055 + .06 * hash(n + 7.)) * (.55 + .45 * up) * uDrops * uWide / .155; vec2 c = vec2(cos(turn), sin(turn)) * out_; c.y -= up * .05;
    f = join(f, size * size - dot(p - c, p - c), .012 * uDrops + .0001);
  }
  if (uPool > 0.) {
    // La nappe : son bord recule vers la photo, en langues inégales.
    float tongue = (noise(vec3(p / max(far, .01) * 2.2, uT * .5)) - .5) * .62 + (noise(vec3(p / max(far, .01) * 5., uT * .9)) - .5) * .2 * smoothstep(1.2, 6., uPool);
    float border = uPool * (1. + tongue * uLoose), d = max(0., far - max(0., border - uBulge));
    float pool = uBulge * uBulge - d * d;
    if (uSea > 0.) pool += (wave(p * .62) - .62) * uSea * smoothstep(-.2, 1., pool);
    f = join(f, pool, .12);
    // Les gouttes laissées derrière, qui filent rattraper la nappe.
    for (int i = 0; i < 16; i++) {
      float n = float(i), turn = n * 2.39996 + .4, chance = hash(n + 31.), lag = 1.06 + chance * chance * .95 * uLoose, size = (.12 + .5 * pow(hash(n + 12.), 2.5)) * min(1., uPool * .2);
      turn += (hash(n + 3.) - .5) * .9;
      vec2 way = vec2(cos(turn), sin(turn)), q = p - way * uPool * lag; float along = dot(q, way); float tail = clamp(along / (size * 3.4), 0., 1.); q -= way * tail * size * 3.4; size *= 1. - tail * .72; // une larme, étirée par la vitesse
      f = join(f, size * size - dot(q, q), .10);
    }
  }
  return f;
}
vec4 render(vec2 p) {
  float px = 1. / uSpot.z, e = px * .75;
  float f = height2(p), shade = 0.;
  if (f < -.9) return vec4(0);
  vec2 slope = vec2(height2(p + vec2(e, 0)) - height2(p - vec2(e, 0)), height2(p + vec2(0, e)) - height2(p - vec2(0, e))) / (2. * e);
  float inside = clamp(.5 + f / max(length(slope) * px, 1e-5), 0., 1.);
  // L'ombre portée sur la page.
  float under = height2(p + vec2(-.05, .09));
  shade = smoothstep(-.09, .03, under) * .55;
  if (inside <= 0.) return vec4(0, 0, 0, shade);
  float h = sqrt(max(f, 0.));
  vec3 n = normalize(vec3(-slope * .5, h + .012)), eye = normalize(vec3(p * mix(.10, .055, uFull), -1.));
  vec3 r = reflect(eye, n);
  mat2 yaw = rot(.55 + uLook.x * .5 + uT * .05), nod = rot(-.18 + uLook.y * .35);
  vec3 d = r; d.yz = nod * d.yz; d.xz = yaw * d.xz;
  float rim = pow(1. - clamp(n.z, 0., 1.), 4.);
  // Un miroir, avec un rien de couleur dans les bords comme sur une goutte de mercure.
  float soft = .10 + rim * .4; vec3 c = studio(d, soft);
  vec3 split = vec3(studio(normalize(d + vec3(.020, .012, 0)), soft).r, c.g, studio(normalize(d - vec3(.020, .012, 0)), soft).b);
  c = mix(c, split, .8);
  c = c * mix(vec3(.80, .84, .90), vec3(1), rim) + mix(.02, .13, smoothstep(-.4, .9, r.y)) * vec3(.85, .92, 1.);
  // Ce que le métal se cache à lui-même : les pentes tournées vers le bas voient la page sombre.
  c *= mix(.30, 1., smoothstep(-.35, .45, r.z + .35 * r.y));
  vec3 sun = normalize(vec3(-.45 + uLook.x * .6, .75 + uLook.y * .4, .62));
  c += vec3(1., .97, .92) * (pow(max(dot(r, sun), 0.), 380.) * 16. + pow(max(dot(r, sun), 0.), 40.) * .5);
  c = tinted(c, .88);
  return vec4(c * inside, max(inside, shade * (1. - inside)));
}`;

  // Noyé, puis rassemblé : le bord de la nappe (pool) et son épaisseur (bulge) finissent en une boule, qui s'ouvre en anneau.
  function path(p, s) {
    const far = s.far / s.spot.r, pull = ease.both(seg(p, 0.16, 0.7)) ** 1.15, open = seg(p, 0.7, 1);
    const pool = mix(far * 1.75, 1.22, pull), spring = 1 - Math.exp(-6.2 * open) * Math.cos(open * 13);
    return {
      pool: open > 0 ? 0 : pool, bulge: mix(1.1, 1.22, pull), ring: open > 0 ? spring * 1.12 : 0, wide: open > 0 ? mix(1.22, 0.155, ease.fast(Math.min(1, open * 1.5))) : 0.4,
      sea: 1.5 * (1 - pull ** 3), loose: seg(p, 0.12, 0.3), drops: seg(p, 0.8, 1),
    };
  }
  I42.signature.add("mercure", {
    time: 1500, colour: "#c9ced6", span: 1.85, fine: 1.5, ground: "#8b8f96",
    make(G, kind) {
      G.image("studio", I42.studio);
      const draw = G.shader(CODE);
      return (s) => {
        const at = kind === "arrive" ? path(s.p, s) : { pool: 0, bulge: 1, ring: 1.12, wide: 0.155 * s.force, sea: 0, loose: 0, drops: 1 };
        draw(s.base({ uPool: at.pool, uBulge: at.bulge, uRing: at.ring, uWide: at.wide, uSea: at.sea, uLoose: at.loose, uDrops: at.drops, uFull: kind === "arrive" ? 1 : 0, uLook: [s.look.x, s.look.y] }));
        G.finish({ bloom: 0.16, gain: 0.98, spread: 0.5 });
      };
    },
  });
})();
