// Kitsune : la matière partagée par le cadre, l'arrivée et la bannière.
// Tout le renard est fait de tubes souples (tronc, tête, oreilles, pattes, queues), dont l'axe et l'épaisseur sont calculés à chaque image et rangés
// dans une petite texture. La peau, sombre, cache ce qui est derrière ; des milliers de fils de soie poussent dessus et suivent le sens du poil.
(() => {
  const I42 = globalThis.I42;
  const M = 40, ROWS = 22, TAIL = 8, CORD = 17; // stations par tube ; tubes ; la première queue ; le cordon vermillon
  const roll = (n) => { const x = Math.sin(n * 91.17 + 3.7) * 43758.5453; return x - Math.floor(x); };

  // ---------- Le squelette : des tubes ----------
  const V = {
    add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit: (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, k) => a.map((x, i) => x + (b[i] - x) * k),
  };
  const spline = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  // Un tube : des points de contrôle [x, y, z, dessus, dessous, côté] ; side : la direction du côté, constante (un membre reste dans son plan) ou rien (repère qui glisse sans se tordre).
  function rig() {
    const data = new Float32Array(ROWS * M * 12);
    function put(row, at, T, N, r) { data.set([...at, r[0], ...T, r[1], ...N, r[2]], (row * M + put.i) * 12); }
    function tube(row, points, side = null, place = null) {
      const n = points.length - 1, line = [];
      for (let i = 0; i < M; i++) {
        const x = (i / (M - 1)) * n, k = Math.min(n - 1, Math.floor(x)), t = x - k, [a, b, c, d] = [points[Math.max(0, k - 1)], points[k], points[k + 1], points[Math.min(n, k + 2)]];
        const v = b.map((_, j) => (n < 2 ? b[j] + (c[j] - b[j]) * t : spline(a[j], b[j], c[j], d[j], t)));
        line.push([place ? place.at(v) : v.slice(0, 3), v.slice(3).map((r) => Math.max(0.0005, r) * (place?.scale ?? 1))]);
      }
      const across = side && place ? place.turn(side) : side;
      let up = null;
      for (let i = 0; i < M; i++) {
        const T = V.unit(V.sub(line[Math.min(M - 1, i + 1)][0], line[Math.max(0, i - 1)][0]));
        let N;
        if (across) N = V.unit(V.cross(across, T));
        else { up ??= V.unit(V.cross(Math.abs(T[2]) > 0.95 ? [0, 1, 0] : [0, 0, 1], T)); N = V.unit(V.add(up, T, -V.dot(up, T))); up = N; }
        put.i = i; put(row, line[i][0], T, N, line[i][1]);
      }
    }
    return { data, tube };
  }

  // ---------- Les nuanceurs ----------
  const RIG = /* glsl */ `
uniform highp sampler2D uRig; uniform vec2 uSize; uniform vec3 uEye; uniform float uT; uniform vec4 uTint;
const float TAU = 6.2831853; const float LAST = ${M - 1}.;
float rand(float n) { return fract(sin(n * 127.1) * 43758.5453); }
// Le tube « row », à la station s : l'axe, sa direction, le haut de la section, et ses trois demi-largeurs.
void bone(float row, float s, out vec3 p, out vec3 T, out vec3 N, out vec3 r) {
  float x = clamp(s, 0., 1.) * LAST, i = min(floor(x), LAST - 1.), f = x - i; int k = int(i) * 3, y = int(row);
  vec4 a = mix(texelFetch(uRig, ivec2(k, y), 0), texelFetch(uRig, ivec2(k + 3, y), 0), f), b = mix(texelFetch(uRig, ivec2(k + 1, y), 0), texelFetch(uRig, ivec2(k + 4, y), 0), f), c = mix(texelFetch(uRig, ivec2(k + 2, y), 0), texelFetch(uRig, ivec2(k + 5, y), 0), f);
  p = a.xyz; T = normalize(b.xyz); N = normalize(c.xyz); r = vec3(a.w, b.w, c.w);
}
// Un point à la surface (rho = 1), dedans ou au-dessus.
vec3 skin(float row, float s, float th, float rho, out vec3 n, out vec3 T, out float fat) {
  vec3 p, N, r; bone(row, s, p, T, N, r); vec3 B = cross(T, N); float c = cos(th), d = sin(th), h = c > 0. ? r.x : r.y; fat = h;
  n = normalize(N * c / max(h, 1e-4) + B * d / max(r.z, 1e-4)); return p + (N * c * h + B * d * r.z) * rho;
}
// Ce qui est de l'autre côté du corps (les pattes du fond) s'enfonce dans l'ombre.
float beyond(float row, vec3 p) { if (row < 3.5 || row > 7.5) return 0.; vec4 m = texelFetch(uRig, ivec2(54, 0), 0), b = texelFetch(uRig, ivec2(56, 0), 0); return smoothstep(.15, -.45, (p.z - m.z) / max(b.w, 1.)); }
// Une vraie perspective : z vient vers la personne.
vec4 view(vec3 p) { float w = max(.05, 1. - p.z / uEye.z); vec2 q = (p.xy - uEye.xy) / w + uEye.xy; return vec4((q / uSize * 2. - 1.) * w, clamp(-p.z / uEye.z * .25, -.99, .99) * w, w); }`;

  // La lumière : une lune derrière, en haut à droite (contre-jour), et une lueur douce de face. Les tons vont de la nuit indigo à l'or pâle, puis à l'ivoire.
  const LIGHT = /* glsl */ `
uniform vec3 uMoon; uniform float uGlow;
vec3 ink() { return mix(vec3(.0075, .010, .040), uTint.rgb * .030 + .003, uTint.a * .8); }
vec3 dusk() { return mix(vec3(.036, .043, .125), uTint.rgb * .12 + vec3(.010, .011, .020), uTint.a * .8); }
vec3 gold() { float l = max(max(uTint.r, max(uTint.g, uTint.b)), .05); return mix(vec3(.98, .60, .27), uTint.rgb / l * .80 + .05, uTint.a); }
vec3 silk() { float l = max(max(uTint.r, max(uTint.g, uTint.b)), .05); return mix(vec3(1., .885, .72), mix(vec3(.95), uTint.rgb / l, .22), uTint.a); }
const vec3 CINNABAR = vec3(.80, .050, .018);
vec3 ramp(float x) { vec3 c = mix(ink(), dusk(), smoothstep(0., .26, x)); c = mix(c, gold() * .60, smoothstep(.15, .50, x)); c = mix(c, silk(), smoothstep(.44, .92, x)); return c * (1. + max(0., x - 1.) * 1.3); }`;
  // Le masque, sur la tête : s va de la nuque (0) au nez (1), a est l'angle depuis le dessus du crâne. Rend (vermillon, œil, iris, sombre).
  const MASK = /* glsl */ `
float stroke(vec2 q, float x0, float x1, float mid, float wide) { float t = clamp((q.x - x0) / (x1 - x0), 0., 1.); return smoothstep(.0022, -.0006, abs(q.y - mid) - wide * sqrt(t) * pow(1. - t, .6) * 1.9) * step(.001, t) * step(t, .999); }
uniform float uLid; // paupières : 0 ouvertes, 1 closes
vec4 mask(float s, float th) {
  float a = abs(mod(th + 3.14159, 6.28318) - 3.14159); vec2 q = vec2((s - .455) * .45, (1.02 - a) * .072); q = mat2(.91, -.42, .42, .91) * q; // x vers le nez, y vers le haut, œil incliné
  float x = q.x / .032, h = (1. - x * x) * (q.y > 0. ? mix(.0165, -.0075, uLid) : .0090), lid = abs(q.y) - max(0., h); float eye = smoothstep(.0012, -.0012, lid) * step(abs(x), 1.);
  float iris = eye * smoothstep(.0150, .0125, length(q - vec2(.001, .0025))), pupil = smoothstep(.0010, -.0006, length((q - vec2(.001, .0025)) * vec2(3.4, 1.)) - .0105);
  float lash = smoothstep(.0050, .0022, max(lid, abs(q.x) - .034)) * (1. - eye);
  float red = stroke(vec2(-q.x, q.y), .026, .125, .004 + 2.2 * q.x * q.x, .0060); // le trait qui file vers l'oreille
  vec2 f = vec2((s - .12) * .45, a * .085); red = max(red, stroke(f, .0, .135, 0., .0062)); red = max(red, stroke(f - vec2(.012, 0), .0, .080, .020 + f.x * .06, .0040)); // la flamme du front
  vec2 c = vec2((s - .10) * .45, (a - 1.62) * .10); red = max(red, max(stroke(c, .0, .105, c.x * .10, .0036), stroke(c - vec2(.008, 0), .0, .085, .021 + c.x * .06, .0032)));
  float mouth = smoothstep(.0032, .0008, abs((a - 2.02 + (s - .8) * .5) * .036)) * smoothstep(.56, .64, s), nose = smoothstep(-.012, .012, s - mix(.875, .945, smoothstep(.9, 2.2, a)));
  return vec4(red, eye, iris * (1. - pupil), max(max(lash, mouth * .85), nose));
}`;

  // La peau : un fond sombre et mat qui cache l'arrière, ourlé de lumière. Sur la tête, le masque.
  const SKIN_V = /* glsl */ `
in vec4 aAt; out vec3 vN, vT; out vec2 vS; out float vDim; flat out float vRow; uniform float uThin;
void main() { vec3 n, T; float fat; vec3 p = skin(aAt.x, aAt.y, aAt.z, uThin, n, T, fat); vN = n; vT = T; vS = aAt.yz; vRow = aAt.x; vDim = 1. - .62 * beyond(aAt.x, p); gl_Position = view(p); }`;
  const SKIN_F = /* glsl */ `
in vec3 vN, vT; in vec2 vS; in float vDim; flat in float vRow; uniform float uFlat, uFade, uShade; out vec4 o;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float grain(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }
// Le sous-poil, peint dans la peau : des mèches couchées dans le sens du poil, à deux finesses.
float under(float s, float a, float row) { float k = row < .5 ? 1. : row < 3.5 ? .7 : .45; a += (row < .5 ? 1.3 : -.8) * s; return .55 * grain(vec2(a * 15. * k, s * 17. + row * 9.)) + .45 * grain(vec2(a * 42. * k + 7., s * 26. + row * 5.)); }
void main() {
  vec3 n = normalize(vN); float face = clamp(n.z, 0., 1.), rim = pow(1. - face, 2.6), back = .5 + .5 * dot(n, uMoon), key = clamp(dot(n, normalize(vec3(-.35, .55, .75))), 0., 1.);
  if (uFlat > .5) { o = vec4(0, 0, 0, 1); return; }
  if (vRow > 7.5 && n.z < 0.) discard;
  if (uShade > 0.) { o = vec4(vec3(.002, .003, .010) * uShade, uShade) * smoothstep(.05, .95, face) * smoothstep(1., .9, vS.x) * uFade; return; } // l'ombre qu'une queue pose sur les autres
  if (vRow > ${CORD - 0.5}) { float w = fract(vS.x * 26. + vS.y * .31831) - .5, ply = sqrt(max(0., 1. - 4. * w * w)); vec3 m = normalize(n + normalize(vT) * w * 1.5); float d = clamp(dot(m, normalize(vec3(.35, .65, .7))), 0., 1.); o = vec4((CINNABAR * (.06 + .85 * d * d) * (.35 + .65 * ply) + vec3(1., .72, .45) * pow(clamp(dot(m, normalize(vec3(.3, .5, .9))), 0., 1.), 26.) * .5) * uFade, uFade); return; }
  float s = vS.x; vec3 c; float a = 1.;
  if (vRow > ${TAIL - 0.5}) { float m = grain(vec2(vS.y * 11. + s * 9., s * 5. + vRow * 7.)) * .5 + grain(vec2(vS.y * 34. + s * 20., s * 9. + vRow)) * .5; c = ramp(.02 + .13 * key + (.30 * key + .22 * smoothstep(.45, 1., s)) * smoothstep(.36, .74, m)) * .85 + gold() * rim * .05; a = smoothstep(1., .80, s) * .94 * smoothstep(0., .02, s); }
  else {
    float a_ = abs(mod(s >= 0. ? vS.y + 3.14159 : 0., 6.28318) - 3.14159), form = smoothstep(-.35, .85, dot(n, normalize(vec3(uMoon.x * .45, .80, .45)))), m = smoothstep(.22, .78, under(s, a_, vRow));
    c = ramp((.035 + .50 * form * mix(.30, 1.05, m) + .42 * rim * back * back) * vDim);
    if (vRow > 3.5) { float toe = smoothstep(.905, .93, s) * smoothstep(.985, .96, s); c *= 1. - .8 * toe * smoothstep(.13, .03, abs(a_ - .42)) - .5 * toe * smoothstep(.10, .02, a_); c = mix(c, vec3(.006, .006, .014), smoothstep(.972, .985, s) * .85); } // les doigts, puis les griffes
    if (vRow > .5 && vRow < 1.5) { vec4 m = mask(s, vS.y); c = mix(c, ramp(.24 + .30 * key), .7 * smoothstep(.06, .34, s)); c = mix(c, CINNABAR * (.55 + .6 * key), m.x); c = mix(c, vec3(.004, .004, .010) + (s > .92 ? pow(clamp(dot(n, normalize(vec3(.2, .75, .6))), 0., 1.), 14.) * .5 : 0.), m.w); c = mix(c, vec3(.010, .004, .004), m.y); c += gold() * vec3(1., .80, .55) * m.z * uGlow * (.55 + .5 * smoothstep(-.2, .6, n.y)); }
    if (vRow > 1.5 && vRow < 3.5) { float in_ = smoothstep(.1, .8, cos(vS.y)); c = mix(c, mix(CINNABAR * .20, ink(), smoothstep(.1, .8, s)), in_ * .8); }
  }
  a *= uFade; o = vec4(c * a, a);
}`;

  // Les fils : chacun est un ruban de quelques segments, qui court sur la surface de son tube et s'en écarte vers la pointe.
  // aRoot : tube, station de départ, angle, longueur (en stations, négative vers l'arrière) ; aWay : départ et fin en épaisseur (1 : la surface), largeur, hasard.
  const HAIR_V = /* glsl */ `
in vec4 aRoot, aWay; uniform float uSteps, uWide, uLeast, uLoose, uOut, uDraw, uFade, uBib; out vec4 vC; out float vX;
void main() {
  float v = float(gl_VertexID >> 1) / uSteps, side = float(gl_VertexID & 1) * 2. - 1., row = aRoot.x, rnd = aWay.w, r2 = rand(rnd * 7.3 + 1.7), r3 = rand(rnd * 3.1 + 5.9), tail = step(${TAIL - 0.5}, row);
  float s = aRoot.y + aRoot.w * v, e = .012 * sign(aRoot.w), th = aRoot.z, turn = tail * (.9 + .5 * r2) + (r3 - .5) * .7 * (1. - tail), wave = uLoose * sin(uT * (1.1 + r2) + rnd * 40. + s * 7.) * v * v;
  float rho = mix(aWay.x, aWay.y, pow(v, 1.6)) + tail * uOut * smoothstep(.72, 1., s) * (aWay.y - .8) + wave * (.4 + r3), rho2 = rho + (aWay.y - aWay.x) * .03;
  th += turn * (s - aRoot.y) * (tail > .5 ? 1. : 3.) + wave * .8; if (row < .5) th += 5. * sin(th) * (aRoot.y - s); else if (row > 3.5 && tail < .5) th += 3.5 * sin(th) * (s - aRoot.y); // le poil descend vers le ventre, et vers l'arrière des pattes
  vec3 n, T, n2, T2; float fat, fat2; vec3 p = skin(row, s, th, rho, n, T, fat), q = skin(row, s + e, th, rho2, n2, T2, fat2);
  if (row < .5) { p += T * min(0., s) * fat * 36.; q += T2 * min(0., s + e) * fat * 36.; } else if (s + e > 1. || s + e < 0.) q = p + T * sign(aRoot.w) * fat * .2; // les poils de la croupe couvrent l'attache des queues
  vec4 a = view(p), b = view(q); vec2 dir = (b.xy / b.w - a.xy / a.w) * uSize; dir = dir / max(length(dir), 1e-4); vec3 way = normalize(q - p + T * 1e-4);
  float big = 1. / a.w, taper = min(1., v * 7. + .25) * pow(max(0., 1. - v), .55) + .02, wide = aWay.z * uWide * big * taper, thin = min(1., wide / uLeast); wide = max(wide, uLeast);
  gl_Position = a; gl_Position.xy += vec2(-dir.y, dir.x) * side * (wide * .5 + .5) / uSize * 2. * a.w; vX = side * (wide * .5 + .5) / (wide * .5);
  // La lumière sur un fil : elle glisse en bandes de satin là où il est en travers du reflet.
  float face = n.z, rim = pow(1. - clamp(face, 0., 1.), 2.), back = .5 + .5 * dot(n, uMoon), key = clamp(dot(n, normalize(vec3(-.35, .55, .75))) * .6 + .4, 0., 1.);
  vec3 H = normalize(uMoon * .8 + vec3(0, .1, 1.)), H2 = normalize(vec3(-.5, .75, .9)), S = normalize(way + n * (r2 - .5) * .35); float x1 = dot(S, H), x2 = dot(S, H2), sheen = pow(sqrt(max(0., 1. - x1 * x1)), 46.), soft = pow(sqrt(max(0., 1. - x2 * x2)), 11.);
  float l; vec3 c; float alpha;
  if (tail > .5) {
    float tip = smoothstep(.52, .97, s), root = smoothstep(.0, .30, s);
    l = .06 + step(.62, r3) * (.10 + .12 * root) + .26 * key * soft + .16 * soft * root + .78 * sheen * (.30 + .70 * back) + .95 * rim * back * back + .12 * rim + .46 * tip * (.30 + .70 * key) + (rnd - .5) * .18; l *= mix(.50, 1., root) * mix(.62, 1., smoothstep(-.9, .3, n.y)) * mix(.45, 1., smoothstep(.45, 1.02, rho));
    c = ramp(l); float red = step(.955, r3) * smoothstep(.02, .16, s) * smoothstep(.80, .45, s); c = mix(c, CINNABAR * (.25 + 1.0 * l), red * .85);
    alpha = mix(.55, .92, r2) * smoothstep(-.35, .10, face);
  } else {
    float form = smoothstep(-.35, .85, dot(n, normalize(vec3(uMoon.x * .45, .80, .45)))), layer = r3 < .24 ? .28 : r3 < .62 ? .74 : 1.12; // trois couches : l'ombre entre les mèches, le poil, les jarres d'ivoire
    l = .045 + layer * (.10 + .56 * form) * (.62 + .55 * v) + .34 * sheen * back * form + 1.25 * rim * back * back + .10 * rim + (rnd - .5) * .12;
    float bib = 0.; if (row < .5) bib = max(uBib, smoothstep(.62, .80, aRoot.y) * smoothstep(-.1, -.75, cos(aRoot.z))); if (row > .5 && row < 1.5) { bib = smoothstep(1.35, 1.75, abs(aRoot.z)) * .8; l += .16 * key; } l += bib * (.16 + .26 * key); // poitrail et joues clairs
    if (row > 3.5) l *= mix(1., .70, smoothstep(.45, .8, s)) * (1. - .62 * beyond(row, p)); // les gants, un peu plus sombres
    if (row > 1.5 && row < 3.5) l *= mix(1., .35, smoothstep(.55, .95, s));
    c = ramp(l); alpha = mix(.55, .95, r2) * smoothstep(-.30, .05, face); if (row > 3.5) alpha *= smoothstep(.06, .24, s); if (row > .5 && row < 1.5) alpha *= smoothstep(.90, .84, aRoot.y);
    if (row > .5 && row < 1.5) { vec4 m = mask(aRoot.y, aRoot.z), m2 = mask(s, th); c = mix(c, CINNABAR * (.45 + .8 * key + rim * .5), max(m.x, m2.x)); alpha *= (1. - max(max(m.y, m.w), max(m2.y, m2.w))); }
  }
  float shown = smoothstep(0., .06, uDraw - s * tail - (1. - tail) * rnd * .9); // les fils se tracent
  alpha *= thin * uFade * shown * smoothstep(1., .82, v); vC = vec4(c * alpha, alpha);
}`;
  const HAIR_F = /* glsl */ `in vec4 vC; in float vX; out vec4 o; void main() { o = vC * smoothstep(1.35, .55, abs(vX)); }`;

  // Les herbes : des brins libres. aRoot : pied (pixels), direction, longueur ; aWay : courbure, largeur, hasard, sorte (0 à 1 : une feuille, de loin à près ; 2 à 3 : une soie de plumeau).
  const BLADE_V = /* glsl */ `
in vec4 aRoot, aWay; uniform vec2 uSize, uMoonAt; uniform vec4 uTint; uniform float uSteps, uLeast, uReach; out vec4 vC; out float vX;
void main() {
  float v = float(gl_VertexID >> 1) / uSteps, side = float(gl_VertexID & 1) * 2. - 1., silky = step(1.5, aWay.w), near = aWay.w - 2. * silky, a = aRoot.z + aWay.x * v * v, b = aRoot.z + aWay.x * .5 * v * v;
  vec2 way = vec2(sin(b), cos(b)), p = aRoot.xy + way * aRoot.w * v, dir = vec2(sin(a), cos(a)); float wide = aWay.y * mix(pow(1. - v, .8) * min(1., .4 + v * 4.), pow(max(0., 1. - v), .5), silky), thin = min(1., wide / uLeast); wide = max(wide, uLeast);
  p += vec2(dir.y, -dir.x) * side * (wide * .5 + .5); vX = side * (wide * .5 + .5) / (wide * .5); gl_Position = vec4(p / uSize * 2. - 1., 0, 1);
  // Contre-jour : plus près de la lune, plus de lumière au travers ; le pied reste dans le noir.
  float moon = exp(-pow(length((p - uMoonAt) * vec2(1., .8)) / uReach, 2.)), up = smoothstep(0., .9, v); vec3 deep = mix(vec3(.010, .014, .048), vec3(.0012, .0017, .0065), near), lit = mix(vec3(.20, .20, .34), vec3(1., .80, .50), moon);
  vec3 c = silky > .5 ? mix(vec3(.030, .034, .085), lit, .10 + .60 * moon * (.4 + .6 * v)) * (.45 + .55 * aWay.z) * mix(1., .75, near) : deep + lit * (.010 + .22 * moon * step(.62, aWay.z)) * up * (.3 + .7 * aWay.z);
  c = mix(c, uTint.rgb / max(max(uTint.r, max(uTint.g, uTint.b)), .05) * dot(c, vec3(.33)), .35 * uTint.a); float alpha = thin * mix(1., .55 + .3 * aWay.z, silky); vC = vec4(c * alpha, alpha);
}`;

  // ---------- Le pinceau : une toile lissée, où l'on pose peaux et fils dans l'ordre voulu ----------
  function brush(G) {
    const { gl } = G, later = gl.getExtension("KHR_parallel_shader_compile"), home = gl.getParameter(gl.VERTEX_ARRAY_BINDING), mine = [];
    function program(vertex, fragment) {
      const id = gl.createProgram();
      for (const [kind, text] of [[gl.VERTEX_SHADER, `#version 300 es\nprecision highp float;\n${vertex}`], [gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;\n${fragment}`]]) { const shader = gl.createShader(kind); gl.shaderSource(shader, text); gl.compileShader(shader); gl.attachShader(id, shader); }
      gl.linkProgram(id);
      const item = { id, places: new Map(), ok: false }; mine.push(item); return item;
    }
    const before = G.settled; // la toile n'est prête que si ces dessins-là le sont aussi
    G.settled = () => before() && mine.every(({ id }) => !later || gl.getProgramParameter(id, later.COMPLETION_STATUS_KHR));
    const part = `uniform float uT; uniform vec4 uTint;\n${LIGHT}\n${MASK}\n`.replace("uniform float uT; ", "");
    const skins = program(RIG + SKIN_V, part + SKIN_F), hairs = program(RIG + LIGHT + MASK + HAIR_V, HAIR_F), blades = program(BLADE_V, HAIR_F);
    const tex = gl.createTexture(); let sized = false, smooth = null, size = [1, 1];
    function load(rig) {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
      if (!sized) { sized = true; gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, M * 3, ROWS); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); }
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, M * 3, ROWS, gl.RGBA, gl.FLOAT, rig.data);
    }
    function use(item, uniforms) {
      if (!item.ok) { if (!gl.getProgramParameter(item.id, gl.LINK_STATUS)) throw new Error(gl.getAttachedShaders(item.id).map((one) => gl.getShaderInfoLog(one)).join("\n") || gl.getProgramInfoLog(item.id)); item.ok = true; }
      gl.useProgram(item.id); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
      for (const [name, v] of Object.entries({ uRig: 0, uSize: size, ...uniforms })) {
        if (!item.places.has(name)) item.places.set(name, gl.getUniformLocation(item.id, name));
        const at = item.places.get(name); if (!at) continue;
        if (name === "uRig") gl.uniform1i(at, 0); else if (typeof v === "number") gl.uniform1f(at, v); else if (Array.isArray(v)) gl[`uniform${v.length}fv`](at, v);
      }
    }
    // La peau de tous les tubes, rangée tube par tube.
    const ACROSS = 18, ALONG = 36, each = ACROSS * ALONG * 6; let grid = null;
    function mold() {
      const list = [], corner = (row, i, j) => list.push(row, i / ALONG, (j / ACROSS) * 2 * Math.PI, 0);
      for (let row = 0; row < ROWS; row++) for (let i = 0; i < ALONG; i++) for (let j = 0; j < ACROSS; j++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) corner(row, i + a, j + b);
      grid = gl.createVertexArray(); gl.bindVertexArray(grid); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STATIC_DRAW);
      const at = gl.getAttribLocation(skins.id, "aAt"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 0, 0);
    }
    // Des fils : [[8 nombres], …]. Rend un paquet à dessiner en tout ou en partie.
    function pack(list, steps, item = hairs) {
      const vao = gl.createVertexArray(), store = gl.createBuffer();
      let ready = false;
      const fill = () => { gl.bindBuffer(gl.ARRAY_BUFFER, store); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list.flat()), gl.STATIC_DRAW); ready = true; };
      return { vao, steps, count: list.length, bind(first) { gl.bindVertexArray(vao); if (!ready) fill(); gl.bindBuffer(gl.ARRAY_BUFFER, store); ["aRoot", "aWay"].forEach((name, i) => { const at = gl.getAttribLocation(item.id, name); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 32, first * 32 + i * 16); gl.vertexAttribDivisor(at, 1); }); } };
    }
    function open(to) {
      size = [to.w, to.h];
      if (smooth?.w !== to.w || smooth.h !== to.h) {
        if (smooth) { gl.deleteRenderbuffer(smooth.color); gl.deleteRenderbuffer(smooth.deep); gl.deleteFramebuffer(smooth.fbo); }
        const many = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); smooth = { w: to.w, h: to.h, fbo: gl.createFramebuffer(), color: gl.createRenderbuffer(), deep: gl.createRenderbuffer() }; gl.bindFramebuffer(gl.FRAMEBUFFER, smooth.fbo);
        for (const [one, kind, place] of [[smooth.color, gl.RGBA16F, gl.COLOR_ATTACHMENT0], [smooth.deep, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { gl.bindRenderbuffer(gl.RENDERBUFFER, one); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, kind, to.w, to.h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, place, gl.RENDERBUFFER, one); }
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, smooth.fbo); gl.viewport(0, 0, to.w, to.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL);
    }
    function skin(uniforms, first, count = 1, deep = false) {
      use(skins, { uThin: 0.96, uFlat: 0, uShade: 0, uFade: 1, uGlow: 1, uLid: 0, ...uniforms }); if (!grid) mold(); gl.bindVertexArray(grid);
      if (deep) gl.enable(gl.DEPTH_TEST); gl.drawArrays(gl.TRIANGLES, first * each, count * each); gl.disable(gl.DEPTH_TEST);
    }
    function hair(set, uniforms, first = 0, count = set.count, deep = false) {
      use(hairs, { uSteps: set.steps, uFade: 1, uDraw: 2, uLoose: 0.05, uOut: 0.5, uLeast: 1, uWide: 1, uGlow: 1, uLid: 0, uBib: 0, ...uniforms }); set.bind(first);
      if (deep) { gl.enable(gl.DEPTH_TEST); gl.depthMask(false); }
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, set.steps * 2 + 2, count);
      gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
    }
    function grass(set, uniforms) { use(blades, { uSteps: set.steps, uLeast: 1, ...uniforms }); set.bind(0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, set.steps * 2 + 2, set.count); }
    // Un trou rond (la photo) dans ce qui est déjà posé : les queues de derrière passent dessous.
    const punched = program("uniform vec3 uHole; uniform vec2 uSize; out vec2 vP; void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vP = q * 1.02; gl_Position = vec4((uHole.xy + vP * uHole.z) / uSize * 2. - 1., 0, 1); }", "in vec2 vP; uniform vec3 uHole; out vec4 o; void main() { o = vec4(clamp((1. - length(vP)) * uHole.z + .5, 0., 1.)); }");
    function punch(hole) { use(punched, { uHole: hole }); gl.bindVertexArray(home); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
    function close(to) {
      gl.disable(gl.BLEND); gl.bindVertexArray(home); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, smooth.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.fbo);
      gl.blitFramebuffer(0, 0, to.w, to.h, 0, 0, to.w, to.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    }
    return { load, pack, blades, open, skin, hair, grass, punch, close };
  }

  // ---------- La toison ----------
  // Une queue : des fils longs, des plus profonds aux plus libres, rangés dans cet ordre (le dessous d'abord).
  function brushOf(row, count) {
    const list = [];
    for (let i = 0; i < count; i++) {
      const n = i + row * 977, k = i / count, th = roll(n) * 2 * Math.PI, c = roll(n + 0.4), b = roll(n + 0.31), tint = roll(n + 0.13);
      if (k < 0.62) { const s = 0.78 * Math.pow(b, 0.85), long = Math.min(0.995 - s, 0.24 + 0.36 * roll(n + 0.62)); list.push([row, s, th, long, 0.45 + 0.7 * k, 0.72 + 0.42 * k + 0.10 * c, 0.65 + 0.9 * roll(n + 0.77), tint]); } // la soie, longue et lisse
      else if (k < 0.94) { const s = 0.06 + 0.86 * Math.pow(b, 0.8), long = Math.min(0.995 - s, 0.07 + 0.13 * roll(n + 0.62)); list.push([row, s, th, long, 0.88, 1.08 + 0.34 * c, 0.55 + 0.6 * roll(n + 0.77), tint]); } // la fourrure, courte, qui gonfle le contour
      else { const s = 0.10 + 0.55 * b, long = Math.min(0.97 - s, 0.25 + 0.25 * roll(n + 0.62)); list.push([row, s, th, long, 0.95, 1.20 + 0.55 * c, 0.5, tint]); } // quelques fils libres
    }
    return list;
  }
  // Le pelage du corps : court sur le museau et les pattes, long au poitrail, aux joues, derrière les cuisses et les coudes.
  const COAT = [[0, 0.34], [1, 0.17], [2, 0.05], [3, 0.05], [4, 0.09], [5, 0.075], [6, 0.12], [7, 0.105]];
  function coat(count, parts = COAT) {
    const list = [];
    for (const [row, part] of parts) for (let i = 0, n = Math.round(count * part); i < n; i++) {
      const k = i * 1.37 + row * 613, a = roll(k), b = roll(k + 0.21), c = roll(k + 0.47), th = a * 2 * Math.PI, under = -Math.cos(th);
      let s = b, long, out = 1.06 + 0.10 * c, wide = 0.55 + 0.5 * roll(k + 0.9);
      if (row === 0) { s = 0.03 + 0.95 * b; const bib = Math.max(0, Math.min(1, (s - 0.58) / 0.2)) * Math.max(0, under * 0.6 + 0.5); long = -(0.035 + 0.05 * c + 0.05 * bib + (c > 0.93 ? 0.07 : 0)); out += 0.16 * bib * c + (c > 0.93 ? 0.10 : 0); if (i % 14 === 0) { s = 0.12 * b + 0.01; long = -0.07 - 0.07 * c; out = 1.05 + 0.35 * c; } }
      else if (row === 1) { s = 0.985 * Math.pow(b, 0.9); const cheek = Math.max(0, 1 - Math.abs(s - 0.2) / 0.22); long = -(0.035 + 0.03 * c + 0.13 * cheek * c); if (s + long < 0) long = -s; out = 1.02 + 0.05 * c + 0.30 * cheek * c * Math.max(0, under * 0.5 + 0.6); wide *= 0.75; }
      else if (row < 4) { s = 0.9 * b; long = Math.min(0.99 - s, 0.12 + 0.16 * c); out = 1.03 + 0.14 * c; wide *= 0.7; }
      else { s = 0.02 + 0.93 * b; const rear = Math.max(0, -Math.cos(th)) * Math.max(0, 1 - s * 1.7); long = 0.045 + 0.05 * c + 0.05 * rear; out = 1.04 + 0.10 * c + 0.22 * rear * c; if (s + long > 0.99) long = 0.99 - s; wide *= 0.8; }
      list.push([row, s, th, long, 0.94, out, wide, roll(k + 0.63)]);
    }
    return list;
  }
  // La bavette du dormeur : de longs poils souples qui tombent en pointe.
  const bib = (count) => Array.from({ length: count }, (_, i) => { const k = i * 1.91 + 77, s = 0.30 + 0.70 * roll(k), c = roll(k + 0.3); return [0, s, roll(k + 0.6) * 2 * Math.PI, -Math.min(s * 0.98, 0.18 + 0.30 * c), 0.9, 1.12 + 0.55 * c * c, 0.7 + 0.5 * c, roll(k + 0.8)]; });
  I42.signature.kitsune = { bib, M, ROWS, TAIL, CORD, V, roll, rig, brush, brushOf, coat };
})();
