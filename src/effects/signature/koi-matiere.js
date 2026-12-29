// Koï : la matière. Deux carpes vues de dessus. Le maillage ne change jamais : c'est la carte graphique qui le pose, à chaque image, le long d'une échine souple
// (une trentaine de points par carpe), et la peinture (écailles, taches, soie) est calculée au pixel.
// Repère : les pixels de la toile, y vers le bas. Couleurs écrites comme à l'écran ; K.LIGHT les ramène en lumière à la dernière passe.
(() => {
  const I42 = globalThis.I42, K = (I42.signature.koi = {});
  const PART = { body: 0, fin: 1, tail: 2, dorsal: 3, barbel: 4, leaf: 5, petal: 6, eye: 7, heart: 8, drop: 9 };
  const mix = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), soft = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const roll = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  const KNOTS = 30, REACH = 2.12, DROPS = 28; // points d'échine ; longueur suivie, en corps ; gouttes

  // Demi-largeur du corps, en longueurs de corps : museau rond, joues, épaules, puis un long fuseau.
  const SHAPE = [[0, 0.040], [0.05, 0.053], [0.10, 0.064], [0.16, 0.071], [0.22, 0.075], [0.32, 0.084], [0.42, 0.083], [0.54, 0.073], [0.66, 0.058], [0.78, 0.041], [0.90, 0.027], [1, 0.021], [1.1, 0.018]];
  function wide(s) { let i = 1; while (i < SHAPE.length - 1 && SHAPE[i][0] < s) i++; const [a, b] = [SHAPE[i - 1], SHAPE[i]], g = (k) => { const p = SHAPE[clamp(k - 1, 0, SHAPE.length - 1)], q = SHAPE[clamp(k + 1, 0, SHAPE.length - 1)]; return (q[1] - p[1]) / (q[0] - p[0]); }, h = b[0] - a[0], t = clamp((s - a[0]) / h), t2 = t * t, t3 = t2 * t;
    return ((2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * h * g(i - 1) + (3 * t2 - 2 * t3) * b[1] + (t3 - t2) * h * g(i)) * Math.sqrt(1 - (1 - clamp(s / 0.055)) ** 2); }

  // Les triangles. Décor : aPos, aUv, aA [partie, carpe, graine, pli], aB. Carpes : aUv, aA [partie, carpe, graine, demi-largeur], aB et aC, les réglages de la nappe.
  function sheets() {
    const list = { P: [], U: [], A: [], B: [], C: [] }, I = []; let n = 0;
    function grid(na, nr, make, both = true) {
      const from = n; for (let i = 0; i <= na; i++) for (let j = 0; j <= nr; j++) { const o = make(i / na, j / nr); list.P.push(...(o.p ?? [0, 0])); list.U.push(...o.uv); list.A.push(...o.a); list.B.push(...o.b); list.C.push(...(o.c ?? [0, 0, 0, 0])); n++; }
      for (let i = 0; i < na; i++) for (let j = 0; j < nr; j++) { const k = from + i * (nr + 1) + j, a = [k, k + 1, k + nr + 1, k + 1, k + nr + 2, k + nr + 1]; I.push(...a); if (both) I.push(a[0], a[2], a[1], a[3], a[5], a[4]); } // les deux sens : le moteur cache le dos des triangles, et la soie se retourne
    }
    const arrays = () => ({ aPos: [2, new Float32Array(list.P)], aUv: [2, new Float32Array(list.U)], aA: [4, new Float32Array(list.A)], aB: [4, new Float32Array(list.B)], aC: [4, new Float32Array(list.C)], index: [1, new Uint32Array(I)] });
    return { grid, arrays, get count() { return n; } };
  }

  // Les réglages d'une carpe, en longueurs de corps. Queue : long, large, écart, ondulation, courbe. Nageoires, faites de rubans comme la queue : graine, place, [angle, large, long, repli] de chacun.
  const TAIL = [[0.74, 0.070, 0.145, 0.022, 0.050], [0.68, 0.066, -0.120, -0.020, -0.030], [0.95, 0.104, 0.072, -0.030, 0.026], [0.88, 0.096, -0.060, 0.030, -0.020]];
  const FINS = [[3, 0.55, [[0.62, 0.038, 0.165, 0.40], [0.94, 0.040, 0.195, 0.65]]], [1, 0.225, [[0.52, 0.062, 0.235, 0.30], [0.86, 0.076, 0.315, 0.50], [1.18, 0.080, 0.370, 0.75], [1.46, 0.070, 0.385, 1.05]]]];
  // Le maillage de plusieurs carpes ; fine : la finesse (1 : bannière et cadre).
  function shoal({ fishes = [1, 0], fine = 1, drops = DROPS } = {}) {
    const S = sheets(), n = (k) => Math.max(4, Math.round(k * fine));
    for (const f of fishes) TAIL.forEach(([long, w, off, sway, curl], i) => S.grid(n(44), n(40), (u, r) => ({ uv: [u * 2 - 1, r], a: [PART.tail, f, 10 + i, 0], b: [long, w, off, sway], c: [curl, 0, 0, 0] })));
    for (const f of fishes) { for (const [seed, s, lobes] of FINS) for (const side of [-1, 1]) lobes.forEach(([angle, w, long, sweep], i) => S.grid(n(22), n(20), (u, r) => ({ uv: [u * 2 - 1, r], a: [PART.fin, f, seed + i * 0.13 + (side > 0 ? 0.05 : 0), 0], b: [s + (0.5 - i) * 0.012, side, angle, w], c: [long, sweep, wide(s), i] })));
      if (fine >= 0.6) for (const side of [-1, 1]) for (const [s, a, l, c] of [[0.018, 2.35, 0.055, 1.0], [0.034, 1.95, 0.088, 1.5]]) S.grid(12, 2, (u, v) => ({ uv: [v * 2 - 1, u], a: [PART.barbel, f, 0, 0], b: [s, side, a, l], c: [c, 0, wide(s), 0] })); }
    for (const f of fishes) {
      const m = n(96), run = [0]; for (let i = 1; i <= m; i++) run.push(run[i - 1] + (1.03 / m) / Math.max(0.0222, wide(i / m * 1.03) * 0.262)); // l'abscisse des écailles avance au rythme de la largeur : jamais étirées
      S.grid(m, n(14), (u, v) => { const s = u * 1.03; return { uv: [s, Math.sin((v - 0.5) * Math.PI)], a: [PART.body, f, 0, wide(s)], b: [run[Math.round(u * m)], 0, 0, 0] }; });
      if (fine >= 0.6) { for (const side of [-1, 1]) S.grid(20, 2, (u, v) => { const g = u * Math.PI * 2; return { uv: [Math.cos(g) * v, Math.sin(g) * v], a: [PART.eye, f, side, wide(0.092)], b: [0.092, side, 0, 0] }; });
        S.grid(n(48), 6, (u, r) => ({ uv: [u * 2 - 1, r], a: [PART.dorsal, f, 5, 0], b: [-1, 0, 0, 0] })); }
    }
    for (let i = 0; i < drops; i++) S.grid(16, 2, (u, v) => { const g = u * Math.PI * 2; return { uv: [Math.cos(g) * v, Math.sin(g) * v], a: [PART.drop, 0, i, 0], b: [0, 0, 0, 0] }; });
    return S;
  }

  // Une boucle fermée, lue à la distance parcourue. curve(angle) rend un point ; l'angle tourne dans le sens des aiguilles à l'écran, les carpes nagent dans l'autre.
  function loop(curve, n = 360) {
    const pts = Array.from({ length: n + 1 }, (_, i) => curve(i / n * Math.PI * 2)), run = [0]; for (let i = 1; i <= n; i++) run.push(run[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const long = run[n], even = new Float32Array((n + 1) * 2); for (let i = 0, k = 1; i <= n; i++) { const d = long * i / n; while (k < n && run[k] < d) k++; const f = clamp((d - run[k - 1]) / (run[k] - run[k - 1] || 1)); even[i * 2] = mix(pts[k - 1][0], pts[k][0], f); even[i * 2 + 1] = mix(pts[k - 1][1], pts[k][1], f); }
    const at = (d) => { const x = (((d / long) % 1) + 1) % 1 * n, i = Math.min(n - 1, Math.floor(x)), f = x - i; return [mix(even[i * 2], even[i * 2 + 2], f), mix(even[i * 2 + 1], even[i * 2 + 3], f)]; };
    const from = (angle) => run[Math.round((((angle / (Math.PI * 2)) % 1) + 1) % 1 * n)]; // la distance où se trouve un angle
    return { long, at, from };
  }
  // Pose l'échine d'une carpe : where(d) rend le point du chemin à d derrière le museau, combien les voiles s'y ouvrent, et combien la nageoire du dehors se replie ; la nage y ajoute son ondulation, faible à la tête, ample à la queue.
  function swim(out, fish, L, where, t, { sway = 1, beat = 2.1 } = {}) {
    const step = REACH * L / (KNOTS - 3), e = step * 0.5; let from = 0;
    for (let i = 0; i < KNOTS; i++) { let d = -step; // les points restent à égale distance, même quand le chemin s'étire : la carpe garde sa longueur
      if (i) { d = from; if (i > 1) { const p = where(from), q = where(from + step); d = from += step * Math.min(1.6, step / (Math.hypot(q[0] - p[0], q[1] - p[1]) || step)); } }
      const [x, y, open = 1, fold = 0] = where(d), a = where(d - e), b = where(d + e), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, q = (i - 1) * step / L, amp = sway * L * (0.010 + 0.034 * Math.min(1.25, Math.max(0, q)) ** 1.6) * Math.sin(q * 5.6 - t * beat + fish * 2.4), k = (fish * KNOTS + i) * 4;
      out[k] = x - (b[1] - a[1]) / l * amp; out[k + 1] = y + (b[0] - a[0]) / l * amp; out[k + 2] = fold; out[k + 3] = open; }
  }

  // Une feuille de lotus vue de dessus : un disque fendu, au bord ondulé.
  function leaf(S, [x, y], r, turn, seed) {
    S.grid(120, 10, (u, v) => { const g = 0.09 + u * (Math.PI * 2 - 0.18), notch = Math.exp(-((Math.min(u, 1 - u) * 26) ** 2)), k = v * r * (1 + 0.028 * Math.sin(g * 5 + seed) + 0.018 * Math.sin(g * 11 + seed * 2) - 0.10 * notch), a = g + turn; return { p: [x + Math.cos(a) * k, y + Math.sin(a) * k * 0.94], uv: [g, v], a: [PART.leaf, 0, seed, r], b: [Math.cos(a), Math.sin(a), 0, 0] }; });
  }
  // La fleur, un peu de biais : quatre couronnes de pétales en coupe, puis le cœur d'or.
  function lotus(S, [x, y], r, turn) {
    const petal = (g, long, w, lift, ring) => S.grid(12, 16, (u, v) => { const a = u * 2 - 1, half = w * Math.sin(Math.PI * Math.pow(v, 0.80) * 0.985 + 0.02) ** 0.8, d = long * (0.10 + 0.90 * v), px = Math.cos(g) * d - Math.sin(g) * half * a, py = Math.sin(g) * d + Math.cos(g) * half * a; return { p: [x + px * r, y + (py * 0.74 - lift * v * v) * r], uv: [a, v], a: [PART.petal, 0, ring, g], b: [Math.cos(g), Math.sin(g), 0, 0] }; });
    for (const [n, long, w, lift, ring] of [[8, 1, 0.285, 0.00, 0], [7, 0.86, 0.275, 0.10, 1], [6, 0.66, 0.235, 0.20, 2]]) {
      const list = Array.from({ length: n }, (_, i) => turn + (i + ring * 0.5) / n * Math.PI * 2 + 0.10 * (roll(i + ring * 9) - 0.5)).sort((a, b) => Math.sin(a) - Math.sin(b)); for (const g of list) petal(g, long * (0.95 + 0.1 * roll(g * 7)), w, lift, ring);
    }
    S.grid(40, 6, (u, v) => { const g = u * Math.PI * 2; return { p: [x + Math.cos(g) * v * r * 0.23, y + (Math.sin(g) * v * 0.18 - 0.06) * r], uv: [Math.cos(g) * v, Math.sin(g) * v], a: [PART.heart, 0, 0, 1], b: [1, 0, 0, 0] }; });
  }
  // Un pétale tombé, posé sur l'eau.
  function petal(S, [x, y], r, g) { S.grid(12, 16, (u, v) => { const a = u * 2 - 1, half = 0.25 * Math.sin(Math.PI * v ** 0.8 * 0.985 + 0.02) ** 0.8 * a, d = v - 0.5, c = 0.24 * Math.sin(v * 3.1), h = half + c; return { p: [x + (Math.cos(g) * d - Math.sin(g) * h) * r, y + (Math.sin(g) * d + Math.cos(g) * h) * r], uv: [a, v], a: [PART.petal, 0, 0, g], b: [Math.cos(g), Math.sin(g), 0, 0] }; }); }
  function drop(S, [x, y], r) { S.grid(24, 3, (u, v) => { const g = u * Math.PI * 2; return { p: [x + Math.cos(g) * v * r, y + Math.sin(g) * v * r * 0.9], uv: [Math.cos(g) * v, Math.sin(g) * v], a: [PART.drop, 0, 0, 1], b: [1, 0, 0, 0] }; }); }

  // Le décor, posé une fois.
  const STILL = /* glsl */ `in vec2 aPos, aUv; in vec4 aA, aB; uniform vec2 uSize; uniform vec4 uMove; out vec2 vUv, vPos; out vec4 vB; out float vFold; flat out vec3 vA;
void main() { vUv = aUv; vPos = aPos; vB = aB; vA = aA.xyz; vFold = aA.w; vec2 p = aPos * uMove.z + uMove.xy; if (uMove.w > 0. && aA.x == 5.) vFold *= uMove.w; gl_Position = vec4(p.x / uSize.x * 2. - 1., 1. - p.y / uSize.y * 2., 0., 1.); }`;
  // Les carpes : chaque sommet retrouve sa place sur l'échine du moment.
  const VERTEX = /* glsl */ `in vec2 aUv; in vec4 aA, aB, aC; uniform vec2 uSize; uniform float uTuck; uniform vec4 uMove, uSpine[${KNOTS * 2}], uForm[2], uDrop[${DROPS}]; out vec2 vUv, vPos; out vec4 vB; out float vFold; flat out vec3 vA; // uForm : longueur du corps, temps, profondeur, ouverture des voiles
vec2 spine(int f, float d) { float x = clamp(d / uForm[f].x * ${((KNOTS - 3) / REACH).toFixed(5)} + 1., 1., ${(KNOTS - 2.001).toFixed(3)}), i = floor(x), t = x - i; int k = f * ${KNOTS} + int(i); vec2 a = uSpine[k - 1].xy, b = uSpine[k].xy, c = uSpine[k + 1].xy, e = uSpine[k + 2].xy; return .5 * (2. * b + (c - a) * t + (2. * a - 5. * b + 4. * c - e) * t * t + (3. * b - a - 3. * c + e) * t * t * t); }
float room(int f, float d) { float x = clamp(d / uForm[f].x * ${((KNOTS - 3) / REACH).toFixed(5)} + 1., 1., ${(KNOTS - 2.001).toFixed(3)}), i = floor(x); int k = f * ${KNOTS} + int(i); return mix(uSpine[k].w, uSpine[k + 1].w, x - i); } // la place qu'ont les voiles
vec2 along(int f, float d, float e) { vec2 v = spine(f, d + e) - spine(f, max(0., d - e)); return v / max(length(v), 1e-4); }
vec2 side(vec2 t) { return vec2(-t.y, t.x); }
vec2 place(int part, int f, float a, float r) {
  float L = uForm[f].x, t = uForm[f].y, open = uForm[f].w, seed = aA.z;
  if (part == 2) { // la queue : de longs rubans de soie qui suivent le chemin du corps, s'ouvrent, se plissent, puis finissent en pointe
    float n = seed - 10., own = aB.x * (1. - .03 * a * a) * r; open *= room(f, L * (.955 + own)); float wide = .012 + aB.y * open * 2.45 * pow(r, .95) * pow(max(1. - r, 0.), .86) * (1. + .10 * sin(r * 9. + n * 2. - t * 1.3)) - .0098 * r;
    float fold = a + (.30 * smoothstep(0., .3, r) * sin(a * 6.5 + r * 3.4 + n * 2.1 - t * .9) + .06 * sin(a * 17. - r * 3. + n) * r) * (1. - smoothstep(.30, 1., r));
    float off = wide * fold + (aB.z * smoothstep(0., 1., pow(r, .8)) + aC.x * r * r * r) * open * (aB.z * uTuck > 0. ? 1. - .75 * abs(uTuck) : 1.) + aB.w * sin(r * 4.6 + n * 1.9 - t * 1.7) * r; float d = L * (.955 + own); vec2 T = along(f, d, L * (.014 + .08 * min(1., own / .17))); return spine(f, d) + side(T) * off * L; }
  if (part == 1) { // les nageoires : des rubans qui s'ouvrent en éventail, se couchent vers l'arrière et battent doucement
    open *= room(f, L * .30); float sd = aB.y, tuck = max(0., sd * uTuck), away = max(max(0., -sd * uTuck), sd < 0. ? uSpine[f * ${KNOTS} + 5].z : 0.), n = aC.w, beat = sin(t * 1.25 + float(f) * 1.9 - n * .5 + sd * .4), len = aC.x * mix(.6, 1., open) * (1. - .30 * tuck - .30 * away) * L; vec2 T = along(f, aB.x * L, L * .014), p = spine(f, aB.x * L) + side(T) * sd * .80 * aC.z * L; // uTuck : le côté qui se replie, contre la photo
    float base = atan(T.y, T.x), go = (aB.z + .16 * beat) * (1. - .62 * tuck - .04 * away) * mix(.45, 1., open), g = base; for (int i = 0; i < 6; i++) { float q = (float(i) + .5) / 6. * r; g = base + sd * (go - aC.y * q * q * (1. - .6 * tuck + 1.1 * away) + (.34 * sin(q * 4.4 - t * 1.25 + n * .8 + seed) + .10 * beat) * q); p += vec2(cos(g), sin(g)) * len * r * (1. - .03 * a * a) / 6.; }
    float wide = .008 + aB.w * open * 2.45 * pow(r, .80) * pow(max(1. - r, 0.), .92 + .35 * away) - .0065 * r, fold = a + .24 * smoothstep(0., .3, r) * sin(a * 6. + r * 3. + seed * 7. - t * .8) * (1. - smoothstep(.35, 1., r));
    return p + vec2(-sin(g), cos(g)) * wide * fold * L; }
  // la dorsale : une fine voile couchée sur l'échine
  float k = (a + 1.) * .5, d = (.335 + .36 * k) * L, h = L * .088 * (1. - .52 * k) * pow(max(0., sin(3.14159 * clamp(.16 + k * .80, 0., 1.))), .5) * (1. + .05 * sin(k * 38.)), g = .62 + .12 * sin(k * 7. - t * 1.4); vec2 T = along(f, d, L * .014);
  return spine(f, d) + T * cos(g) * h * r * (1. + .5 * k) + side(T) * aB.x * (sin(g) * h * r + L * .0036 * sin(k * 8.)); }
void main() {
  int part = int(aA.x + .5), f = int(aA.y + .5); float L = uForm[f].x; vUv = aUv; vA = aA.xyz; vFold = 1.; vB = vec4(1., 0., 0., 0.); vec2 p;
  if (part == 1 || part == 2 || part == 3) { const float e = .004; float a = aUv.x, r = clamp(aUv.y, .003, .994); p = place(part, f, a, r); vec2 u = place(part, f, a + e, r) - p, v = place(part, f, a, r + e) - p; vB.xy = v / max(length(v), 1e-5); // le pli : l'aire signée change de signe quand la soie se retourne
    float turn = part == 2 ? -1. / (aB.x * aB.y * uForm[f].w * .85) : part == 1 ? -1. / (aC.x * aB.w * .85 * uForm[f].w) : aB.x / .015; vFold = (u.x * v.y - u.y * v.x) / (e * e * L * L) * turn; }
  else if (part == 0) { vec2 T = along(f, aUv.x * L, L * .014); p = spine(f, aUv.x * L) + side(T) * aUv.y * aA.w * L; vB = vec4(T, aB.x, 0.); vFold = aA.w * L; }
  else if (part == 4) { float s = aB.x * L; vec2 T = along(f, s, L * .014); p = spine(f, s) + side(T) * aB.y * .8 * aC.z * L; float g = atan(T.y, T.x), h = g; for (int i = 0; i < 8; i++) { float q = (float(i) + .5) / 8. * aUv.y; h = g + aB.y * (aB.z - aC.x * q + .22 * sin(uForm[f].y * 1.4 - q * 3. + aB.x * 90.) * q); p += vec2(cos(h), sin(h)) * aB.w * L * aUv.y / 8.; } p += vec2(-sin(h), cos(h)) * aUv.x * mix(.0050, .0013, aUv.y) * L; }
  else if (part == 7) { vec2 T = along(f, aB.x * L, L * .014), N = side(T); p = spine(f, aB.x * L) + N * aB.y * .95 * aA.w * L + (T * aUv.x * 1.55 + N * aUv.y * aB.y * .82) * .0125 * L; }
  else { vec4 d = uDrop[int(aA.z + .5)]; vec2 q = aUv * d.z; q.x *= d.w > -9. ? 1.45 : 1.; float g = d.w > -9. ? d.w : 0.; p = d.xy + vec2(cos(g) * q.x - sin(g) * q.y, sin(g) * q.x + cos(g) * q.y); }
  vPos = p; p += uMove.xy; gl_Position = vec4(p.x / uSize.x * 2. - 1., 1. - p.y / uSize.y * 2., 0., 1.); }`;
  const PAINT = /* glsl */ `in vec2 vUv, vPos; in vec4 vB; in float vFold; flat in vec3 vA; uniform float uShade, uLine; uniform vec4 uForm[2]; out vec4 o;
const vec2 MOON = vec2(-.52, -.854); // d'où vient la lumière, à plat
vec3 hex(int n) { return vec3(n >> 16, (n >> 8) & 255, n & 255) / 255.; }
// Le vermillon devient la couleur choisie : mêmes valeurs, autre teinte ; un gris reste gris.
vec3 red_(int n) { vec3 c = hex(n); if (uTint.a < .5) return c; vec3 t = pow(max(uTint.rgb, 0.), vec3(1. / 2.2)); float l = dot(c, vec3(.45, .40, .15)), k = l / max(dot(t, vec3(.30, .55, .15)), .12); t *= k * 1.12; float m = max(t.r, max(t.g, t.b)); return m > 1. ? mix(t / m, vec3(1.), clamp((m - 1.) * .5, 0., .6)) : t; }
float cut(float d, float px) { return clamp(d / px + .5, 0., 1.); } // un bord net, lissé d'un pixel
float up_(vec2 n) { return sign(dot(n, MOON)); }
float ell(vec2 p, vec2 c, vec2 r, float a) { p = rot(a) * (p - c) / r; return 1. - length(p); }
// Les taches de vermillon : de grandes formes franches. p : (abscisse 0 à 1, tour du corps -1 à 1).
float spots(vec2 p) { p += vec2(.012, .10) * (vec2(noise(p * vec2(22., 5.)), noise(p * vec2(19., 4.) + 7.)) - .5) * 2.; 
  float d = ell(p, vec2(.105, .02), vec2(.066, .50), .0);
  d = max(d, ell(p, vec2(.315, -.30), vec2(.095, .62), .04)); d = max(d, ell(p, vec2(.385, .28), vec2(.070, .56), -.05)); d = max(d, ell(p, vec2(.44, -.05), vec2(.05, .36), 0.) );
  d = max(d, ell(p, vec2(.635, .16), vec2(.085, .74), .04)); d = max(d, ell(p, vec2(.70, -.42), vec2(.045, .42), .0)); d = max(d, ell(p, vec2(.90, -.05), vec2(.055, .85), .0)); return d; }
void main() {
  int part = int(vA.x + .5); bool dark = vA.y > .5; float px = 0.; vec3 c = vec3(0.); float a = 1.;
#ifndef STILL // les carpes
  if (part == 0) {
    float s = vUv.x, v = clamp(vUv.y, -1., 1.), f = asin(v) / 1.5708, wide = vFold; vec2 T = normalize(vB.xy), N = vec2(-T.y, T.x); float lit = dot(N, MOON) * v;
    // Écailles : chacune recouvre la suivante vers la queue.
    vec2 g = vec2(vB.z, f * 6.); float e = length(fwidth(g)) * .75; vec2 best = vec2(0.); float found = 0., rim = 1., bx = 1e9;
    float jy = floor(g.y * 2.);
    for (int j = -1; j <= 2; j++) { float y = jy + float(j), sh = mod(y, 2.) * .5, ix = floor(g.x - sh); for (int i = -1; i <= 1; i++) { vec2 q = vec2(ix + float(i) + sh, y * .5); float d = length((g - q) * vec2(.92, 1.)) - .64; if (d < 0. && q.x < bx) { bx = q.x; best = q; rim = -d; found = 1.; } } }
    float nape = .192 + .020 * cos(v * 3.1) , skin = cut(s - nape, fwidth(s)); vec2 at = mix(vec2(s, f), vec2(s + (best.x - g.x) * .55 * .024, best.y / 6.), skin * .8);
    float id = hash(best), jag = (id - .5) * .20 * skin, front = clamp((g.x - best.x) / .64, -1., 1.);
    float light = cut(lit + .16 + jag, .03), deep = cut(-lit - .62 + jag, .03), edge = (1. - abs(v)) * wide / uLine; // distance au contour, en pixels
    float web = cut(e * 1.1 - rim, e) * skin * found * smoothstep(.42, .16, e); // le filet du réseau
    float crest = v * sign(dot(N, MOON)); // du côté de la lune
    float ridge = cut(.115 - abs(crest - .20 - .05 * sin(s * 21.)), .03) * cut(s - .21, .004) * cut(.93 - s, .01);
    if (!dark) {
      float red = spots(at); red = cut(red, .008);
      vec3 white = mix(hex(0xb4c0de), hex(0xf6f3ee), light); white = mix(white, hex(0x6f7fb0), deep);
      vec3 verm = mix(red_(0xa81f26), red_(0xe63c1f), light); verm = mix(verm, red_(0x6a1430), deep);
      c = mix(white, verm, red); c = mix(c, mix(mix(hex(0x8d9ccb), hex(0xc9d0e4), light), mix(red_(0x74142a), red_(0xb3241d), light), red), web * .9);
      float glint = cut(front - .30, .1) * cut(rim - .10, .08) * light * skin; c = mix(c, mix(hex(0xffffff), red_(0xff6a3c), red), glint * .75);
      c = mix(c, mix(hex(0xffffff), red_(0xffa070), red), ridge * (1. - web) * .85);
    } else {
      c = mix(hex(0x0a1020), hex(0x1b2949), light); c = mix(c, hex(0x05070f), deep);
      float gold = smoothstep(.98, .1, abs(f)) * (.45 + .55 * light); c = mix(c, mix(hex(0x7d5a28), hex(0xf0bb55), light), web * gold);
      float glint = cut(front - .22, .1) * cut(rim - .12, .08) * skin, leafy = step(id, .16) + cut(spots(vec2(at.x * .98 + .01, -at.y)) - .02 + .25 * (id - .5), .02); leafy = min(leafy, 1.); c = mix(c, mix(hex(0x3a5389), mix(hex(0xa06a24), mix(hex(0xe0a23c), hex(0xffd27a), step(.6, id)), light), leafy), glint * max(light, leafy * .85) * .95);
      c = mix(c, mix(hex(0xe9c479), hex(0xfff0c8), cut(front, .1)), ridge * (1. - web) * .92 * skin);
    }
    // La tête : crâne lisse, ouïes, narines, bouche.
    float head = 1. - skin, u = abs(v); vec3 ink = dark ? hex(0xb98a3e) : hex(0x46558c); float sx = fwidth(s);
    float up = sign(dot(N, MOON)), skull = head * max(cut(ell(vec2(s, v), vec2(.118, .44 * up), vec2(.036, .10), .0), .06), cut(ell(vec2(s, v), vec2(.062, .40 * up), vec2(.011, .10), .0), .1));
    if (dark) { // le masque d'or : une flamme du front à la nuque, deux joues, le bout du museau ; un aplat, son ombre, son éclat
      float wob = .03 * sin(s * 160. + v * 4.), mask = max(.34 * smoothstep(.066, .125, s) - .16 * smoothstep(.150, .195, s) - u + wob, ell(vec2(s, u), vec2(.156, .76), vec2(.030, .13), .0) * .15); float m = head * cut(mask, .02), inner = head * cut(mask - .09, .02);
      c = mix(c, mix(hex(0x8c5a20), hex(0xe9ad47), light), m); c = mix(c, mix(hex(0xb07a30), hex(0xffd98a), light), inner); c = mix(c, hex(0x5a3a18), m * cut(.016 - abs(v - .02), .012) * step(.10, s) * .8); }
    c = mix(c, dark ? hex(0x9fb4de) : vec3(1.), skull * (dark ? .55 : .8));
    float gill = abs(s - (.128 + .075 * sqrt(max(0., 1. - pow((u - .62) / .36, 2.))))); c = mix(c, ink, cut(sx * 1.1 - gill, sx) * step(.35, u) * step(u, .97) * .9);
    c = mix(c, ink, cut(sx * 1.0 - abs(s - nape), sx) * step(u, .34) * .7);
    float nose = length(vec2((s - .036) * 2.6, (u - .40) * .11)) ; c = mix(c, dark ? hex(0x000000) : hex(0x2a3566), cut(.0088 - nose, .003));
    c = mix(c, ink, cut(sx - abs(s - .017 + .004 * cos(v * 2.2)), sx) * smoothstep(.62, .45, u) * .6);
    a = cut(1.012 - .040 * v * v + .008 * abs(sin(v * 9.)) - s, sx); // la peau finit en pointe douce sur la soie
    // Le contour : encre pour la blanche, fil de lune et d'or pour la noire.
    float rimlit = cut(lit - .35, .1);
    if (!dark) c = mix(c, hex(0x1a2350), cut(1.5 - edge, 1.)); else c = mix(c, mix(hex(0x3d5488), hex(0xffe7b0), rimlit), cut(mix(1.2, 4.2, rimlit) - edge, 1.));
  } else if (part <= 3) {
    float u = vUv.x, r = vUv.y, seed = vA.z, fw = fwidth(vFold), back = 1. - cut(vFold, max(fw, .02)); bool tail = part == 2, dorsal = part == 3;
    float rays = tail ? 26. : dorsal ? 11. : 15., q = u * rays, qw = fwidth(q); vec2 T = normalize(vB.xy);
    float ray = cut(qw * .55 - abs(fract(q) - .5), qw) * clamp(.8 / (qw * 3.), 0., 1.); // un trait fin par rayon
    float cell = hash(floor(q + .5) + seed * 17.), sheen = noise(vec2(u * (tail ? 7. : 5.) + seed * 9., r * 1.7 + seed)); float band = cut(sheen - .56, .025), dim = cut(.40 - sheen, .025);
    float foldLine = cut(fw * 1.3 - abs(vFold), fw) * step(.12, r), rw = fwidth(r), uw = fwidth(u), hem = max(cut(rw * 1.5 * uLine - (1. - r), rw), cut(uw * 1.4 * uLine - (1. - abs(u)), uw));
    if (!dark) {
      float dye = tail ? cut(.30 + .22 * noise(vec2(u * 5., 3.)) + .16 * cell * step(.5, cell) - r, .02) * (mod(seed, 2.) < .5 ? 1. : .55) : dorsal ? cut(.55 - abs(u + .35) , .02) : cut(.20 + .14 * cell - r, .02) * step(vA.z, 1.5);
      vec3 silk = mix(hex(0xc3cdea), hex(0xf4f3f4), band); silk = mix(silk, hex(0x8494c8), dim); silk = mix(silk, hex(0x7283bd), back * .85); vec3 verm = mix(red_(0xd9381f), red_(0xff7044), band); verm = mix(verm, red_(0x9c1f2c), max(dim, back * .8)); c = mix(silk, verm, dye);
      a = mix(.94, .46, smoothstep(.0, .85, r)); a = mix(a, a + .28, band); a = mix(a, a * .8, dim); if (dorsal) a = mix(.95, .75, r); a = max(a, dye * .86);
      c = mix(c, mix(vec3(1.), red_(0xffa37c), dye), ray * .75); a = max(a, ray * mix(.85, .55, r)); float l = max(foldLine, hem); c = mix(c, dorsal ? hex(0x1a2350) : vec3(1.), l); a = max(a, l * .95);
    } else {
      vec3 silk = mix(hex(0x121d3a), hex(0x2a4072), band); silk = mix(silk, hex(0x080d1c), dim); silk = mix(silk, hex(0x0a1122), back * .7); a = mix(.96, .56, smoothstep(.0, .9, r)); a = mix(a, a + .2, band); float gild = tail ? cut(.20 + .20 * noise(vec2(u * 5., 9.)) + .16 * cell * step(.5, cell) - r, .02) * (mod(seed, 2.) < .5 ? 1. : .6) : dorsal ? 0. : cut(.17 + .12 * cell - r, .02) * step(seed, 1.5); silk = mix(silk, mix(mix(hex(0xc98a30), hex(0xf0bb55), band), hex(0x7d5020), max(dim, back * .7)), gild); a = max(a, gild * .92);
      float g = cut(.62 - cell, .1); vec3 gold = mix(hex(0xe8bb62), hex(0x8b6a3a), smoothstep(.1, 1., r)); c = silk; c = mix(c, gold, ray * mix(.45, 1., g)); a = max(a, ray * mix(.4, .9, g));
      float l = max(foldLine * .9, hem); c = mix(c, mix(hex(0xffdf9c), hex(0xc99a4c), r), l); a = max(a, l * .95); if (dorsal) a = max(a, .85);
    }
    if (!dorsal) { float end = smoothstep(.55, 1., r); a *= 1. - end * mix(.55, .15, max(ray, hem)); } // la soie se défait en fils vers la pointe
    a = clamp(a, 0., 1.);
  } else if (part == 4) { c = dark ? hex(0xe0b45e) : mix(red_(0xe63c1f), hex(0xf6f3ee), cut(vUv.y - .4, .05)); c = mix(c, dark ? hex(0x6a4d22) : hex(0x46558c), cut(vUv.x - .3, .2)); }
  else if (part == 7) { float d = length(vUv), w = fwidth(d); c = hex(0x05070f); c = mix(c, hex(0xc8963e), cut(.09 - abs(d - .70), w) * cut(vUv.y + .15, .3)); if (!dark) c = mix(c, hex(0x46558c), cut(d - .84, w)); c = mix(c, vec3(1.), cut(.20 - length(vUv - vec2(-.26, .20)), w)); }
#else // le décor
  if (part == 5) { // feuille : aplats de nuit, nervures, bord éclairé
    float g = vUv.x, r = vUv.y, n = 15., q = g / TAU * n, qw = fwidth(q), rr = vFold, d = dot(vB.xy, MOON); float w = abs(fract(q) - .5), split = smoothstep(.45, .8, r) * .16; w = min(abs(w - split), w + step(.5, r) * 9.);
    float lobe = cut(.5 + .42 * sin(q * TAU) * (.4 + .6 * r) + d * .55 - .45 - .20 * r, .05); c = mix(hex(0x0a1a2c), hex(0x123048), lobe); c = mix(c, hex(0x07111f), cut(-d * r - .52 + .10 * sin(q * TAU), .04));
    c = mix(c, hex(0x2c5a74), cut(qw * .8 - w, qw) * smoothstep(1.02, .3, r) * .85); c = mix(c, hex(0x356882), cut(.075 - r, .01)); float e = (1. - r) * rr * 1.5; c = mix(c, mix(hex(0x1c3f58), hex(0x9cc4d6), cut(d - .15, .3)), cut(mix(1.6, 2.6, step(.15, d)) - e, 1.));
  } else if (part == 6) { // pétale : nacre, pointe de vermillon
    float u = vUv.x, r = vUv.y, ring = vA.z, d = -vB.y * .8 - vB.x * .4; float sh = cut(u * sign(vB.x * .854 - vB.y * .52 + .01) * .9 + .18 + d * .35, .05); c = mix(hex(0x6574a8), hex(0xd6d8ea), sh); c = mix(c, hex(0x44528a), cut(.30 + .05 * ring - r, .04));
    c = mix(c, mix(red_(0x9c3040), red_(0xe2553c), sh), cut(r - .80 - .10 * abs(u) + .03 * sin(u * 14.), .03)); float q = u * 4., qw = fwidth(q); c = mix(c, hex(0x8d99c4), cut(qw * .6 - abs(fract(q) - .5), qw) * .5 * step(r, .8));
    float w = fwidth(u); c = mix(c, hex(0xf7f4f2), cut(w * 1.6 - (1. - abs(u)), w)); 
  } else if (part == 8) { float d = length(vUv), g = atan(vUv.y, vUv.x), w = fwidth(d); c = mix(hex(0xa8702a), hex(0xf0c063), cut(.35 + .5 * sin(g * 22.) - (1. - d) * .4, .3)); c = mix(c, hex(0xd9b45c), cut(.58 - d, w)); c = mix(c, hex(0xf6dc93), cut(.50 - length(vUv + vec2(.05, .07)), w)); vec2 z = vUv * 5.2; z.x += mod(floor(z.y), 2.) * .5; c = mix(c, hex(0x7a5120), cut(.20 - length(fract(z) - .5), .1) * step(d, .46)); c = mix(c, hex(0x5a3a1c), cut(d - .93, w));
  }
#endif
  else { float d = length(vUv), w = fwidth(d); c = hex(0x4d90c4); a = .72; c = mix(c, hex(0xe8f4fa), cut(d - .80, w) * step(0., dot(vUv, vec2(.52, .85)))); float s = cut(.28 - length(vUv - MOON * .42), w); c = mix(c, vec3(1.), s); a = max(a, max(s, cut(d - .8, w) * .8)); }
  if (uShade > .5) { a *= part == 2 || part == 1 ? .75 : 1.; o = vec4(0., 0., 0., a); return; }
  if (part < 5 || part == 7) { float deep = uForm[dark ? 1 : 0].z; if (deep > 0.) { vec3 night = hex(0x0b1b42) + dot(c, vec3(.3, .5, .2)) * vec3(.05, .12, .28); if (uTint.a > .5) { vec3 k = pow(max(uTint.rgb, 0.), vec3(1. / 2.2)); night = mix(night, k * dot(night, vec3(.25, .45, .30)) / max(dot(k, vec3(.30, .50, .20)), .12), .55); } c = mix(c, night, smoothstep(0., .35, deep)); a = mix(a, min(1., a * 1.25), smoothstep(0., .3, deep)) * (1. - .22 * deep); } } // encore dans les profondeurs
  o = vec4(c * a, a); }`;


  // De quoi peindre l'eau : couleurs d'écran, bords nets, et l'inverse des tons de cinéma du moteur (light).
  const INK = /* glsl */ `vec3 hex(int n) { return vec3(n >> 16, (n >> 8) & 255, n & 255) / 255.; }
float cut(float d, float px) { return clamp(d / px + .5, 0., 1.); }
// L'ombre d'un dessin, décalée ; elle s'efface au bord de la toile, où l'on ne sait plus ce qui la porte.
float shadow(sampler2D t, vec2 u) { vec2 e = smoothstep(vec2(.5), vec2(.45), abs(u - .5)); return texture(t, u).a * e.x * e.y; }
// L'eau garde sa valeur et glisse vers la couleur choisie.
vec3 sea(int n) { vec3 c = hex(n); if (uTint.a < .5) return c; vec3 t = pow(max(uTint.rgb, 0.), vec3(1. / 2.2)); float l = dot(c, vec3(.25, .45, .30)); return mix(c, t * l / max(dot(t, vec3(.30, .50, .20)), .12), .55); }
vec3 light(vec3 c) { c = clamp(c, 0., .985); c = mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); vec3 a = 2.51 - 2.43 * c, b = .03 - .59 * c; return (-b + sqrt(b * b + 4. * a * .14 * c)) / (2. * a); }
`;
  // L'eau vue de dessus : des aplats d'encre, des lames de lumière en arc autour du centre, la lune que les rides tranchent. m : depuis le centre, dans l'unité de la bannière (430 de haut).
  // bend : les rides ; swirl : le tourbillon ; broken : la lune, entière (0) ou en éclats (1) ; busy : combien l'eau brille.
  const POND = /* glsl */ `
vec3 pond(vec2 m, vec2 bend, float moonR, float swirl, float broken, float busy) {
  vec2 q = m + bend; float l = length(q); vec2 d = rot(swirl * exp(-l / 230.) + uT * .022) * q / max(l, 1.);
  float big = noise(vec3(d * 1.6 + 3., l * .008)), glow = l * .0021 + .20 * (big - .5) + max(0., 1. - busy) * .30; // busy sous 1 : l'eau s'assombrit
  vec3 c = mix(sea(0x060b1a), sea(0x09152e), cut(1.05 - glow, .35)); c = mix(c, sea(0x0c2144), cut(.66 - glow, .02)); c = mix(c, sea(0x123260), cut(.40 - glow, .012)); float near = smoothstep(1.35, .15, glow);
  // Les lames : fines, couchées le long des cercles.
  float n = noise(vec3(d * (2.3 + l * .0024), l * .072 - uT * .05)), k = noise(vec3(d * (3.1 + l * .0030) + 7., l * .150 - uT * .09)), pn = max(fwidth(n) * 1.3, .004), pk = max(fwidth(k) * 1.3, .004);
  float calm = .30 * (1. - near) * (1. - smoothstep(.40, .72, noise(q * .0125 + 40.))); // au loin, l'eau ne brille que par endroits
  c = mix(c, mix(sea(0x0d1f3d), sea(0x1d4d88), near), cut(n - calm - mix(.80, .60, near) + .10 * (busy - 1.), pn)); c = mix(c, mix(sea(0x142b50), sea(0x4a8acb), near), cut(k - calm - mix(.88, .775, near) + .08 * (busy - 1.), pk) * mix(.75, .9, near));
  if (moonR > 0.) { vec2 z = q + vec2(150., 210.) * (1. - smoothstep(0., 2., abs(swirl))); float zl = length(z); vec2 zd = rot(swirl * exp(-l / 230.)) * z / max(zl, 1.); // les rides qui la tranchent viennent d'un peu plus loin
    float w = l + broken * 15. * (noise(vec3(d * 1.5 + 2., l * .035 - uT * .16)) - .5) * 2., s = noise(vec3(zd * 2.6 + 9., zl * .105 - uT * .16)), open = mix(-.10, .47, broken) - .16 * (1. - smoothstep(.1, 1., l / moonR)), px = max(fwidth(w), .5);
    float lit = cut(s - open, max(fwidth(s) * 1.4, .004)), moon = cut(moonR - w, px * 1.3) * lit, crater = cut(noise(m * .024 + 5.) * .65 + noise(m * .055) * .35 - .55, .02);
    c = mix(c, sea(0x2a5a98), cut(moonR * 1.20 - w, px * 1.3) * (1. - moon) * .55); c = mix(c, mix(hex(0xf0ecda), hex(0xc6cedb), crater), moon * .97); }
  return c; }
// Une ride qui s'élargit : déplace l'eau (bend) et dessine ses croissants. e : depuis son centre ; k : pas ; age en anneaux ; force.
float ripple(vec2 e, float pitch, float phase, float force, float reach, float seed, inout vec2 bend) {
  float l = length(e), k = l / pitch - phase, near = exp(-l / (pitch * reach)) * force; vec2 d = e / max(l, 1.); bend += d * sin(k * 6.2831853) * near * 9.;
  float arc = noise(vec3(d * 1.25 + seed * 7., floor(k) * 3.1)); return cut((arc - .40) * 8.8 * near - abs(fract(k) - .5) * pitch, max(fwidth(l), .4)) * step(.6, l / pitch) * near; }
`;
  const FINISH = { bloom: 0.10, gain: 1, spread: 0.5, soft: false };
  // Chaque dessin est essayé une fois sur une vignette, un par étape : la carte graphique le prépare sans figer la page.
  const warm = (G, meshes, passes) => I42.signature.tools.work((function* () {
    const { gl } = G, spot = G.target(8, 8), blank = G.target(8, 8), pixel = new Uint8Array(4), u = { uT: 0, uP: 0, uSpot: [4, 4, 2], uTint: [0, 0, 0, 0], uMouse: [0, 0], uSize: [8, 8], uMove: [0, 0, 1, 0], uForm: new Float32Array(8).fill(1), uShade: 0, uTuck: 0, uLine: 1, uFish: blank, uDecor: blank, uGhost: blank };
    const seen = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, spot.fbo); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4)); };
    for (const one of [...meshes, ...passes]) { one(u, spot); seen(); yield; }
    if (G.scene) { G.finish(FINISH); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); }
    G.free(spot); G.free(blank);
  })());
  const none = () => { const d = new Float32Array(DROPS * 4); return d; };
  Object.assign(K, { POND, PART, KNOTS, REACH, DROPS, FINISH, INK, STILL, VERTEX, PAINT, mix, clamp, soft, roll, wide, sheets, shoal, loop, swim, leaf, lotus, petal, drop, none, warm });
})();
