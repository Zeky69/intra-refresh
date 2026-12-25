// Signature « Crystal » : des cristaux taillés autour de la photo. Chaque pierre est un vrai solide à facettes : la lumière y entre,
// rebondit dedans et ressort séparée en couleurs. À l'arrivée, une plaque de glace se fend depuis la photo et éclate (cristal-glace.js).
(() => {
  const I42 = globalThis.I42;
  const { seg, ease, clamp } = I42.signature.tools;
  const COUNT = 30;
  const CODE = /* glsl */ `
uniform vec4 uBase[${COUNT}], uAxis[${COUNT}]; uniform sampler2D uOver; uniform float uFull, uFlash; uniform vec2 uLook;
// Une pierre : six faces, six pans de pointe, une base. Rend l'entrée ou la sortie exacte du rayon, et l'arête la plus proche.
struct Hit { float t; vec3 n; float edge; };
void frame(int i, out vec3 y, out vec3 x, out vec3 z) { y = uAxis[i].xyz; x = normalize(cross(y, vec3(.13, .21, 1.))); float a = float(i) * 1.7; vec3 w = cross(x, y); z = -sin(a) * x + cos(a) * w; x = cos(a) * x + sin(a) * w; }
void face(int k, float r, float len, float seed, out vec3 n, out float d) {
  if (k < 6) { float a = float(k) * 1.0472; n = vec3(cos(a), 0, sin(a)); d = r * (1. + .22 * sin(float(k) * 2.3 + seed)); }
  else if (k < 12) { float a = float(k) * 1.0472; float lean = .92 + .22 * sin(float(k) * 3.1 + seed * 2.); n = normalize(vec3(cos(a) * lean, .62, sin(a) * lean)); d = dot(n, vec3(0, len, 0)); }
  else { n = vec3(0, -1, 0); d = 0.; }
}
Hit enter(int i, vec3 o, vec3 d) {
  float r = uBase[i].w, len = uAxis[i].w; Hit h = Hit(1e9, vec3(0), 0.);
  if (len < .02) return h;
  vec3 x, y, z; frame(i, y, x, z); vec3 q = o - uBase[i].xyz; q = vec3(dot(q, x), dot(q, y), dot(q, z)); vec3 v = vec3(dot(d, x), dot(d, y), dot(d, z));
  float near = -1e9, far = 1e9, second = -1e9; vec3 best = vec3(0);
  for (int k = 0; k < 13; k++) { vec3 n; float w; face(k, r, len, float(i), n, w); float a = dot(n, v), b = w - dot(n, q);
    if (a < 0.) { float t = b / a; if (t > near) { second = near; near = t; best = n; } else second = max(second, t); } else if (b < 0.) return h; else far = min(far, b / max(a, 1e-6)); }
  if (near > far || near < 0.) return h;
  vec3 at = q + v * near; float edge = 1e9;
  for (int k = 0; k < 13; k++) { vec3 n; float w; face(k, r, len, float(i), n, w); if (dot(n, best) < .999) edge = min(edge, (w - dot(n, at)) / sqrt(max(1e-4, 1. - dot(n, best) * dot(n, best)))); }
  return Hit(near, best.x * x + best.y * y + best.z * z, edge);
}
// Le chemin de la lumière à l'intérieur : jusqu'à quatre rebonds, puis la sortie, une fois par couleur.
vec3 inside(int i, vec3 o, vec3 d, out float length_, out float crease) {
  float r = uBase[i].w, len = uAxis[i].w; vec3 x, y, z; frame(i, y, x, z);
  vec3 q = o - uBase[i].xyz; q = vec3(dot(q, x), dot(q, y), dot(q, z)); vec3 v = vec3(dot(d, x), dot(d, y), dot(d, z));
  vec3 sum = vec3(0); float left = 1.; length_ = 0.; crease = 0.;
  for (int b = 0; b < 4; b++) {
    float far = 1e9, next = 1e9; vec3 n = vec3(0);
    for (int k = 0; k < 13; k++) { vec3 m; float w; face(k, r, len, float(i), m, w); float a = dot(m, v); if (a > 1e-5) { float t = (w - dot(m, q)) / a; if (t < far) { next = far; far = t; n = m; } else next = min(next, t); } }
    far = max(far, 0.); q += v * far; length_ += far; crease += left * smoothstep(r * .10, 0., next - far) * .6;
    vec3 out_[3]; bool gone = true;
    for (int c = 0; c < 3; c++) { out_[c] = refract(v, -n, 1.36 + float(c) * .045); if (dot(out_[c], out_[c]) < .5) gone = false; }
    if (gone) {
      float f = .05 + .95 * pow(1. - clamp(dot(v, n), 0., 1.), 5.); vec3 lit;
      for (int c = 0; c < 3; c++) { vec3 w = out_[c].x * x + out_[c].y * y + out_[c].z * z; w.xz = rot(.5 + uLook.x * .7) * w.xz; w.yz = rot(uLook.y * .4) * w.yz; lit[c] = studio(w, .04)[c]; }
      sum += left * (1. - f) * lit; left *= f;
    }
    if (left < .03) break;
    v = reflect(v, n); q -= n * 1e-4;
  }
  return sum + left * .12;
}
vec4 trace(vec2 p) {
  vec3 o = vec3(p, 4.), d = normalize(vec3(p * .05, -1.)); Hit h = Hit(1e9, vec3(0), 0.); int who = -1;
  for (int i = 0; i < ${COUNT}; i++) {
    vec2 a = uBase[i].xy, b = uAxis[i].xy * uAxis[i].w * 1.15, w = p - a; // trop loin de cette pierre : on passe
    if (length(w - b * clamp(dot(w, b) / max(dot(b, b), 1e-5), 0., 1.)) > uBase[i].w * 1.6 + .06) continue;
    Hit k = enter(i, o, d); if (k.t < h.t) { h = k; who = i; }
  }
  if (who < 0) return vec4(0);
  vec3 at = o + d * h.t, r = reflect(d, h.n); float len, crease; vec3 go = refract(d, h.n, 1. / 1.4), deep = inside(who, at, go, len, crease);
  float up = dot(at - uBase[who].xyz, uAxis[who].xyz) / max(uAxis[who].w, .01), size = uBase[who].w;
  vec3 hue = mix(vec3(.10, .52, 1.), uTint.rgb / max(luma(uTint.rgb), .05) * .42, uTint.a), pale = mix(hue, vec3(.62, .9, 1.1), .55 * (1. - uTint.a) + .2);
  vec3 c = deep * exp(-len / size * .72 * (1.12 - clamp(hue, 0., 1.))) * 1.5;
  c += hue * (1. - exp(-len / size * .25)) * mix(.55, .05, smoothstep(0., .85, up)); // la lumière prise dans la pierre, plus dense au pied
  c += pale * crease * .10;
  r.xz = rot(.5 + uLook.x * .7) * r.xz; r.yz = rot(uLook.y * .4) * r.yz;
  float f = .05 + .95 * pow(1. - clamp(dot(-d, h.n), 0., 1.), 5.);
  c = mix(c, studio(r, .02) * 1.2, f);
  c += pale * smoothstep(.013, 0., h.edge) * mix(.18, .62, smoothstep(.1, 1., up)); // l'arête accroche la lumière
  float glint = pow(max(0., sin(uT * .8 + float(who) * 2.4)), 40.); c += pale * glint * smoothstep(.09, 0., length(at.xy - (uBase[who].xyz + uAxis[who].xyz * uAxis[who].w).xy)) * 6.;
  return vec4(c, mix(.93, 1., f));
}
vec4 render(vec2 p) {
  vec4 c = vec4(0); float far = length(p);
  if (far < 2.2) {
    float px = 1. / uSpot.z;
    for (int i = 0; i < 4; i++) { vec2 j = vec2(i & 1, i >> 1) * .5 - .25; vec4 s = trace(p + rot(.46) * j * px); c += vec4(s.rgb * s.a, s.a) * .25; }
    // La photo est sertie : un cercle de lumière froide entre elle et les pierres.
    vec3 hue = mix(vec3(.25, .65, 1.3), uTint.rgb / max(luma(uTint.rgb), .05) * .5, uTint.a); float ring = exp(-pow((far - 1.) / .02, 2.)) * smoothstep(0., .3, uAxis[0].w + uAxis[7].w);
    c.rgb += hue * ring * .55 * (1. - c.a * .6) + hue * exp(-abs(far - 1.) * 9.) * .05; c.a = max(c.a, ring * .7);
  }
  if (uFull > .5) { vec4 ice = texture(uOver, gl_FragCoord.xy / uRes); c = ice + c * (1. - clamp(ice.a, 0., 1.)); c.rgb += vec3(.7, .9, 1.2) * uFlash * exp(-far * .32); }
  return c;
}`;

  // Trente pierres posées une fois pour toutes : grandes en haut à droite et en bas à gauche, petites entre les deux.
  const roll = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
  const STONES = Array.from({ length: COUNT }, (_, i) => {
    const small = i >= 16, turn = (i / (small ? 14 : 16)) * Math.PI * 2 + (roll(i) - 0.5) * 0.34 + (small ? 0.2 : 0);
    const crown = (0.5 + 0.5 * Math.cos((turn - 0.95) * 2)) ** 1.6, lean = turn + (roll(i + 40) - 0.5) * 0.7, rise = (small ? 0.35 : 0.08) + roll(i + 80) * 0.34;
    return {
      base: [Math.cos(turn) * 1.03, Math.sin(turn) * 1.03, small ? 0.06 : -0.12], size: (small ? 0.078 : 0.104) + roll(i + 20) * 0.03 + crown * (small ? 0.01 : 0.032),
      axis: [Math.cos(lean) * Math.cos(rise), Math.sin(lean) * Math.cos(rise), Math.sin(rise)], long: (small ? 0.23 : 0.33) + roll(i + 60) * 0.14 + crown * (small ? 0.08 : 0.36), late: roll(i + 10),
    };
  });
  function stones(grow, force, t) {
    const base = new Float32Array(COUNT * 4), axis = new Float32Array(COUNT * 4);
    STONES.forEach((one, i) => {
      const k = grow >= 1 ? 1 : Math.max(0, ease.back(clamp((grow - one.late * 0.45) / 0.55), 1.4)), breath = 1 + 0.025 * Math.sin(t * 0.7 + i * 1.9);
      base.set([...one.base, one.size * (0.6 + 0.4 * k) * (0.75 + 0.25 * force)], i * 4);
      axis.set([...one.axis, one.long * k * force * breath], i * 4);
    });
    return { uBase: base, uAxis: axis };
  }

  I42.signature.add("cristal", {
    time: 1500, colour: "#57b4f5", span: 2.05, fine: 1.35, ground: "#0a1622",
    make(G, kind) {
      G.image("studio", I42.studio);
      const full = kind === "arrive", ice = full ? I42.signature.ice(G) : null, draw = G.shader(CODE);
      return (s) => {
        const over = ice?.(s), grow = full ? seg(s.p, 0.36, 0.86) : 1;
        draw(s.base({ ...stones(grow, s.force, s.t), uOver: over ?? G.images.studio, uFull: full ? 1 : 0, uFlash: full ? 1.6 * seg(s.p, 0.31, 0.34) * (1 - ease.out(seg(s.p, 0.34, 0.6))) : 0, uLook: [s.look.x + Math.sin(s.t * 0.35) * 0.35, s.look.y] }));
        G.finish({ bloom: 0.2, gain: 1 });
      };
    },
  });
})();
