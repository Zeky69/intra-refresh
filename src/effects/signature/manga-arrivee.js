// Manga : l'arrivée. Une feuille blanche ; un trait de plume ; trois cases qui claquent (le regard, la main, le pas) ; le noir, la pluie, l'attente ;
// le coup de sabre en double page. La lame a tranché le papier : les deux moitiés glissent, se courbent, tombent, et l'encre se rassemble autour de la photo.
(() => {
  const I42 = globalThis.I42, M = I42.signature.manga, { clamp, seg, ease, mix } = I42.signature.tools, { INK } = M;
  const T = { trait: 0.012, c1: 0.085, c2: 0.175, c3: 0.265, noir: 0.415, coup: 0.535, tranche: 0.605, glisse: 0.690, cercle: 0.775 };
  // Les cases, en fractions d'écran (y vers le bas), dans le sens des aiguilles d'une montre.
  const CASES = [[[0.022, 0.035], [0.978, 0.035], [0.978, 0.365], [0.022, 0.515]], [[0.022, 0.552], [0.572, 0.466], [0.478, 0.965], [0.022, 0.965]], [[0.598, 0.462], [0.978, 0.402], [0.978, 0.965], [0.503, 0.965]]];
  const COUPE = [[0.525, 0], [0.235, 1]]; // la coupure, du haut au bas de la feuille

  const OUTILS = /* glsl */ `${M.PRESSE}
uniform float uPas; uniform vec2 uSec;
vec2 bas() { return vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) + uSec; }
vec4 pose(vec4 s, sampler2D t, vec2 q) { vec2 u = vec2(q.x, uRes.y - q.y) / uRes; if (any(lessThan(u, vec2(0.))) || any(greaterThan(u, vec2(1.)))) return s; vec4 c = texture(t, u); return s * (1. - c.a) + c; }
vec4 sur(vec4 s, vec4 c, float a) { return mix(s, c, clamp(a, 0., 1.)); }
const vec4 N_ = vec4(0, 1, 0, 1), B_ = vec4(0, 0, 0, 1);`;
  // ---------- Les trois cases ----------
  const PAGE = /* glsl */ `${OUTILS}
uniform sampler2D uUn, uDeux, uTrois, uJet; uniform vec4 uC[12]; uniform vec4 uVenu, uAge; uniform float uNoirci;
// distance au bord d'une case (positive dedans), en pixels, d'une main qui tremble à peine
float dans(vec2 q, int k) { float d = 1e5; for (int i = 0; i < 4; i++) { vec4 e = uC[k * 4 + i]; vec2 a = e.xy, b = e.zw, t = normalize(b - a); float l = dot(q - a, t); d = min(d, dot(q - a, vec2(-t.y, t.x)) + 1.1 * (noise(vec2(l * .012, e.x + e.y)) - .5) * uRes.y * .004); } return d; }
float cadre(vec2 q, int k, float d) { float w = uRes.y * (.0036 + .0030 * noise(q * .004 + float(k) * 9.)); return smoothstep(w + 1., w - 1., d) * step(-1., d); }
vec4 case1(vec2 q, float t) { vec2 u = q / uRes.y, c = vec2(.52 * uRes.x, .26 * uRes.y); vec4 s = vec4(.16 + .30 * smoothstep(.1, .5, u.y), 0, 0, 1); s = sur(s, N_, elan(q - vec2(.44 * uRes.x, .30 * uRes.y), 190., uRes.y * .62, uRes.y * 1.15, 3., .7)); q = c + (q - c) / (1.02 + .055 * t); s = pose(s, uUn, q); return sur(s, B_, pluie(q, vec2(.021, .34) * uRes.y, .16, 5.2, uRes.y * .0014, 3.)); }
vec4 case2(vec2 q, float t) { vec2 f = vec2(.385 * uRes.x, .70 * uRes.y); vec4 s = N_; s = sur(s, B_, elan(q - f, 150., uRes.y * .16, uRes.y * .52, 5., .62)); vec2 c = vec2(.3 * uRes.x, .74 * uRes.y); q -= vec2(-.030, .008) * uRes.y * (1. - pow(1. - min(t * 1.3, 1.), 3.)) * 1.6 - vec2(.03, 0) * uRes.y; return pose(s, uDeux, c + (q - c) / 1.02); }
vec4 case3(vec2 q, float t) { vec2 u = q / uRes.y; float i = floor(u.y * 118.), h = hash(i + 3.), l = .5 + .5 * sin(i * 1.7); vec4 s = vec4(.30 * smoothstep(.72, .40, u.y), 0, 0, 1); float x = q.x / uRes.x + h * .7 - uT * (.8 + h) * .5, f = fract(x * 1.4), w = h * .62 * sin(3.1416 * f); s = sur(s, N_, smoothstep(.08, -.08, abs(fract(u.y * 118.) - .5) - w) * step(.52, h) * smoothstep(.90, .60, u.y)); q.x += uRes.y * (.085 * (1. - exp(-t * 4.)) + .03 * t - .055); return pose(s, uTrois, q); }
vec4 render(vec2 _) {
  vec2 q = bas(); vec4 s = B_; float h = uRes.y;
  s = pose(s, uJet, q);
  for (int k = 0; k < 3; k++) { float v = k == 0 ? uVenu.x : k == 1 ? uVenu.y : uVenu.z, age = k == 0 ? uAge.x : k == 1 ? uAge.y : uAge.z; if (v <= 0.) continue;
    vec2 dir = k == 0 ? vec2(-1., .149) * uRes.x * 1.05 : k == 1 ? vec2(-.45, 1.) * h * .8 : vec2(1., .14) * uRes.x * .6; vec2 z = q - dir * (1. - v); float d = dans(z, k);
    // une ombre portée sèche, le temps que la case se pose
    float vol = 1. - v; if (vol > .002) s = sur(s, vec4(.45, 0, 0, 1), smoothstep(-1., 1., dans(z - vec2(.02, .03) * h * min(1., vol * 6.), k)));
    if (d < -1.) continue; vec4 c = k == 0 ? case1(z, age) : k == 1 ? case2(z, age) : case3(z, age); c = sur(c, N_, cadre(z, k, d)); s = sur(s, c, smoothstep(-1., .6, d)); }
  // l'encre noie la page, en dents de pinceau
  float y = q.x / uRes.x + .14 * noise(vec2(q.y / h * 26., 3.)) + .05 * noise(vec2(q.y / h * 120., 8.)) + .10 * (q.y / h); s = sur(s, N_, smoothstep(0., .004, uNoirci * 1.34 - y));
  return ecran(presse(s, gl_FragCoord.xy, uPas), 1.);
}`;
  // ---------- Le noir, l'attente ----------
  const ATTENTE = /* glsl */ `${OUTILS}
uniform sampler2D uUn; uniform float uAge_; uniform vec3 uCou;
vec4 render(vec2 _) { vec2 q = bas(), u = q / uRes.y; float W = uRes.x / uRes.y; vec2 c = vec2(W * .60, .52); float loin = length((u - c) * vec2(.62, .50)); vec4 s = vec4(mix(.52, 1., smoothstep(.02, .46, loin)), 0, 0, 1);
  // le sol : un filet d'eau, des ronds
  float sol = smoothstep(.0, .004, u.y - .915); s = sur(s, N_, sol); s = sur(s, B_, sol * step(.60, noise(vec2(u.x * 5., u.y * 120.))) * smoothstep(.55, .0, abs(u.x - c.x)) * .9);
  s = sur(s, B_, pluie(q, vec2(.034, .62) * uRes.y, .10, .75, uRes.y * .0011, 7.) * .9);
  vec2 m = c * uRes.y; s = pose(s, uUn, vent(m + (q - m) / (1. + .035 * uAge_), uCou)); s = sur(s, B_, pluie(q, vec2(.060, .80) * uRes.y, .10, 1.0, uRes.y * .0017, 1.));
  return ecran(presse(s, gl_FragCoord.xy, uPas), 1.); }`;
  // ---------- La double page ----------
  const DOUBLE = /* glsl */ `${OUTILS}
uniform sampler2D uUn, uSon; uniform float uArc, uFile, uAge_, uBruit; uniform vec4 uCoupe;
vec4 render(vec2 _) { vec2 q = bas(), u = q / uRes.y; float h = uRes.y; vec2 f = vec2(.60 * uRes.x, .42 * h), d = (q - f) * mat2(.97, .24, -.24, .97) * vec2(.62, 1.15);
  vec4 s = B_; s.r = .34 * smoothstep(.30, 1.0, length(d) / h) ; float g = 1. + floor(uAge_ * 5.) * 3.;
  s = sur(s, N_, elan(d, 230., h * .36, h * .92, g, .80)); s = sur(s, N_, elan(d, 74., h * .50, h * 1.0, g + 1., .60)); s = sur(s, B_, elan(d, 160., h * .55, h * 1.1, g + 5., .30));
  // l'arc de la lame : un croissant de pinceau sec qui suit la coupure
  vec2 a = uCoupe.xy, b = uCoupe.zw, t = normalize(b - a), n = vec2(-t.y, t.x); float L = length(b - a), l = dot(q - a, t) / L, e = dot(q - a, n) / h; float ventre = .185 * sin(3.1416 * clamp(l * .86 + .07, 0., 1.)); float w = (e + .012) / ventre; // 0 sur la coupure, 1 au bord du croissant
  float poil = noise(vec2(w * 13. + 2., l * 2.2)) * .55 + noise(vec2(w * 44., l * 4.)) * .45, seche = mix(-.1, .86, smoothstep(.05, 1., w)) ; float tete = uArc * 1.25 - .06 * noise(vec2(w * 15., 1.)) - .12 * w; float arc = step(0., w) * smoothstep(1.02, .97, w) * smoothstep(seche - .08, seche + .08, poil) * smoothstep(0., .01, tete - l);
  vec4 fond = s; s = sur(s, B_, step(-.12, w) * smoothstep(1.12, 1.05, w) * smoothstep(0., .01, tete - l + .01)); s = sur(s, N_, arc);
  // le sabreur arrive, encore étiré par la vitesse
  vec4 c = vec4(0.); if (uFile > .004) { for (int i = 0; i < 9; i++) { vec2 z = vec2(uFile * h * (.55 + .12 * float(i) * .9), -uFile * h * .06); vec4 m = B_ * 0.; m = pose(m, uUn, q - z); c = i == 0 ? m : vec4(max(c.rgb, m.rgb * step(.35 + .06 * float(i), noise(vec2(q.y * .16, 2.)))), max(c.a, m.a * step(.35 + .06 * float(i), noise(vec2(q.y * .16, 2.))))); } } else c = pose(vec4(0.), uUn, q);
  s = s * (1. - c.a) + c; s = sur(s, N_, pluie(q, vec2(.040, .42) * h, .62, 6., h * .0016, 2.) * step(c.a, .5) * .8); s = sur(s, B_, pluie(q, vec2(.050, .50) * h, .62, 6.5, h * .0019, 5.));
  // le fil de la lame : un blanc pur, bordé
  float fil = (1. - smoothstep(0., .02, l - uArc * 1.2)) * step(.001, uArc), ep = .0042 * sin(3.1416 * clamp(l, .02, .98)) + .0008; s = sur(s, N_, fil * smoothstep(ep * 2.6 + .001, ep * 2.6, abs(e))); s = sur(s, B_, fil * smoothstep(ep + .001, ep, abs(e)));
  s = pose(s, uSon, q);
  return ecran(presse(s, gl_FragCoord.xy, uPas), 1.); }`;

  // ---------- Les deux moitiés de la feuille : une vraie maille, courbée, éclairée, avec sa tranche ----------
  const FEUILLE_V = `in vec3 aAt; uniform vec2 uRes; uniform vec4 uCoupe, uGauche, uDroite; uniform float uBord; out vec2 vQ; out vec3 vN; flat out float vS; out float vZ;
vec3 plie(vec2 q, float s) { vec4 m = s < 0. ? uGauche : uDroite; vec2 a = uCoupe.xy, b = uCoupe.zw, t = normalize(b - a), n = vec2(-t.y, t.x) * -1.; float h = uRes.y, d = max(0., dot(q - a, n) * s) / h, l = dot(q - a, t) / h;
  float c = m.w, roule = c * exp(-d * 2.6), flot = c * .055 * sin(l * 4.2 + d * 3. + m.z * 5. + s); vec3 p = vec3(q + n * s * roule * roule * .16 * h, (roule * .34 + flot) * h);
  vec2 o = s < 0. ? vec2(.10, .75) * uRes : vec2(.86, .80) * uRes; vec2 e = p.xy - o; float k = cos(m.z), j = sin(m.z); p.xy = o + vec2(e.x * k - e.y * j, e.x * j + e.y * k) + m.xy * h; return p; }
void main() { vec2 a = uCoupe.xy, b = uCoupe.zw; float s = aAt.z; vec2 lim = mix(a, b, aAt.y); vec2 q = vec2(s < 0. ? mix(0., lim.x, aAt.x) : mix(lim.x, uRes.x, aAt.x), mix(0., uRes.y, aAt.y));
  vec3 p = plie(q, s), x = plie(q + vec2(3., 0.), s) - p, y = plie(q + vec2(0., 3.), s) - p; vN = normalize(cross(x, y)); vQ = q; vS = s; float per = 1. / (1. - p.z / (uRes.y * 2.6)); vec2 c = uRes * .5; p.xy = c + (p.xy - c) * per; vZ = p.z / uRes.y; gl_Position = vec4(p.x / uRes.x * 2. - 1., 1. - p.y / uRes.y * 2., (s < 0. ? .3 : 0.) - p.z / uRes.y * .2, 1.); }`;
  const FEUILLE_F = `in vec2 vQ; in vec3 vN; flat in float vS; in float vZ; uniform sampler2D uPage; uniform vec4 uCoupe; uniform float uTranche; out vec4 o;
void main() { vec2 a = uCoupe.xy, b = uCoupe.zw, t = normalize(b - a); float d = abs(dot(vQ - a, vec2(-t.y, t.x))), l = dot(vQ - a, t); vec2 u = vec2(vQ.x, uRes.y - vQ.y) / uRes; vec3 n = normalize(vN); if (n.z < 0.) n = -n;
  float k = clamp(dot(n, normalize(vec3(-.45, -.55, .72))) / .72, 0., 1.6); vec3 c = texture(uPage, clamp(u, .001, .999)).rgb * mix(1., clamp(.34 + .66 * k, .3, 1.12), uTranche);
  float fib = 1.2 + 2.2 * noise(vec2(l * .22, vS)) + 1.6 * noise(vec2(l * .9, 3.)); float bord = smoothstep(fib + .8, fib - .8, d) * uTranche; c = mix(c, vec3(1.25, 1.2, 1.1) * (.55 + .5 * k), bord); c *= 1. - .35 * uTranche * smoothstep(fib + 5., fib, d) * (1. - bord); o = vec4(c, 1.); }`;
  // ---------- La fin : l'ombre des feuilles sur la page, l'encre qui vole, l'anneau ----------
  const FIN = (CERCLE) => /* glsl */ `${CERCLE}
uniform sampler2D uFeuilles, uVol; uniform float uOmbre;
vec4 render(vec2 p) { vec2 q = gl_FragCoord.xy, u = q / uRes; vec4 f = texture(uFeuilles, u); float o = 0.; if (uOmbre > 0. && f.a < .99) { float tour = hash(q) * 6.28; for (int i = 0; i < 12; i++) { float a = float(i) * 2.4 + tour, r = sqrt((float(i) + .5) / 12.) * .045 * uOmbre; o += texture(uFeuilles, u + (vec2(-.018, .030) * uOmbre + r * vec2(cos(a), sin(a))) * vec2(uRes.y / uRes.x, 1.)).a; } o = o / 12. * .55 * (1. - .4 * uOmbre); }
  vec4 c = vec4(0., 0., 0., o) * (1. - f.a) + f; vec4 s = uFait > 0. && length(p) < 2.1 ? cercle(p, q, texture(uTrait, u)) : vec4(0.); vec4 v = texture(uVol, u); s = s * (1. - v.a) + v; float a = clamp(s.a, 0., 1.); if (a > .001) c = c * (1. - a) + ecran(presse(s / max(s.a, .001), q, uPas), a); return c; }`;

  // L'onomatopée : « zuba », le bruit d'une lame qui passe, peinte à grands coups de brosse. Points [x, y, largeur], unité : la hauteur de l'écran.
  const SON = [
    [[0.00, 0.155, 0.075], [0.17, 0.095, 0.098], [0.375, 0.050, 0.120]], [[0.385, 0.020, 0.105], [0.27, 0.245, 0.128], [-0.09, 0.440, 0.050]], [[0.185, 0.250, 0.060], [0.29, 0.315, 0.125], [0.415, 0.435, 0.095]], [[0.415, -0.055, 0.045], [0.450, -0.025, 0.060], [0.480, 0.030, 0.040]], [[0.490, -0.090, 0.045], [0.525, -0.060, 0.060], [0.555, -0.005, 0.040]],
    [[0.135, 0.520, 0.105], [0.085, 0.700, 0.118], [-0.09, 0.880, 0.045]], [[0.215, 0.500, 0.060], [0.325, 0.620, 0.130], [0.395, 0.870, 0.110]], [[0.350, 0.485, 0.040], [0.385, 0.515, 0.055], [0.410, 0.565, 0.036]], [[0.420, 0.455, 0.040], [0.455, 0.485, 0.055], [0.482, 0.535, 0.036]],
  ];
  M.arrivee = (G, { anneau, uns, CERCLE }) => {
    const A = anneau(G), { B } = A, page = G.shader(PAGE), wait = G.shader(ATTENTE), double = G.shader(DOUBLE), fin = G.shader(FIN(CERCLE));
    const N = 40, K = 26, half = G.mesh(FEUILLE_V.replace("uniform vec2 uRes; ", "uniform vec2 uRes; "), FEUILLE_F, () => { const list = []; for (const s of [-1, 1]) for (let i = 0; i < K; i++) for (let j = 0; j < N; j++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) list.push((i + a) / K, (j + b) / N, s); return { aAt: [3, new Float32Array(list)] }; }, { solid: true });
    let sheets = null, key = "", done = 0, son = null, jets = null, fixed = false, vol = null, papers = null;
    const place = (s) => { const { w, h } = s, W = w / h; return [
      () => { B.open(sheets.un); B.tire("regard", { at: [w * 0.545, h * 0.262], scale: Math.max(w / 1500 * 1.23, h * 0.52 / 640), steps: 7 }); B.close(); },
      () => { B.open(sheets.deux); B.tire("main", { at: [w * 0.285, h * 0.745], scale: Math.max(w * 0.545 / 1000, h * 0.545 / 760), steps: 7 }); B.close(); },
      () => { B.open(sheets.trois); B.tire("pas", { at: [w * 0.755, h * 0.700], scale: Math.max(w * 0.58 / 1000, h * 0.62 / 760), steps: 6 }); B.close(); },
      () => { B.open(sheets.quatre); B.tire("debout", { at: [w * 0.605, h * 0.500], scale: h * 0.90 / 1000, steps: 7 }); B.close(); },
      () => { const k = Math.max(w * 1.06 / 1550, h * 1.0 / 970); B.open(sheets.cinq); B.tire("coup", { at: [w * 0.60, h * 0.575], scale: k, turn: -0.17, steps: 7, gras: 0 }); B.close(); },
      () => { // l'onomatopée, un blanc dessous, et la gerbe d'encre de la coupure
        const R = M.hasard(77), data = [], drops = [], z = h * Math.min(1, w / h / 1.45), at = ([x, y, e]) => [w * 0.035 + x * z * 0.80, h * 0.155 + y * z * 0.86, e * z * 0.86]; for (const l of SON) M.plume(l.map(at), data);
        for (let i = 0; i < 170; i++) { const l = R(), x = mix(COUPE[0][0], COUPE[1][0], l) * w, y = l * h, a = 2.7 + 0.9 * (R() - 0.5) + (R() < 0.25 ? 3.1 : 0), d = R() ** 1.8 * h * 0.34; M.goutte(x + Math.cos(a) * d, y + Math.sin(a) * d, a, h * 0.0085 * (0.15 + R() ** 4), drops, 0.6 + 2.5 * R()); }
        son = { mots: B.traits(new Float32Array(data)), gerbe: B.traits(new Float32Array(drops)) }; },
    ]; };
    // Le premier trait de plume et ce qu'il laisse sur la feuille.
    function trait(s, g) {
      const { w, h } = s; if (!jets) { const R = M.hasard(5), a = [], b = [], line = (y, e, sh) => { const p = []; for (let i = 0; i <= 24; i++) { const t = i / 24; p.push([w * (-0.03 + 1.06 * t), h * (y - 0.155 * t) + h * sh * Math.sin(t * 3.1), h * e * (0.25 + 1.1 * Math.sin(3.1 * Math.min(1, t * 1.15)) ** 2 + 0.25 * R())]); } return M.plume(p, a); }; line(0.540, 0.0105, 0); line(0.547, 0.0032, 0.004); for (let i = 0; i < 90; i++) { const t = R(), d = (R() - 0.3) * h * 0.13 * R(); M.goutte(w * t, h * (0.54 - 0.155 * t) + d, -0.12 + (R() - 0.5) * 0.6, h * 0.007 * (0.2 + R() ** 3), b, 1 + 3 * R()); } jets = [B.traits(new Float32Array(a)), B.traits(new Float32Array(b))]; }
      B.open(sheets.jet); B.ribs(jets[0], INK.n, { mid: [0, 0], draw: g, steps: 10 }); B.ribs(jets[1], INK.n, { mid: [0, 0], draw: clamp(g - 0.12), goutte: true }); B.close();
    }
    return (s) => {
      const { w, h, p } = s, now = `${w} ${h}`;
      if (now !== key) { key = now; for (const f of Object.values(sheets ?? {})) G.free(f); G.free(vol); G.free(papers?.page); G.free(papers?.half); sheets = Object.fromEntries(["un", "deux", "trois", "quatre", "cinq", "jet", "son"].map((n) => [n, B.feuille(w, h)])); vol = B.feuille(w, h); papers = { page: G.target(w, h), half: G.target(w, h) }; done = 0; fixed = false; jets = null; }
      // Une planche par image, pendant que la plume court : le premier dessin reste léger. En retard, on rattrape.
      const todo = place(s), due = p > T.coup - 0.03 ? 6 : p > T.noir - 0.03 ? 4 : p > T.c3 - 0.01 ? 3 : p > T.c2 - 0.01 ? 2 : p > T.c1 - 0.01 ? 1 : 0; if (p > 0.01 && done < 6) { todo[done++](); while (done < due) todo[done++](); }
      const uPas = Math.max(4, Math.round(h / 210)), hit = (at, long = 0.030, k = 1) => p > at && p < at + long ? k * (1 - (p - at) / long) ** 2 : 0;
      const slam = (at) => { const x = seg(p, at, at + 0.036); return x <= 0 ? 0 : x >= 1 ? 1 : 1 - (1 - x) ** 2.2 * (1 - 0.0); }, choc = hit(T.c1 + 0.030) + hit(T.c2 + 0.030) + hit(T.c3 + 0.030) + 2.2 * hit(T.coup, 0.05) + 1.6 * hit(T.tranche + 0.02, 0.04), sh = Math.round(p * s.length * 60), uSec = [Math.sin(sh * 2.4) * choc * h * 0.0075, Math.cos(sh * 3.1) * choc * h * 0.009], base = (u) => s.base({ uPas, uSec, ...u });
      const cut = [COUPE[0][0] * w, 0, COUPE[1][0] * w, h];
      if (p < T.noir + 0.03) {
        if (p < T.c3 + 0.05) trait(s, ease.both(seg(p, T.trait, T.c1 + 0.01)));
        const uC = new Float32Array(48); CASES.forEach((c, k) => c.forEach((a, i) => { const b = c[(i + 1) % 4]; uC.set([a[0] * w, a[1] * h, b[0] * w, b[1] * h], (k * 4 + i) * 4); }));
        page(base({ uUn: sheets.un, uDeux: sheets.deux, uTrois: sheets.trois, uJet: sheets.jet, uC, uVenu: [slam(T.c1), slam(T.c2), slam(T.c3), 0], uAge: [T.c1, T.c2, T.c3].map((t) => clamp((p - t) * s.length * 1.05, 0, 1.4)).concat(0), uNoirci: ease.in(seg(p, T.noir - 0.018, T.noir + 0.03)) }));
        return G.finish({ bloom: 0 });
      }
      if (p < T.coup) { wait(base({ uUn: sheets.quatre, uAge_: seg(p, T.noir, T.coup), uCou: [w * 0.605 - 8 * h * 0.0009, h * (0.5 - 327 * 0.0009), h * 0.0009] })); return G.finish({ bloom: 0 }); }
      const split = p >= T.glisse;
      if (!split || !fixed) {
        const u = seg(p, T.coup + 0.012, T.coup + 0.05), g = seg(p, T.tranche, T.tranche + 0.045);
        B.open(sheets.son); B.ribs(son.gerbe, INK.b, { mid: [0, 0], draw: g * 1.2, goutte: true, gras: h * 0.0016 }); B.ribs(son.gerbe, INK.n, { mid: [0, 0], draw: g * 1.2, goutte: true }); const m = seg(p, T.tranche - 0.012, T.tranche + 0.040); if (m > 0) { B.ribs(son.mots, INK.b, { mid: [0, 0], draw: m * 1.1, gras: h * 0.0065, steps: 20, sec: 0.5 }); B.ribs(son.mots, INK.n, { mid: [0, 0], draw: m * 1.1, steps: 20, sec: 1 }); } B.close();
        double(base({ uUn: sheets.cinq, uSon: sheets.son, uArc: ease.both(seg(p, T.tranche - 0.028, T.tranche + 0.022)), uFile: (1 - ease.out(u)) ** 1.4, uAge_: seg(p, T.coup, T.glisse) * 1.2, uBruit: 0, uCoupe: cut, ...(split ? { uSec: [0, 0] } : {}) }), split ? papers.page : undefined);
        if (!split) return G.finish({ bloom: 0 }); fixed = true;
      }
      // Les moitiés : un glissement net le long de la coupure, un temps, puis la chute.
      const net = ease.out(seg(p, T.glisse, T.glisse + 0.045)), t = Math.max(0, p - T.glisse - 0.030) * s.length, fall = t * t, dir = [(COUPE[1][0] - COUPE[0][0]) * w / h, 1], bend = ease.both(seg(p, T.glisse + 0.01, T.glisse + 0.15));
      half({ ...base({}), uPage: papers.page, uCoupe: cut, uTranche: net, uGauche: [-dir[0] * 0.022 * net - 1.15 * fall, -0.022 * net + 2.5 * fall * (0.35 + t), -0.62 * fall, bend * 0.80], uDroite: [dir[0] * 0.034 * net + 0.80 * fall + 0.02 * net, 0.034 * net + 2.9 * fall * (0.25 + t), 0.50 * fall, bend] }, papers.half);
      // L'encre quitte la coupure et court vers la photo, où le pinceau la reprend.
      const { x, y, r } = s.spot, fait = seg(p, T.cercle, 0.955), R = M.hasard(303), drops = [];
      for (let i = 0; i < 95; i++) { const l = R(), start = T.glisse + 0.005 + 0.10 * R(), last = 0.085 + 0.05 * R(), a = 2.34 - R() * 2.2 - 1.2 * seg(p, T.cercle, 0.9) * R(), side = (R() - 0.5), z = h * 0.0060 * (0.25 + R() ** 2.5), k = seg(p, start, start + last); const from = [mix(cut[0], cut[2], l), l * h], to = [x + Math.cos(a) * r * 1.22, y - Math.sin(a) * r * 1.22], mid = [mix(from[0], to[0], 0.35) + side * h * 0.5, mix(from[1], to[1], 0.4) + (R() - 0.7) * h * 0.4]; if (k <= 0 || k >= 1) continue; const at = (q) => { const e = q * q * (2.2 - 1.2 * q), v = 1 - e; return [v * v * from[0] + 2 * v * e * mid[0] + e * e * to[0], v * v * from[1] + 2 * v * e * mid[1] + e * e * to[1]]; }, [ax, ay] = at(Math.max(0, k - 0.06)), [bx, by] = at(k); drops.push(ax, ay, z, bx, by, z, bx, by, z); }
      B.open(vol); if (drops.length) { const set = B.traits(new Float32Array(drops)), o = { mid: [0, 0], goutte: true }; B.ribs(set, INK.b, { ...o, gras: h * 0.0016 }); B.ribs(set, INK.n, o); G.gl.deleteVertexArray(set.vao); } B.close();
      const f = ease.both(fait) >= 0.999 ? 1 : ease.both(fait), uTrait = A.trait(s, Math.round(f * 60) / 60);
      fin(s.base({ uFeuilles: papers.half, uVol: vol, uTrait, uOmbre: clamp(net * 0.35 + t * 2.2), ...uns(s, f) })); G.finish({ bloom: 0 });
    };
  };
})();
