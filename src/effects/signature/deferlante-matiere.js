// Breaker : la matière. De l'eau de mer la nuit, son écume, et la vague qui déferle. Partagé par le cadre, l'arrivée et la bannière.
//   D.textures(G)      { mousse, rides, profil } : calculées une seule fois, au premier dessin
//   D.EAU              le code commun : prof() (la courbe de la vague), rides(), dentelle(), eau()
(() => {
  const I42 = globalThis.I42, D = I42.signature.deferlante = {};

  // ---------- La vague : une courbe, du creux de l'arrière au creux de l'avant ----------
  // Cinq moments dessinés à la main (houle, face raide, lèvre jetée, tube, écroulement), 19 points chacun. Le point 8 est le bout de la lèvre.
  const TEMPS = [0, 0.25, 0.5, 0.8, 1];
  const COURBES = [
    [[-6, 0], [-4, 0.03], [-2.8, 0.11], [-1.9, 0.23], [-1.25, 0.34], [-0.75, 0.415], [-0.35, 0.445], [0, 0.45], [0.3, 0.44], [0.6, 0.405], [0.88, 0.355], [1.15, 0.295], [1.42, 0.23], [1.72, 0.165], [2.05, 0.105], [2.5, 0.05], [3.2, 0.015], [4.4, 0], [6, 0]],
    [[-6, 0], [-3.4, 0.08], [-2, 0.27], [-1.15, 0.53], [-0.66, 0.735], [-0.33, 0.845], [-0.1, 0.88], [0.06, 0.875], [0.19, 0.83], [0.29, 0.755], [0.375, 0.665], [0.455, 0.555], [0.55, 0.43], [0.68, 0.3], [0.86, 0.18], [1.14, 0.08], [1.7, 0.01], [2.9, -0.01], [6, 0]],
    [[-6, 0], [-3.2, 0.10], [-1.75, 0.36], [-0.95, 0.69], [-0.42, 0.91], [-0.05, 0.995], [0.20, 0.99], [0.38, 0.93], [0.455, 0.845], [0.375, 0.835], [0.235, 0.83], [0.085, 0.765], [-0.01, 0.62], [-0.01, 0.40], [0.12, 0.20], [0.42, 0.065], [1.05, -0.03], [2.4, -0.03], [6, 0]],
    [[-6, 0], [-3.1, 0.11], [-1.65, 0.40], [-0.80, 0.76], [-0.18, 0.965], [0.32, 0.985], [0.76, 0.84], [1.07, 0.55], [1.20, 0.20], [1.10, 0.40], [0.83, 0.68], [0.40, 0.835], [-0.05, 0.75], [-0.31, 0.48], [-0.23, 0.19], [0.12, 0.03], [0.85, -0.05], [2.3, -0.04], [6, 0]],
    [[-6, 0], [-3, 0.09], [-1.55, 0.30], [-0.75, 0.54], [-0.10, 0.70], [0.45, 0.72], [0.95, 0.60], [1.32, 0.34], [1.52, 0.02], [1.38, 0.10], [1.12, 0.32], [0.72, 0.46], [0.36, 0.42], [0.15, 0.27], [0.18, 0.12], [0.45, 0.02], [1.2, -0.04], [2.6, -0.03], [6, 0]],
  ];
  const NV = 180, NT = 40; // colonnes le long de la courbe, lignes dans le temps
  const cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  // Chaque point garde aussi l'épaisseur d'eau derrière lui et la part de ciel qu'il voit : c'est ce qui creuse le tube et allume la lèvre.
  function courbes() {
    const out = new Float32Array(NV * NT * 4), at = (list, i) => list[Math.max(0, Math.min(list.length - 1, i))];
    for (let j = 0; j < NT; j++) {
      const time = j / (NT - 1); let k = 0;
      while (k < 3 && TEMPS[k + 1] < time) k++;
      const f = (time - TEMPS[k]) / (TEMPS[k + 1] - TEMPS[k]), g = f * f * (3 - 2 * f), keys = COURBES[k].map((p, i) => [0, 1].map((c) => p[c] * (1 - g) + COURBES[k + 1][i][c] * g)), line = [];
      for (let i = 0; i < NV; i++) { const u = (i / (NV - 1)) * 18, n = Math.min(17, Math.floor(u)), t = u - n; line.push([0, 1].map((c) => cat(at(keys, n - 1)[c], at(keys, n)[c], at(keys, n + 1)[c], at(keys, n + 2)[c], t))); }
      const hit = ([x, y], dx, dy, most) => { // la première paroi rencontrée
        let best = most;
        for (let i = 0; i < NV - 3; i += 3) { const [ax, ay] = line[i], bx = line[i + 3][0] - ax, by = line[i + 3][1] - ay, det = dx * by - dy * bx; if (Math.abs(det) < 1e-9) continue; const s = ((ax - x) * by - (ay - y) * bx) / det, m = ((ax - x) * dy - (ay - y) * dx) / det; if (s > 0.012 && s < best && m >= 0 && m <= 1) best = s; }
        return best;
      };
      const seen = [];
      for (let i = 0; i < NV; i += 3) {
        const a = at(line, i - 1), b = at(line, i + 1), long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / long, ty = (b[1] - a[1]) / long; let open = 0, sum = 0;
        for (let r = 0; r < 7; r++) { const w = -1.35 + r * 0.45, c = Math.cos(w), s = Math.sin(w), d = hit(line[i], -ty * c + tx * s, tx * c + ty * s, 3); open += c * Math.min(1, d / 2.4); sum += c; }
        seen.push([Math.min(hit(line[i], ty, -tx, 3), 1.6), open / sum]);
      }
      for (let i = 0; i < NV; i++) { const n = i / 3, m = Math.floor(n), a = at(seen, m), b = at(seen, m + 1); out.set([...line[i], a[0] + (b[0] - a[0]) * (n - m), a[1] + (b[1] - a[1]) * (n - m)], (j * NV + i) * 4); }
    }
    return out;
  }

  // ---------- Les textures calculées ici ----------
  // rides : une petite houle qui se répète sans couture (somme de vagues à crêtes pincées) ; pentes, hauteur, clapot fin.
  const RIDES = /* glsl */ `out vec4 o;
void main() {
  vec2 q = gl_FragCoord.xy / uRes; vec3 s = vec3(0); float fine = 0.;
  for (int i = 0; i < 90; i++) {
    float n = float(i), size = floor(mix(2., 34., pow(n / 90., 1.35))), turn = (hash(n + .3) - .5) * 2.9; vec2 k = floor(vec2(cos(turn), sin(turn)) * size + .5); float l = max(length(k), 1.);
    float a = 1. / pow(l, 1.55), w = dot(q, k) * TAU + hash(n + 9.1) * TAU, c = exp(cos(w) - 1.), d = -sin(w) * c; s += a * vec3(d * k / l * l * .30, c - .46); if (n > 45.) fine += c * a * 6.;
  }
  o = vec4(s, fine);
}`;
  // mousse : r, la distance qui creuse la dentelle (des trous ronds de toutes tailles) ; g, les bulles ; b, un nuage lent ; a, le grain.
  const MOUSSE = /* glsl */ `out vec4 o;
float roll(vec2 p, float n) { p = mod(p, n); return hash(p + n * 1.7); }
float cloud(vec2 q, float n) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { vec2 p = q * n, c = floor(p), f = p - c; f = f * f * (3. - 2. * f); v += a * mix(mix(roll(c, n), roll(c + vec2(1, 0), n), f.x), mix(roll(c + vec2(0, 1), n), roll(c + vec2(1, 1), n), f.x), f.y); n *= 2.; a *= .5; } return v; }
// Un trou rond par case, au rayon inégal : ce qui reste entre les trous est l'écume.
float holes(vec2 q, float n, float seed) { vec2 p = q * n, c = floor(p), f = p - c; float best = 9., next = 9.; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = vec2(x, y), k = mod(c + g, n) + seed; vec2 h = hash2(k); float r = .10 + .62 * hash(k + 31.7), d = length(g + .15 + h * .7 - f) - r * .55; if (d < best) { next = best; best = d; } else next = min(next, d); } return clamp((next - best) * .9, 0., 1.); }
void main() {
  vec2 q = gl_FragCoord.xy / uRes, w = vec2(cloud(q, 5.), cloud(q + .37, 5.)) - .5, v = vec2(cloud(q + .11, 18.), cloud(q + .71, 18.)) - .5; vec2 p = q + w * .10 + v * .022;
  float a = holes(p, 7., 1.), b = holes(p + v * .01, 17., 5.), c = holes(q + v * .012, 41., 9.), d = holes(q, 96., 13.);
  float r = min(a * 1.25 + .02, min(b * 1.25 + .20, c * 1.1 + .42)); // les petits trous ne percent que l'écume épaisse
  o = vec4(r, d, cloud(q + .5, 4.), cloud(q + .9, 64.));
}`;

  // ciel : la nuit d'orage tout autour (horizon à mi-hauteur), nuages bas éclairés par la lune cachée derrière. Lu flou pour les reflets.
  D.LUNE = [-0.20, 0.36, -0.91]; // d'où vient la lumière
  const CIEL = /* glsl */ `uniform vec3 uLampe; out vec4 o;
void main() {
  vec2 q = gl_FragCoord.xy / uRes; float a = (q.x - .5) * TAU, e = (q.y - .5) * 3.14159; vec3 d = vec3(sin(a) * cos(e), sin(e), -cos(a) * cos(e)); float up = d.y, l = dot(d, normalize(uLampe));
  vec3 p = d * 2.1 / (abs(up) * .9 + .32); p.y *= 1.6; float big = fbm(p * 1.05 + vec3(3.1, 0, 7.)), mid = fbm(p * 2.4 + big * 1.8), fine = fbm(p * 6.5 + mid * 2.5);
  float cloud = smoothstep(.34, .74, big * .62 + mid * .40 + fine * .10), rag = big * .5 + mid * .35 + fine * .30, glow = pow(max(l * .5 + .5, 0.), 9.), hole = smoothstep(.62, .36, rag);
  vec3 c = mix(vec3(.040, .070, .090), vec3(.007, .013, .022), smoothstep(0., .8, up)); c += vec3(.16, .25, .28) * glow * (.35 + .9 * hole); c *= mix(1., .30, cloud) * (.55 + .9 * smoothstep(.25, .75, fine * .5 + mid * .5));
  c += vec3(.42, .56, .60) * pow(max(l, 0.), 26.) * (.25 + hole * 1.6) + vec3(1.5, 1.7, 1.7) * pow(max(l, 0.), 420.) * (.3 + hole * 1.4); c += vec3(.045, .080, .090) * exp(-abs(up) * 16.) * (.5 + glow * 1.6);
  if (up < 0.) c = mix(c, vec3(.004, .009, .013), smoothstep(0., -.10, up)); o = vec4(c, 1.);
}`;

  function cuve(G, w, h) { // une cible qui se répète, avec ses versions réduites
    const { gl } = G, tex = gl.createTexture(), fbo = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA16F, w, h);
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fbo, w, h, reduce() { gl.bindTexture(gl.TEXTURE_2D, tex); gl.generateMipmap(gl.TEXTURE_2D); } };
  }
  function profile(G) {
    const { gl } = G, tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, NV, NT, 0, gl.RGBA, gl.FLOAT, courbes());
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    return { tex };
  }
  // Rend une fonction : les dessins se préparent avec les autres, puis tout est peint au premier appel.
  D.textures = (G, { ciel = false } = {}) => {
    const [a, b, c] = [G.raw(RIDES), G.raw(MOUSSE), ciel ? G.raw(CIEL) : null]; let all = null;
    return (s) => {
      if (all) return all;
      all = { uRides: cuve(G, 512, 512), uMousse: cuve(G, 1024, 1024), uProfil: profile(G) };
      a(s.base({}), all.uRides); b(s.base({}), all.uMousse); all.uRides.reduce(); all.uMousse.reduce();
      if (c) { all.uCiel = cuve(G, 1024, 512); c(s.base({ uLampe: D.LUNE }), all.uCiel); all.uCiel.reduce(); }
      return all;
    };
  };
  D.cuve = cuve;

  // ---------- Le code commun ----------
  // Pour les sommets : la courbe de la vague, lue à la main (positions précises).
  D.VAGUE = /* glsl */ `
uniform highp sampler2D uProfil;
const float LEVRE = 8. / 18.;
vec4 prof(float v, float ph) { vec2 p = clamp(vec2(v, ph), 0., 1.) * vec2(${NV - 1}., ${NT - 1}.), f = fract(p); ivec2 i = ivec2(p), m = ivec2(${NV - 1}, ${NT - 1});
  return mix(mix(texelFetch(uProfil, i, 0), texelFetch(uProfil, min(i + ivec2(1, 0), m), 0), f.x), mix(texelFetch(uProfil, min(i + ivec2(0, 1), m), 0), texelFetch(uProfil, min(i + ivec2(1, 1), m), 0), f.x), f.y); }`;
  D.EAU = /* glsl */ `
const float LEVRE = 8. / 18.; uniform sampler2D uRides, uMousse;
// La couleur de l'eau : ce qu'elle laisse passer selon l'épaisseur. Une couleur choisie remplace le bleu-vert, les gris restent gris.
vec3 absorbe(float d) { vec3 k = vec3(2.9, .98, .76); if (uTint.a > .5) { vec3 c = uTint.rgb / max(max(uTint.r, max(uTint.g, uTint.b)), .05); k = -log(clamp(c * .80 + .03, .03, .97)) * 1.05 + .30; } return exp(-k * d); }
// Le ciel d'orage : nuages bas, une déchirure claire à l'horizon, et la lampe (la lune, ou le phare).
vec3 ciel(vec3 d, vec3 lampe) { float up = d.y; vec3 c = mix(vec3(.050, .085, .105), vec3(.010, .017, .028), smoothstep(-.05, .75, up)); c = mix(c, vec3(.004, .009, .013), smoothstep(.02, -.35, up)); c += vec3(.10, .17, .19) * exp(-abs(up - .06) * 9.); float l = max(dot(d, lampe), 0.); c += vec3(.75, .92, 1.) * (pow(l, 8.) * .22 + pow(l, 60.) * .9); return c; }
// L'écume en dentelle : d de 0 (rien) à 1 (épaisse). Elle s'ouvre en trous ronds quand elle s'amincit. y : relief.
vec2 dentelle(vec2 q, float d) { vec4 m = texture(uMousse, q); float e = m.r + (m.b - .5) * .5, cut = d * d * .55 + d * .42; float k = smoothstep(cut, cut - .12 - .10 * d, e) * smoothstep(0., .10, d); return vec2(k, k * mix(1., smoothstep(-.1, .55, m.g), .35 - .15 * d) * (.55 + .9 * m.a * mix(1., m.b * 1.8, .6))); }
float GGX(float nh, float r) { float a = r * r; a *= a; float d = nh * nh * (a - 1.) + 1.; return a / (3.14159 * d * d); }
`;
  // L'anneau posé sur ce qu'il y a dessous : une ombre douce, l'eau, puis les embruns.
  D.POSER = /* glsl */ `
uniform sampler2D uAnneau, uBrume; uniform vec2 uLook;
float shade(vec2 u, vec2 way, float wide) { float sum = 0., a = hash(gl_FragCoord.xy) * TAU; for (int i = 0; i < 7; i++) { float r = sqrt((float(i) + .5) / 7.) * wide; vec2 d = vec2(cos(a), sin(a)) * r; a += 2.39996; sum += texture(uAnneau, u + (way + d) * uSpot.z / uRes).a; } return sum / 7.; }
vec4 poser(vec4 under) {
  if (length((gl_FragCoord.xy * 2. - uSpot.xy * 2.) / uSpot.z) > 5.) return under; // rien si loin de la photo
  vec2 u = gl_FragCoord.xy / uRes; vec4 c = texture(uAnneau, u), b = texture(uBrume, u); float dark = shade(u, vec2(-.06, .09), .11);
  under = vec4(absorbe(.5) * dark * dark * .012, dark * .62) + under * (1. - dark * .62); c += under * (1. - c.a); return c * (1. - b.a) + b;
}`;
})();
