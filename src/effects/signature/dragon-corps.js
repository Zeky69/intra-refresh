// Dragon : le corps qui s'enroule autour de la photo, et sa tête. I42.signature.dragon.serpent(G) rend (s, { slide, … }, cible) => dessiner.
// Unité : le rayon de la photo. Le corps suit un chemin (u, en radians le long de l'anneau) : le faire glisser, c'est avancer dans le chemin.
(() => {
  const I42 = globalThis.I42;
  const { plate, PLATE, GRAIN, LIGHT, IRIS, PACK } = I42.signature.dragon;
  const TOTAL = 9.0, ROLL = 0.70; // longueur du corps, en radians ; de combien le dos se tourne vers nous
  const roll = (n) => { const x = Math.sin(n * 91.7 + 2.3) * 43758.5453; return x - Math.floor(x); };
  const mix = (a, b, k) => a + (b - a) * k, clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n)), step = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

  const sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, plus = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);

  // Rayon du corps, de la queue (0) à la nuque (1).
  const girth = (k) => 0.006 + 0.150 * Math.pow(step(0, 0.62, k), 0.80) - 0.036 * step(0.74, 0.97, k);
  // Le chemin : un tour et demi. La queue s'enroule sur le corps, la nuque se redresse vers nous.
  const HEAD_AT = 1.06, OVER = TOTAL - Math.PI * 2; // OVER : la longueur de queue qui repasse sur le corps
  function way(u, t, force) {
    const th = HEAD_AT + TOTAL - u, fat = 0.150 * force, twist = 1 - step(OVER - 0.35, OVER + 0.55, u), f = 3.55 + (OVER - u) * 3.75 + 0.10 * Math.sin(t * 0.5), wide = (0.196 - 0.035 * (1 - step(0, 1.2, u))) * force * twist;
    let r = 1.012 + fat + 0.010 * Math.sin(u * 2 - t * 0.7) + wide * Math.cos(f) * (Math.cos(f) < 0 ? 0.60 : 1), z = 0.012 * Math.sin(u * 1.5 - t * 0.55) + wide * 1.05 * Math.sin(f);
    const far = Math.max(0, -u), neck = Math.max(0, u - (TOTAL - 1.05));
    r += 0.10 * Math.max(0, 0.34 - Math.max(0, u)) * (u > -0.4 ? 1 : 0) + far * far * 0.30 + neck * neck * 0.16; z += far * 0.05 + neck * neck * 0.16; // avant d'arriver, il vient de loin
    return [Math.cos(th) * r, Math.sin(th) * r, z];
  }
  // La table lue par les sommets : 512 points du corps ; ligne 0 : place et rayon, 1 : direction, 2 : dos.
  const N = 512, FROM = -0.02, TO = 1.03, data = new Float32Array(N * 12);
  function trace(t, slide, force) {
    const at = (i) => way((FROM + (TO - FROM) * (i / (N - 1))) * TOTAL + slide, t, force);
    let before = at(-1), now = at(0);
    for (let i = 0; i < N; i++) {
      const next = at(i + 1), k = FROM + (TO - FROM) * (i / (N - 1)), T = unit(sub(next, before)), O = unit([-T[1], T[0], 0]), Z = cross(T, O), turn = ROLL + 0.05 * Math.sin(t * 0.6 + k * TOTAL), c = Math.cos(turn), s = Math.sin(turn);
      const fat = girth(clamp(k)) * force * (1 + 0.035 * Math.sin(t * 1.25 - k * TOTAL * 0.7) * step(0.3, 0.6, k));
      data.set([...now, fat], i * 4); data.set([...T, 0], (N + i) * 4); data.set([O[0] * c + Z[0] * s, O[1] * c + Z[1] * s, O[2] * c + Z[2] * s, 0], (2 * N + i) * 4);
      [before, now] = [now, next];
    }
    return data;
  }
  const WAY = /* glsl */ `
uniform float uForce; uniform sampler2D uWay; const float TOTAL = ${TOTAL.toFixed(3)};
void body(float u, out vec3 c, out vec3 t, out vec3 up, out vec3 side, out float fat) { float x = clamp((u / TOTAL - ${FROM.toFixed(3)}) / ${(TO - FROM).toFixed(3)}, 0., .9999) * ${N - 1}., f = fract(x); int i = int(x), j = min(i + 1, ${N - 1});
  vec4 p = mix(texelFetch(uWay, ivec2(i, 0), 0), texelFetch(uWay, ivec2(j, 0), 0), f); c = p.xyz; fat = p.w; t = normalize(mix(texelFetch(uWay, ivec2(i, 1), 0).xyz, texelFetch(uWay, ivec2(j, 1), 0).xyz, f)); up = normalize(mix(texelFetch(uWay, ivec2(i, 2), 0).xyz, texelFetch(uWay, ivec2(j, 2), 0).xyz, f)); side = cross(t, up); }
uniform vec3 uKey; uniform mat3 uSun;
vec4 place(vec3 p) { // vers la toile, avec un peu de perspective ; ou vers la lumière, pour l'ombre
#ifdef DARK
  vec3 q = uSun * p; return vec4(q.xy / 2.05, q.z / -4.2, 1.);
#else
  vec2 at = uSpot.xy + p.xy * (1. + p.z * .10) * uSpot.z; return vec4(at / uRes * 2. - 1., -p.z / 3., 1.);
#endif
}
vec3 inShade(vec3 p) { vec3 q = uSun * p; return vec3(q.xy / 2.05, q.z / -4.2) * .5 + .5; }
// La tête, au bout du corps : la mâchoire tourne, puis la nuque ; elle suit moins que le museau.
uniform float uJaw, uHead; uniform vec3 uNod;
void onHead(float jaw, inout vec3 p, inout vec3 n, inout vec3 tip) {
  if (jaw > .5) { vec2 pivot = vec2(.06, -.10); mat2 r = rot(-uJaw * smoothstep(-.12, .10, p.x)); p.xy = (p.xy - pivot) * r + pivot; n.xy = n.xy * r; }
  mat2 a = rot(uNod.x), b = rot(uNod.y), d = rot(uNod.z); float soft = smoothstep(-.30, .02, p.x); vec3 q = p, m = n, c, t, up, side; float fat;
  q.xy = q.xy * a; m.xy = m.xy * a; q.xz = q.xz * b; m.xz = m.xz * b; q.yz = q.yz * d; m.yz = m.yz * d; p = mix(p, q, soft); n = normalize(mix(n, m, soft));
  body(TOTAL, c, t, up, side, fat); p *= uHead * uForce; mat3 to = mat3(t, up, side); p = c + to * p; n = normalize(to * n); tip = normalize(to * tip); }`;
  // aB : place le long du corps, angle, largeur, longueur ; aC : sorte, hasard, pointe, levée. Sur la tête : aB : place et longueur ; aC : sorte, hasard, pointe, levée ; aD : la pente et la largeur ; aE : le sens et la braise.
  const BODY = /* glsl */ `uniform vec2 uRes; in vec3 aA; in vec4 aB, aC, aD, aE; out vec3 vAt, vNormal, vTip, vShade; out vec4 vForm; out float vHeat;
${WAY}${PLATE}
void main() {
  float kind = aC.x, seed = aC.y; vec3 q, n, p; vHeat = 0.;
  if (kind > 4.5) { scale(aA, vec4(aD.w, aB.w, aC.w, aC.z), .75, q, n); vec3 s = normalize(cross(aD.xyz, aE.xyz)); p = aB.xyz + s * q.x + aE.xyz * q.y + aD.xyz * q.z; n = normalize(s * n.x + aE.xyz * n.y + aD.xyz * n.z); vTip = aE.xyz; onHead(kind - 5., p, n, vTip); vHeat = aE.w; kind = 0.; }
  else {
    float u = aB.x, a = aB.y, fat; vec3 c, t, up, side; vec4 form = vec4(aB.zw * uForce, aC.w, aC.z);
    float thrill = pow(max(0., sin(u * .95 - uT * .62 + cos(a) * .5)), 14.); form.z += thrill * .30 * step(kind, .5); // un frisson remonte le corps : les écailles se lèvent sur son passage
    if (kind < .5 || kind > 2.5) scale(aA, form, kind < .5 ? 1. : 0., q, n);
    else if (kind < 1.5) { q = vec3(aA.x * form.x, aA.y * form.y, -.02 * form.x); n = vec3(0, 0, 1); } // la peau, dessous
    else { float v = aA.y, wide = form.x * pow(1. - v, .8); q = vec3(aA.x * wide * (1. - aA.z), form.y * (.40 * v + .55 * v * v) - form.y * .15, form.y * 1.2 * sin(v * 1.35)); n = normalize(vec3(aA.x * 1.6 * (1. + aA.z), -.35, .35 + .4 * (1. - abs(aA.x)))); q.y -= (1. - abs(aA.x)) * wide * 1.2; } // un piquant de la crête
    body(u - q.y / 1.16, c, t, up, side, fat); float turn = a + (kind > 1.5 && kind < 2.5 ? 0. : q.x / max(fat, .004));
    vec3 o = cos(turn) * up + sin(turn) * side, s = -sin(turn) * up + cos(turn) * side; p = c + o * (fat + q.z) + (kind > 1.5 && kind < 2.5 ? s * q.x : vec3(0));
    n = normalize(s * n.x - t * n.y + o * n.z); vTip = -t; vHeat = smoothstep(.84, 1., u / TOTAL) * (.6 + .4 * sin(uT * 1.25 - u)) * (kind > 2.5 ? 1.6 : 1.);
  }
  vNormal = n; vAt = p; vForm = vec4(aA.xy, seed, kind); vShade = inShade(p + n * .004); gl_Position = place(p);
}`;
  const SKIN = /* glsl */ `in vec3 vAt, vNormal, vTip, vShade; in vec4 vForm; in float vHeat; out vec4 o; ${LIGHT} uniform float uBehind;
void main() { vec3 v = vec3(0, 0, 1), n = normalize(vNormal); float lit = shaded(vShade, .0035), kind = vForm.w; vec3 c;
  if (dot(vAt.xy, vAt.xy) < .985 && vAt.z < uBehind) discard; // la photo cache ce qui passe derrière elle
  float heat = uEmber * vHeat;
  if (kind > .5 && kind < 1.5) c = shine(n, v, 0., .6, .12, lit * .3, 0.) + ember() * heat * .8;
  else if (kind > 1.5 && kind < 2.5) { float y = vForm.y; vec4 g = texture(uGrain, vec2(vForm.x * .2 + vForm.z * 3., y * .5)); n = normalize(n + vec3(g.xy * .25, 0.)); c = shine(n, v, .25 + .55 * smoothstep(.45, 1., y), .30, mix(.25, 1., smoothstep(0., .4, y)), lit, vForm.z); }
  else c = scaly(vForm.xy, vForm.z, n, normalize(vTip), v, lit, 0., heat);
  c *= mix(.55, 1., smoothstep(-.26, .10, vAt.z)); // ce qui passe dessous s'assombrit
  o = pack_(c, 1.); }`;

  // Les écailles du corps, rang par rang, en quinconce : larges sur le dos, plus serrées sur les flancs, plaques sous le ventre.
  function scales() {
    const one = [], two = []; const add = (u, a, w, l, kind, seed, point, lift) => { one.push(u, a, w, l); two.push(kind, seed, point, lift); };
    let u = 0.02, row = 0;
    const turn = (2 * Math.PI) / 15; // quinze écailles dans un tour
    while (u < TOTAL - 0.02) {
      const fat = girth(u / TOTAL), gap = Math.max(0.0115, fat * 0.27);
      for (let i = -2; i <= 5; i++) { const a = (i + (row % 2) * 0.5) * turn, d = roll(row * 13.1 + i), big = 1 + 0.16 * Math.cos(a); if (a < 2.35) add(u + gap * 0.9, a + (d - 0.5) * 0.05, fat * turn * 0.585 * big, gap * 2.35 * 1.16 * (0.94 + d * 0.12), 0, d, 0.75 + 0.25 * roll(d * 9), 0.10 + 0.10 * roll(d * 5)); }
      if (row % 2 === 0) add(u + gap, 2.62, fat * 0.52, gap * 2.9, 3, roll(row), 0.0, 0.05); // le ventre
      if (row % 3 === 0 && u > 0.35) add(u + gap * 1.4, 0, Math.max(0.010, fat * 0.115), Math.max(0.03, fat * 0.62) * (0.85 + 0.3 * (row % 2)), 2, roll(row + 7), 0, 0);
      u += gap; row++;
    }
    for (let v = 0; v < TOTAL; v += 0.24) for (let i = -1; i < 4; i++) add(v + 0.25, i * 0.8, girth(v / TOTAL) * 0.42, 0.30, 1, 0, 0, 0);
    const face = headScales(), all = one.length / 4, more = face.length / 16, each = Object.fromEntries(["aB", "aC", "aD", "aE"].map((name) => [name, [4, new Float32Array((all + more) * 4)]]));
    each.aB[1].set(one); each.aC[1].set(two);
    for (let i = 0; i < more; i++) for (let k = 0; k < 4; k++) each[["aB", "aC", "aD", "aE"][k]][1].set(face.slice(i * 16 + k * 4, i * 16 + k * 4 + 4), (all + i) * 4);
    return { ...plate(4, 4), each };
  }

  // ---------- La tête ----------
  // Une peau tendue sur des profils (x : de la nuque, 0, au museau, 1), puis tout ce qui la rend vivante : arcades, joues, naseaux, cornes, crocs.
  const curve = (points) => (x) => { let i = 1; while (i < points.length - 2 && x > points[i + 1][0]) i++; const [p0, p1, p2, p3] = [points[i - 1], points[i], points[i + 1], points[i + 2] ?? points[i + 1]], k = clamp((x - p1[0]) / (p2[0] - p1[0]), i === 1 ? -1 : 0, 1);
    const m1 = (p2[1] - p0[1]) / (p2[0] - p0[0] || 1) * (p2[0] - p1[0]), m2 = (p3[1] - p1[1]) / (p3[0] - p1[0] || 1) * (p2[0] - p1[0]); return (2 * k ** 3 - 3 * k * k + 1) * p1[1] + (k ** 3 - 2 * k * k + k) * m1 + (3 * k * k - 2 * k ** 3) * p2[1] + (k ** 3 - k * k) * m2; };
  const TOP = curve([[-0.3, 0.17], [-0.18, 0.19], [0, 0.225], [0.16, 0.25], [0.30, 0.245], [0.42, 0.185], [0.56, 0.128], [0.72, 0.112], [0.86, 0.116], [0.94, 0.092], [0.985, 0.045], [1, -0.03], [1.01, -0.04]]);
  const LIP = curve([[-0.3, -0.10], [-0.18, -0.10], [0, -0.10], [0.16, -0.075], [0.30, -0.040], [0.46, -0.050], [0.62, -0.062], [0.78, -0.050], [0.90, -0.066], [0.96, -0.085], [1, -0.055], [1.01, -0.05]]);
  const WIDE = curve([[-0.3, 0.16], [-0.18, 0.18], [0, 0.225], [0.14, 0.245], [0.28, 0.222], [0.42, 0.165], [0.56, 0.125], [0.72, 0.105], [0.86, 0.106], [0.94, 0.086], [0.985, 0.048], [1, 0.004], [1.01, 0.0]]);
  const CHIN = curve([[-0.3, -0.17], [-0.18, -0.20], [0, -0.255], [0.12, -0.262], [0.26, -0.215], [0.42, -0.165], [0.58, -0.142], [0.74, -0.135], [0.86, -0.140], [0.93, -0.110], [0.955, -0.075], [0.96, -0.07]]);
  const hill = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
  const EYE = [0.405, 0.098, 0.150], EYE_R = 0.058;
  // f : l'angle autour de la tête, 0 sur le dessus, 1 au milieu du flanc (en quarts de tour), 2 dessous.
  function skull(x, f) {
    const a = (f * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), mid = mix(0.02, -0.01, step(0.3, 0.8, x));
    let y = mid + (c > 0 ? (TOP(x) - mid) * c ** 0.85 : (LIP(x) - mid) * (-c) ** 0.42), z = WIDE(x) * Math.max(0, s) ** mix(0.85, 1.05, step(0.4, 0.7, x));
    let out = 0;
    out += 0.062 * hill(x, f, 0.33, 0.60, 0.13, 0.20) + 0.030 * hill(x, f, 0.46, 0.66, 0.07, 0.13); // l'arcade, qui surplombe l'œil
    out -= 0.060 * hill(x, f, 0.415, 0.93, 0.075, 0.16); // l'orbite
    out += 0.034 * hill(x, f, 0.20, 1.18, 0.12, 0.22) + 0.020 * hill(x, f, 0.40, 1.28, 0.16, 0.12); // la pommette
    out -= 0.022 * hill(x, f, 0.60, 0.95, 0.13, 0.22); // le creux de la joue, devant l'œil
    out += 0.030 * hill(x, f, 0.90, 0.62, 0.055, 0.30) - 0.030 * hill(x, f, 0.915, 0.80, 0.022, 0.13); // le naseau
    out += 0.016 * hill(x, f, 0.66, 0.0, 0.26, 0.10) + 0.014 * Math.exp(-(((f - 1.42) / 0.10) ** 2)) * step(0.25, 0.5, x); // l'arête du nez, la lèvre
    return [x, y + c * out, z + s * out];
  }
  const NOSE = skull(0.918, 0.82)[1];
  function jaw(x, f) { // la mâchoire du bas ; f de 0 (dessus) à 2 (dessous)
    const a = (f * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), lip = LIP(x) - 0.012, low = CHIN(x), mid = mix(lip, low, 0.35);
    const out = 0.016 * Math.exp(-(((f - 0.62) / 0.16) ** 2)) + 0.03 * hill(x, f, 0.08, 1.1, 0.10, 0.3);
    return [x, mid + (c > 0 ? (lip - mid) * c ** 0.4 : (low - mid) * (-c) ** 0.8) + c * out, WIDE(x + 0.03) * 0.90 * Math.max(0, s) ** 0.8 + s * out];
  }

  // Une surface et sa pente ; side : 1 pour le flanc que l'on voit, -1 pour l'autre.
  const on = (shape, x, f, side) => { const e = 0.006, p = shape(x, f), du = sub(shape(x + e, f), shape(x - e, f)), dv = sub(shape(x, Math.min(2, f + e)), shape(x, Math.max(0, f - e))); let n = unit(cross(dv, du)); if (n[2] * 1 + n[1] * Math.cos(f * 1.5708) < 0) n = n.map((v) => -v); const flip = (q) => [q[0], q[1], q[2] * side]; return { p: flip(p), n: flip(n), t: flip(unit(du)), s: flip(unit(dv)) }; };

  // Les écailles de la tête : la même forme que sur le corps, plus petite et moins levée. Seize nombres chacune.
  function headScales() {
    const list = [], add = ({ p, n, t }, w, l, lift, point, seed, lower = 0, heat = 0, way = -1) => list.push(...p, l, 5 + lower, seed, point, lift, ...n, w, ...t.map((v) => v * way), heat);
    let row = 0;
    for (let x = -0.24; x < 0.997; row++) {
      const size = mix(0.043, 0.024, step(0.15, 0.75, x)) * (x > 0.9 ? 0.85 : 1);
      let f = (row % 2) * 0.5 * size / 0.2;
      for (let k = 0; f < 1.40; k++) {
        const here = on(skull, x, f, 1), next = skull(x, f + 0.02), wide = Math.hypot(...sub(next, here.p)) / 0.02 || 0.2, d = roll(row * 17.3 + k), away = Math.hypot(here.p[0] - EYE[0], (here.p[1] - EYE[1]) * 1.25);
        if (away > EYE_R * 1.30 && Math.hypot(here.p[0] - 0.918, here.p[1] - NOSE) > 0.020) { const brow = hill(x, f, 0.33, 0.58, 0.14, 0.18); add(here, size * 0.60 * (1 + brow * 0.35), size * 1.45 * (1 + brow * 0.5), 0.10 + brow * 0.25 + 0.06 * d, 0.55 + 0.4 * d, d); if (f > 0.001 && f < 0.6) add(on(skull, x, f, -1), size * 0.60, size * 1.45, 0.12, 0.6, d); }
        f += (size * 1.02) / Math.max(wide, 0.03);
      }
      x += size * 0.80;
    }
    for (let i = 0; i < 21; i++) { const x = 0.13 + i * 0.041; add(on(skull, x + 0.02, 1.52, 1), 0.024, 0.050, 0.05, 0.1, roll(i + 60)); add(on(jaw, x + 0.015, 0.58, 1), 0.022, 0.050, 0.05, 0.1, roll(i + 90), 1); } // les lèvres
    row = 0;
    for (let x = -0.22; x < 0.93; row++) { const size = mix(0.042, 0.024, step(0.1, 0.7, x)); for (let f = 0.84 + (row % 2) * 0.08; f < 1.9; f += size * 1.02 / 0.19) { const d = roll(row * 7.7 + f * 9); add(on(jaw, x, f, 1), size * 0.60, size * 1.45, 0.10, 0.5 + 0.4 * d, d, 1, 1 - step(-0.1, 0.35, x)); } x += size * 0.80; }
    // Les paupières : trois rangs de petites écailles qui bordent l'œil en amande.
    const lid = (a, k) => { const y = Math.sin(a), tall = y > 0 ? 0.60 : 0.50; return [EYE[0] + Math.cos(a) * EYE_R * k * 1.12, EYE[1] + y * EYE_R * k * tall + Math.cos(a) * -0.010]; };
    for (let r = 0; r < 3; r++) for (let i = 0; i < 26; i++) {
      const a = ((i + (r % 2) * 0.5) / 26) * Math.PI * 2, k = 1.0 + r * 0.24, q = lid(a, k), far = Math.hypot((q[0] - EYE[0]) / EYE_R, (q[1] - EYE[1]) / EYE_R), z = EYE[2] + Math.sqrt(Math.max(0, 1.02 - far * far * 0.32)) * EYE_R * 0.92 - r * 0.005 + (Math.sin(a) > 0 ? 0.012 : 0);
      const n = unit([(q[0] - EYE[0]) * 5, (q[1] - EYE[1]) * 7 + 0.1, 1]), t = unit([Math.cos(a), Math.sin(a) * 0.8, 0]), s = unit(cross(n, t));
      add({ p: [q[0], q[1], z], n, t: unit(cross(s, n)) }, 0.0095 + r * 0.002, 0.020, 0.12, 0.3, roll(i + r * 40), 0, 0, 1);
    }
    return list;
  }

  function head() {
    const A = [], B = [], C = [], index = [];
    const put = (p, n, kind, u, v, seed, glow = 0) => { A.push(...p, kind); B.push(...n, seed); C.push(u, v, glow); return A.length / 4 - 1; };
    const grid = (nu, nv, fn) => { const from = A.length / 4; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) fn(i / nu, j / nv); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = from + j * (nu + 1) + i; index.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); } };
    for (const side of [1, -1]) for (const [shape, base] of [[skull, 1], [jaw, 11]]) grid(56, 22, (i, j) => { const x = -0.28 + (1 - (1 - i) ** 1.7) * (shape === skull ? 1.279 : 1.234), { p, n } = on(shape, x, j * 2, side); put(p, n, base, x, j * 2, base > 9 ? 1 : 0); });
    // Les yeux : une bille, l'iris tourné vers l'avant et vers nous.
    for (const side of [1, -1]) grid(18, 18, (i, j) => { const a = i * Math.PI * 2, b = j * 1.5, d = [Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a), Math.cos(b)]; put([EYE[0] + d[0] * EYE_R, EYE[1] + d[1] * EYE_R * 0.95, side * (EYE[2] - 0.004 + d[2] * EYE_R * 0.9)], [d[0], d[1], d[2] * side], 4, d[0], d[1], 0); });
    // Cornes, piquants et crocs : des cônes courbés. way(k) : leur ligne ; r : le rayon à la base.
    function horn(way, r, kind, rings, seed, nu = 12, nv = 26) {
      grid(nu, nv, (i, j) => { const e = 0.01, c = way(j), t = unit(sub(way(j + e), way(j - e))), s = unit(cross(t, [0.13, 0.2, 0.97])), b = cross(s, t), a = i * Math.PI * 2, bump = rings ? 0.10 * Math.pow(Math.abs(Math.sin(j * rings)), 0.6) * (1 - j * 0.7) : 0, w = r * (Math.pow(1 - j, 0.85) * (1 + bump) + 0.012), n = unit(plus(s.map((v) => v * Math.cos(a)), b, Math.sin(a)));
        put(plus(c, n, w), unit(plus(n, t, 0.25 + (rings ? 0.45 * Math.cos(j * rings) * Math.sign(Math.sin(j * rings)) * (1 - j) : 0))), kind, i, j, seed); });
    }
    const bend = (a, b, c, d) => (k) => { const m = 1 - k; return a.map((_, i) => m ** 3 * a[i] + 3 * m * m * k * b[i] + 3 * m * k * k * c[i] + k ** 3 * d[i]); };
    for (const side of [1, -1]) {
      const z = (n) => n * side;
      horn(bend([0.16, 0.19, z(0.12)], [-0.06, 0.38, z(0.19)], [-0.36, 0.46, z(0.27)], [-0.70, 0.36, z(0.24)]), 0.062, 2, 40, 0.3, 14, 60);
      horn(bend([0.06, 0.06, z(0.21)], [-0.10, 0.11, z(0.30)], [-0.28, 0.12, z(0.35)], [-0.44, 0.03, z(0.35)]), 0.040, 2, 26, 0.6, 12, 40);
      for (const [x, y, w, l] of [[0.05, -0.10, 0.21, 0.24], [0.02, -0.19, 0.17, 0.18], [0.12, -0.235, 0.12, 0.13]]) horn(bend([x, y, z(w)], [x - l * 0.4, y - l * 0.08, z(w + 0.05)], [x - l * 0.75, y - l * 0.20, z(w + 0.07)], [x - l, y - l * 0.45, z(w + 0.06)]), 0.026, y < -0.15 ? 12 : 2, 14, w, 10, 18);
      for (const [x, f, l] of [[0.42, 0.52, 0.11], [0.31, 0.50, 0.15], [0.20, 0.62, 0.11]]) { const p = skull(x, f); horn(bend(p.map((v, i) => (i === 2 ? v * side * 0.94 : v * (i ? 0.96 : 1))), [x - l * 0.3, p[1] + l * 0.32, side * (p[2] + 0.02)], [x - l * 0.7, p[1] + l * 0.5, side * (p[2] + 0.03)], [x - l, p[1] + l * 0.45, side * (p[2] + 0.03)]), 0.021, 2, 9, f, 9, 14); }
      for (const [x, l, r] of [[0.915, 0.075, 0.013], [0.83, 0.036, 0.009], [0.76, 0.030, 0.008], [0.69, 0.055, 0.011], [0.61, 0.030, 0.008], [0.54, 0.026, 0.008]]) { const p = skull(x, 1.55); horn(bend([x, p[1] + 0.012, side * p[2] * 0.97], [x - l * 0.05, p[1] - l * 0.35, side * (p[2] * 0.99)], [x - l * 0.18, p[1] - l * 0.7, side * p[2] * 0.98], [x - l * 0.42, p[1] - l, side * p[2] * 0.95]), r, 3, 0, x, 8, 8); }
      for (const [x, l, r] of [[0.875, 0.050, 0.010], [0.79, 0.030, 0.008], [0.65, 0.028, 0.008]]) { const p = jaw(x, 0.5); horn(bend([x, p[1] - 0.01, side * p[2] * 0.9], [x, p[1] + l * 0.35, side * p[2] * 0.93], [x - l * 0.1, p[1] + l * 0.7, side * p[2] * 0.94], [x - l * 0.3, p[1] + l, side * p[2] * 0.92]), r, 13, 0, x, 8, 8); }
    }
    for (let i = 0; i < 9; i++) { const x = 0.90 - i * 0.055, l = 0.030 + 0.010 * Math.sin(i * 1.3) + i * 0.003, y = TOP(x) + 0.004; horn(bend([x, y, 0], [x - l * 0.2, y + l * 0.5, 0], [x - l * 0.7, y + l * 0.9, 0], [x - l * 1.3, y + l, 0]), 0.012, 2, 0, i * 0.1, 8, 8); }
    return { aA: [4, new Float32Array(A)], aB: [4, new Float32Array(B)], aC: [3, new Float32Array(C)], index: new Uint32Array(index) };
  }
  const HEAD = /* glsl */ `uniform vec2 uRes; in vec4 aA, aB; in vec3 aC; out vec3 vAt, vNormal, vShade; out vec4 vForm;
${WAY}
void main() { float lower = step(9.5, aA.w); vec3 p = aA.xyz, n = aB.xyz, t = vec3(-1, 0, 0); onHead(lower, p, n, t); vNormal = n; vAt = p; vForm = vec4(aC.xy, aB.w, aA.w - lower * 10.); vShade = inShade(p + n * .004); gl_Position = place(p); }`;
  const FACE = /* glsl */ `in vec3 vAt, vNormal, vShade; in vec4 vForm; out vec4 o; uniform vec2 uGaze; uniform float uSlit, uPix, uWink; ${LIGHT}${IRIS}
void main() { vec3 v = vec3(0, 0, 1), n = normalize(vNormal), c; float lit = shaded(vShade, .0030), kind = vForm.w, seed = vForm.z;
  if (kind < 1.5) { // la peau sous les écailles, et le dedans de la gueule, éclairé par la braise de la gorge
    float x = vForm.x, f = vForm.y, in_ = seed > .5 ? smoothstep(.62, .40, f) : smoothstep(1.60, 1.78, f); c = shine(n, v, 0., .62, .20, lit * .5, 0.) * smoothstep(1.02, .92, x);
    c = mix(c, mix(vec3(.010, .0035, .003), ember() * (.60 + .25 * sin(uT * 1.25)) * uEmber, pow(smoothstep(.78, .05, x), 1.8)) * (.5 + .8 * noise(vec2(x * 40., f * 9.))), in_); }
  else if (kind < 2.5) { float y = vForm.y; vec4 g = texture(uGrain, vec2(vForm.x * 3. + seed, y * .55)); n = normalize(n + vec3(-.34, .94, 0.) * g.x * .16); c = shine(n, v, .06 + .80 * smoothstep(.40, 1., y) + g.w * .10, .26 + g.z * .20, mix(.30, 1., smoothstep(0., .16, y)) * (.6 + .4 * (1. - g.z)), lit, .2 + .3 * y); }
  else if (kind < 3.5) { vec3 bone = vec3(.52, .40, .26) * mix(.35, 1., vForm.y); c = bone * (max(dot(n, uKey), 0.) * lit * 1.6 + .14 + .25 * max(dot(n, uRim), 0.)) + studio(reflect(-v, n), .25) * .06 + pow(max(dot(n, normalize(v + uKey)), 0.), 60.) * lit; }
  else { vec2 p = (vForm.xy - uGaze) / .86; float hole; c = iris(p, uGaze, uSlit, .6, uPix, hole) * 1.25 * (.55 + .45 * lit); vec3 r = reflect(-v, n); c += studio(r, .05) * .03 + pow(max(dot(r, uKey), 0.), 260.) * 14.; c = mix(c, shine(n, v, .1, .30, .6, lit, seed) + vec3(.010, .006, .004), step(1. - 2.1 * uWink, vForm.y + .15 * vForm.x)); }
  o = pack_(c, 1.); }`;

  function serpent(G, stage, { grain, fibres }) {
    const path = stage.table(N, 3);
    const skin = stage.part(BODY, SKIN, scales), face = stage.part(HEAD, FACE, head);
    const norm = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    return (s, to, { slide = 0, jaw = 0.13, slit = 0.2, gaze = [0, 0], nod = [0, 0, 0], ember = 1, wink = 0 } = {}) => {
      const force = Math.min(1.25, s.force);
      grain.once(); fibres.once(); path.write(trace(s.t, slide, force));
      const a = Math.sin(s.t * 0.32) * 0.34 + s.look.x * 0.5, key = norm([-0.42 + a, 0.66 + s.look.y * 0.2, 0.62]), x = norm(cr([0, 1, 0], key)), y = cr(key, x);
      const sun = [x[0], y[0], key[0], x[1], y[1], key[1], x[2], y[2], key[2]]; // colonnes
      const more = s.base({ uGrain: grain, uFibres: fibres, uWay: path, uBehind: -0.03, uForce: force, uKey: key, uRim: norm([0.72, -0.30, -0.34]), uEmber: ember, uJaw: jaw, uHead: 0.80, uNod: nod, uGaze: gaze, uSlit: slit, uWink: wink, uPix: 1.2 / (0.036 * s.spot.r), uRes: [to.w, to.h] });
      more.uSun = sun;
      stage.draw(to, [[skin, more], [face, more]]);
      // Où est l'œil, pour sa lueur : le même calcul que pour les sommets, à la main.
      const last = Math.round((1 - FROM) / (TO - FROM) * (N - 1)), read = (line) => [...data.subarray((line * N + last) * 4, (line * N + last) * 4 + 3)], [c, T, U] = [read(0), read(1), read(2)], S = cross(T, U), k = 0.80 * force, p = c.map((v, i) => v + (T[i] * EYE[0] + U[i] * EYE[1] + S[i] * (EYE[2] + 0.05)) * k), z = 1 + p[2] * 0.1;
      return { uSunX: x, uSunY: y, uSunZ: key, uShade: stage.shade, uEye: [p[0] * z, p[1] * z, ember, 0] };
    };
  }
  // Ce que le dragon laisse sur la photo et la carte : une ombre portée douce, et la lueur de son œil.
  const TOUCH = /* glsl */ `${PACK} precision highp sampler2DShadow; uniform sampler2DShadow uShade; uniform vec3 uSunX, uSunY, uSunZ; uniform sampler2D uBeast; uniform vec4 uEye;
float dark(vec2 p, float wide) { vec3 w = vec3(p, -.07), q = vec3(dot(uSunX, w), dot(uSunY, w), dot(uSunZ, w)); q = vec3(q.xy / 2.05, q.z / -4.2) * .5 + .5; if (any(greaterThan(abs(q - .5), vec3(.49)))) return 0.; float sum = 0., a = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) * TAU; for (int i = 0; i < 26; i++) { vec2 d = vec2(cos(a), sin(a)) * sqrt((float(i) + .5) / 26.) * wide; a += 2.39996; sum += texture(uShade, vec3(q.xy + d, q.z)); } return 1. - sum / 26.; }
vec4 touch(vec2 p) { vec4 b = unpack_(texture(uBeast, gl_FragCoord.xy / uRes)); float far = length(p), pad = smoothstep(1.06, 1.0, far), near = exp(-max(0., 1.03 - far) * 7.) * pad; // le bord de la photo se creuse sous le corps
  float a = max(dark(p, .035) * mix(.40 * smoothstep(1.9, 1.3, far), .66, pad), max(near * .55, .86 * smoothstep(.985, 1.0, far) * smoothstep(1.085, 1.055, far))); vec3 hot = mix(vec3(1., .40, .06), uTint.rgb / max(luma(uTint.rgb), .05) * .4, uTint.a); vec2 e = p - uEye.xy; float glow = exp(-length(e) * 13.) * .10 + exp(-length(e) * 42.) * .16;
  return vec4(b.rgb + hot * glow * uEye.z, b.a + a * (1. - b.a)); }`;
  // Au repos : il avance et recule d'un souffle, sa tête dérive, il cligne, son œil cherche la souris. bout-à-bout avec la fin de l'arrivée.
  function idle(t, look) {
    const wink = Math.max(0, 1 - Math.abs(((t + 1.1) % 5.3) - 0.12) / 0.12), breath = 0.5 + 0.5 * Math.sin(t * 1.25);
    return { slide: 0.045 * Math.sin(t * 0.42), jaw: 0.085 + 0.055 * breath, nod: [0.05 * Math.sin(t * 0.53) + look.y * 0.10, 0.10 * Math.sin(t * 0.37 + 1) - look.x * 0.10, 0.07 * Math.sin(t * 0.31)], slit: 0.17 + 0.05 * Math.sin(t * 0.8), gaze: [clamp(0.10 * Math.sin(t * 0.7) + look.x * 0.25, -0.25, 0.25), clamp(look.y * 0.2, -0.2, 0.2)], wink, ember: 0.85 + 0.3 * breath };
  }
  Object.assign(I42.signature.dragon, { serpent, TOTAL, TOUCH, idle });
})();
