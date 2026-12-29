// Breaker : l'arrivée. La nuit, une vague énorme se lève devant l'objectif, sa crête s'allume, la lèvre s'abat sur l'écran ;
// l'eau blanche coule sur la vitre, se déchire en filets et en gouttes, et dévoile la page. L'anneau se lève autour de la photo.
//   D.arrive(G) => (s, textures, anneau)
(() => {
  const I42 = globalThis.I42, D = I42.signature.deferlante;
  const { seg, mix, ease } = I42.signature.tools;
  const roll = (n) => { const x = Math.sin(n * 41.7 + 6.3) * 43758.5453; return x - Math.floor(x); };

  // ---------- La vague ----------
  // Une grille : le long de la courbe (v), et le long de la crête (x, plus serrée au milieu).
  const [LONG, LARGE] = [330, 200];
  function grille() {
    const a = [], index = [];
    for (let j = 0; j <= LARGE; j++) for (let i = 0; i <= LONG; i++) {
      const u = i / LONG, v = u < 0.2 ? (u / 0.2) * 0.2 : u < 0.75 ? 0.2 + ((u - 0.2) / 0.55) * 0.58 : 0.78 + ((u - 0.75) / 0.25) * 0.22, x = (j / LARGE) * 2 - 1;
      a.push(v, 7 * x + 21 * x ** 5);
      if (i < LONG && j < LARGE) { const k = j * (LONG + 1) + i, l = k + LONG + 1; index.push(k, k + 1, l, k + 1, l + 1, l); }
    }
    return { aA: [2, new Float32Array(a)], index: [1, new Uint32Array(index)] };
  }
  const MER = /* glsl */ `${I42.gl.common}${D.VAGUE}
uniform sampler2D uRides; uniform vec4 uOnde, uVue; uniform vec3 uOeil; uniform vec2 uCanvas; // uOnde : place, hauteur, moment, sommet ; uVue : lacet, tangage, roulis, focale
mat3 regard() { float a = uVue.x, b = uVue.y, c = uVue.z; mat3 y = mat3(cos(a), 0, -sin(a), 0, 1, 0, sin(a), 0, cos(a)), x = mat3(1, 0, 0, 0, cos(b), sin(b), 0, -sin(b), cos(b)), z = mat3(cos(c), sin(c), 0, -sin(c), cos(c), 0, 0, 0, 1); return z * x * y; }
vec4 ecran(vec3 p) { vec3 e = regard() * (p - uOeil); return vec4(e.x * uVue.w * uCanvas.y / uCanvas.x, e.y * uVue.w, (-e.z - .05) * 1.002 - .05, -e.z); }
// La mer entière tient dans une courbe : l'arrière jusqu'à l'horizon, la vague, le creux, et l'eau sous l'objectif.
vec3 mer(float v, float x, out vec4 q) {
  float side = (x - uOnde.w) * 1.5 / (uOnde.y + .3), far = abs(side); float H = uOnde.y * (1. - .40 * smoothstep(1.2, 9., far)) * (1. + .05 * sin(side * 1.1 + .6) + .018 * sin(side * 3.7 + uT * .4));
  float ph = clamp(uOnde.z + (side < 0. ? .030 * min(far, 3.) - .02 * far : -.085 * pow(far, 1.2)) + .02 * sin(side * 2.1 + 2.), .0, .93); q = prof(v, ph);
  float lip = exp(-pow((v - LEVRE) / .022, 2.)) * smoothstep(.36, .6, ph), finger = noise(vec2(x * 3.2, uT * 1.2)) * .5 + noise(vec2(x * 9., uT * 2.6 + 9.)) * .3 + noise(vec2(x * 23., uT * 3. + 4.)) * .2;
  float stretch = q.x < -2. ? 1. + pow(-q.x - 2., 2.4) * 1.6 : q.x > 2. ? 1. + (q.x - 2.) * .25 : 1.; vec3 p = vec3(x, q.y * H, uOnde.x + q.x * H * .92 * stretch);
  p.z += lip * (finger - .45) * .16 * H; p.y -= lip * (finger - .40) * .34 * H;
  vec2 g = vec2(x, v * 5.2 + uT * .10); float calm = smoothstep(9., 1., far) * smoothstep(.0, .12, v); vec4 r = textureLod(uRides, g * .115, 1.), s = textureLod(uRides, p.xz * .16 + uT * .012, 1.); // les bosses de la houle, et le clapot du creux
  float sea = 1. - smoothstep(.03, .22, q.y); p.y += (s.b * .13 * sea + (r.b * .055 + .10 * (noise(vec2(x * 1.1, v * 6. + uT * .3)) - .5)) * calm * (1. - lip)) * 1.5; return p;
}`;
  const LAME = `${MER}
in vec2 aA; out vec3 vPos, vN; out vec4 vEau; out vec3 vOu;
void main() {
  vec4 q, z; float v = aA.x, x = aA.y + uOnde.w * .8, e = .0026, f = .02 + abs(aA.y) * .01; vec3 p = mer(v, x, q); vN = normalize(cross(mer(v + e, x, z) - mer(v - e, x, z), mer(v, x + f, z) - mer(v, x - f, z)));
  vPos = p; vEau = vec4(q.z * uOnde.y, q.w, q.x, q.y); vOu = vec3(v, x, uOnde.z); gl_Position = ecran(p);
}`;
  const CIELS = /* glsl */ `${D.EAU}
uniform sampler2D uCiel; uniform vec3 uLampe, uOeil;
vec3 nuit(vec3 d, float rough) { vec2 u = vec2(atan(d.x, -d.z) / TAU + .5, asin(clamp(d.y, -1., 1.)) / 3.14159 + .5); return textureLod(uCiel, u, rough * 7.).rgb; }`;
  const FACE = /* glsl */ `${CIELS}
in vec3 vPos, vN; in vec4 vEau; in vec3 vOu; uniform float uOmbre; out vec4 o;
void main() {
  vec3 n = normalize(vN), to = uOeil - vPos, eye = normalize(to); float far = length(to); bool inside = dot(n, eye) < 0.; if (inside) n = -n; vec3 plain = n, lamp = normalize(uLampe);
  float v = vOu.x, x = vOu.y, high = vEau.w, d = max(vEau.x, .015), wall = smoothstep(.06, .30, high), flow = uT * .16;
  // Les stries : l'eau est aspirée le long de la face, des fils serrés qui montent jusqu'à la lèvre. Dans le creux, un clapot.
  vec4 a = texture(uRides, vec2(x * .30, v * 2.1 + flow)), b = texture(uRides, vec2(x * .85 + .3, v * 4.3 + flow * 1.7)), c = texture(uRides, vec2(x * 2.1 + .6, v * 8. + flow * 2.4)), e = texture(uRides, vPos.xz * .30 + uT * vec2(.02, .035)), g = texture(uRides, vPos.xz * 1.1 - uT * vec2(.05, .03));
  vec2 face = a.rg * vec2(1.2, .5) + b.rg * vec2(1.1, .35) + c.rg * vec2(.8, .22), sea = e.rg * 1.4 + g.rg * .9, slope = mix(sea, face, wall) * mix(1., .35, smoothstep(6., 26., far));
  vec3 side = vec3(1, 0, 0), up = normalize(cross(n, side)); side = cross(up, n); n = normalize(n - side * slope.x * .62 - up * slope.y * .62); if (dot(n, eye) < .03) n = normalize(n + eye * (.05 - dot(n, eye)));
  float nv = clamp(dot(n, eye), 0., 1.), F = .02 + .98 * pow(1. - nv, 5.); vec3 r = reflect(-eye, n); r.y = abs(r.y) * .97 + .015;
  // Le contre-jour : la lune est derrière la vague. Elle traverse la crête, s'éteint vers le pied.
  d *= .75 + .8 * (a.b + .35 * b.b + .2); vec3 thrown = refract(-eye, n, .75); float toward = pow(max(dot(thrown, lamp) * .5 + .5, 0.), 3.), rise = smoothstep(.18, 1.02, high);
  vec3 through = absorbe(d * 2.3 / max(nv, .45) + .10) * (vec3(.95, 1.05, .82) * (.30 + 1.9 * toward) * rise * rise), deep = absorbe(1.25) * vec3(.085, .12, .14) * (.25 + .9 * rise) + vec3(.0012, .0035, .005);
  float web = textureLod(uMousse, vec2(x * .42, v * 3.2 + flow * .9) + slope * .02, 2.5).r; through *= .62 + .75 * smoothstep(.55, .05, web);
  vec3 col = (deep + through) * mix(.22, 1., vEau.y) + nuit(r, .10 + .02 * far * .3) * F * mix(.30, 1.15, vEau.y); vec3 h = normalize(lamp + eye); col += vec3(.80, .95, 1.) * GGX(max(dot(n, h), 0.), .20) * .05 * vEau.y * (1. - wall * .5);
  // L'écume : la frange de la lèvre, la crête soufflée, les veines étirées sur la face, la dentelle du creux, le bouillon au pied.
  float mood = smoothstep(.30, .62, vOu.z), tip = exp(-pow((v - LEVRE) / .022, 2.)) * mood, crest = smoothstep(.25, .33, v) * smoothstep(.46, .40, v) * mood, cloud = texture(uMousse, vec2(x * .10, v * 1.3 + flow * .5)).b - .5;
  float veins = smoothstep(.52, .62, v) * smoothstep(.995, .80, v) * (.17 + .12 * mood), pit = exp(-pow((vEau.z - 1.45) / .5, 2.)) * step(.7, v) * smoothstep(.62, .8, vOu.z), back = (1. - smoothstep(.22, .30, v)) * .05;
  float foam = max(max(tip, crest * .42), max(veins, max(pit * .95, back))); foam += cloud * mix(1.5, .5, tip); foam *= smoothstep(30., 9., far);
  vec2 q1 = mix(vPos.xz * .30 + uT * .006, vec2(x * .34, v * 2.1 + flow), wall), l1 = dentelle(q1 + slope * .012, clamp(foam, 0., 1.)), l2 = dentelle(q1 * 2.7 + .4 + slope * .02, clamp(foam * 1.25 - .10, 0., 1.)); vec4 froth = texture(uMousse, q1 * 7.);
  float relief = clamp((texture(uMousse, q1 + slope * .012 + vec2(.0025, .0035)).r - texture(uMousse, q1 + slope * .012).r) * 9., -1., 1.); float k = max(l1.x * (.7 + .3 * froth.g), l2.x * .9), lit = max(l1.y, l2.y) * (.6 + .8 * froth.a * (.5 + froth.g)), sun = clamp(dot(plain, lamp) * .5 + .5, 0., 1.); lit *= 1. + .75 * relief;
  vec3 white = (vec3(.050, .080, .095) + vec3(.80, .95, 1.) * (.10 * sun + .55 * rise * exp(-vEau.x * 4.) + .10 * smoothstep(-.3, .9, plain.y))) * lit * mix(.35, 1., vEau.y); col = mix(col, white * 1.5, k);
  // La brume de mer mange le lointain.
  col = mix(col, nuit(normalize(vec3(-eye.x, .03, -eye.z)), .45) * .8, 1. - exp(-far * far * .0016)); o = vec4(min(col, vec3(4.)) * uOmbre, 1.);
}`;

  // ---------- Les embruns de la crête ----------
  // Le vent de terre arrache la crête et la renvoie en crinière par-dessus le dos ; la lune la prend à revers.
  const POUSSIERES = 3200;
  function crin() {
    const a = [], b = [];
    for (let n = 0; n < POUSSIERES; n++) for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]) { a.push(x, y); b.push(roll(n + 0.13), roll(n + 0.41), roll(n + 0.67), roll(n + 0.89)); }
    return { aA: [2, new Float32Array(a)], aB: [4, new Float32Array(b)] };
  }
  const CRIN = `${MER}
in vec2 aA; in vec4 aB; uniform float uSouffle; out vec3 vBout; out vec4 vPart;
void main() {
  float rate = .7 + .8 * aB.x, k = uT * rate + aB.y * 7., n0 = floor(k), life = k - n0, age = life / rate, veil = step(.80, aB.w), low = step(.80, aB.z); vec3 h = hash3(vec3(aB.xy * 73., mod(n0, 89.))); vec4 q;
  float x = uOnde.w + (h.y - .5) * mix(9., 6., low), v = mix(mix(.27, .43, h.x), LEVRE + (h.x - .5) * .03, step(.55, aB.z)); if (low > .5) v = mix(.80, .88, h.x); vec3 p = mer(v, x, q);
  vec3 go = low > .5 ? vec3((h.z - .5) * .8, .5 + 1.3 * h.x, .7 * h.z) : vec3((h.z - .5) * .5, .25 + .75 * h.z, -.5 - 1.1 * h.x); float drag = (1. - exp(-age * 1.7)) / 1.7; p += go * drag * uOnde.y; p.y -= .55 * age * age * mix(1., .25, veil);
  p += (vec3(noise(p * 2.3 + uT * .4), noise(p * 2.3 + 7. + uT * .4), 0) - .5) * .35 * age; vec4 g = ecran(p); float size = mix(.0022 + .0060 * pow(h.z, 7.), .14 + .30 * h.z, veil) * (1. + age) * (.6 + .4 * uOnde.y), px = 1.3 / uCanvas.y * g.w / uVue.w * 2., wide = max(size, px);
  vec2 off = aA * wide * uVue.w * mix(vec2(1), vec2(1.7, .8), veil); { float tw = (h.x - .5) * 1.4; off = mat2(cos(tw), sin(tw), -sin(tw), cos(tw)) * off; } g.xy += vec2(off.x * uCanvas.y / uCanvas.x, off.y); float near = smoothstep(.12, .5, g.w); gl_Position = g.w < .1 ? vec4(2, 2, 2, 1) : g; vBout = vec3(aA, veil);
  float mood = low > .5 ? smoothstep(.66, .82, uOnde.z) : smoothstep(.22, .55, uOnde.z); vPart = vec4(smoothstep(0., .1, life) * smoothstep(1., .3, life) * mix(min(1., size * size / (px * px) * 1.4), .006, veil) * mood * near * uSouffle * smoothstep(.3, .6, q.y + low), low, h.xy);
}`;
  const GRAIN = /* glsl */ `uniform sampler2D uMousse; in vec3 vBout; in vec4 vPart; out vec4 o; void main() { float r = dot(vBout.xy, vBout.xy), a = smoothstep(1., .1, r) * vPart.x; if (vBout.z > .5) { vec4 m = texture(uMousse, vBout.xy * .13 + vPart.zw * 9.); a = pow(max(0., 1. - r), 1.6) * smoothstep(.36, .86, m.b * .8 + m.a * .42 + .12 * (1. - r)) * vPart.x * 1.7; } o = vec4(mix(vec3(.62, .78, .82), vec3(.24, .33, .37), vPart.y) * a, a); }`;

  // ---------- L'eau sur la vitre ----------
  // Un champ de hauteurs : la nappe qui se vide, plus les gouttes qui glissent en laissant un fil. Là où il est positif, il y a de l'eau.
  const COULE = 320, POSE = 900;
  function gouttes() {
    const a = [], b = [];
    for (let n = 0; n < COULE * 2 + POSE; n++) { const k = n < COULE * 2 ? n >> 1 : n, sort = n >= COULE * 2 ? 2 : n % 2; for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]) { a.push(x, y, sort); b.push(roll(k + 0.13), roll(k + 0.41), roll(k + 0.67), roll(k + 0.89)); } }
    return { aA: [3, new Float32Array(a)], aB: [4, new Float32Array(b)] };
  }
  const GOUTTE = /* glsl */ `${I42.gl.common}
in vec3 aA; in vec4 aB; uniform vec2 uCanvas; uniform float uLong; out vec3 vA;
void main() {
  float wide = uCanvas.x / uCanvas.y, size = mix(.0045, .017, aB.w * aB.w), top = aB.y * 1.12 - .04; vec2 at = vec2(aB.x * wide, top); float start = .60 + .17 * (1. - aB.y) + .10 * aB.z, age = max(0., uP - start) * uLong, on = smoothstep(start - .03, start, uP), dry = smoothstep(1., .93, uP); vec2 half_ = vec2(size);
  if (aA.z < 1.5) { // elle attend, lâche, freine, repart
    float v = (.10 + .75 * aB.w) * (1. + age * .8), beat = 3. + 4. * aB.z, d = v * (age + .8 * sin(age * beat + aB.x * 9.) / beat - .8 * sin(aB.x * 9.) / beat); at.y -= max(d, 0.); at.x += (noise(vec2(at.y * 7., aB.x * 40.)) - .5) * .035;
    if (aA.z > .5) { float long_ = min(max(d, 0.), .10 + .30 * aB.w); half_ = vec2(size * .34, long_ * .5 + .0001); at.y += long_ * .5; } else half_ = vec2(size * .92, size * (1.15 + .3 * aB.z));
  } else { size *= mix(.25, .62, aB.z); half_ = vec2(size, size * (1. + .25 * aB.w)); }
  vec2 p = at + aA.xy * half_ * vec2(1.7, abs(aA.z - 1.) < .5 ? 1. : 1.7); gl_Position = vec4(vec2(p.x / wide, p.y) * 2. - 1., 0., on * dry > .01 ? 1. : 0.); if (on * dry <= .01) gl_Position = vec4(2, 2, 2, 1); vA = vec3(aA.xy * 1.7, aA.z == 1. ? -on * dry : on * dry);
}`;
  const TACHE = /* glsl */ `in vec3 vA; out vec4 o; void main() { float h; if (vA.z < 0.) h = exp(-vA.x * vA.x * 2.4) * smoothstep(1.7, -.2, vA.y) * .62 * -vA.z; else { vec2 p = vA.xy; p.x *= 1. + .28 * smoothstep(-.4, 1.4, p.y); h = 1.35 * exp(-dot(p, p) * 1.25) * vA.z; } o = vec4(h, 0., 0., 0.); }`; // sans opacité : les gouttes s'ajoutent et se soudent
  const CHAMP = /* glsl */ `uniform sampler2D uMousse, uGouttes; out vec4 o;
void main() {
  vec2 u = gl_FragCoord.xy / uRes, q = vec2(u.x * uRes.x / uRes.y, u.y); float k = uRes.y / (2. * uSpot.z), t = clamp((uP - .49) / .40, 0., 1.), fall = uP * 1.0; vec2 p = (gl_FragCoord.xy * 2. - uSpot.xy) / uSpot.z; float r = length(p);
  float wide_ = texture(uMousse, vec2(q.x * .46, q.y * .10 + fall * .55)).b, mid = texture(uMousse, vec2(q.x * 1.45 + .3, q.y * .22 + fall * 1.2)).b, fine = texture(uMousse, vec2(q.x * .34 + .7, q.y * .06 + fall * .5)).a;
  float level = 1.55 - t * (2.35 + 1.5 * u.y), film = level + (wide_ - .5) * 2.7 + (mid - .5) * 1.7 + (fine - .5) * .55; film -= 4. * smoothstep(1.25, .85, r) * smoothstep(.57, .68, uP); film -= 3. * smoothstep(.86, .95, uP);
  // L'eau blanche : opaque au choc, puis une dentelle qui s'ouvre en coulant.
  float white = 1.22 - smoothstep(.50, .72, uP) * (1.72 + .55 * u.y) + (wide_ - .5) * 1.1 + (mid - .5) * .5; white -= 2. * smoothstep(1.3, .9, r) * smoothstep(.55, .66, uP);
  float drops = texture(uGouttes, u).r; film = clamp(film, -.6, 1.2); o = vec4(max(film, 0.) + drops - .42 * step(film, 0.) + min(film, 0.) * .3 + .42 * step(film, 0.), white, film, drops); o.x = film > 0. ? film + drops : film * .35 + drops - .30 * smoothstep(0., -.12, film);
}`;

  // ---------- L'image ----------
  const FIN = /* glsl */ `${CIELS}${D.POSER}
uniform sampler2D uMer, uCrin, uChamp; uniform vec4 uVue; uniform vec3 uRowA, uRowB, uRowC; uniform float uRing, uSea;
vec4 dehors(vec2 u) {
  vec2 e = (u * 2. - 1.) * vec2(uRes.x / uRes.y, 1.) / uVue.w; vec3 d = normalize(e.x * uRowA + e.y * uRowB - uRowC); vec4 m = texture(uMer, u), b = texture(uCrin, u);
  vec3 c = nuit(d, 0.) * (1. - m.a) + m.rgb; c = c * (1. - b.a) + b.rgb; return vec4(c * (1. - .7 * dot(u - .5, u - .5)), 1.);
}
vec4 over(vec4 a, vec4 b) { return a + b * (1. - a.a); }
// L'eau blanche contre l'objectif : trois tailles d'écume qui filent vers le bas, de l'eau verte dans les trous.
vec4 blanc(vec2 q, float d) {
  float run = uP * 5.2, hurry = smoothstep(.60, .47, uP); vec2 w = vec2(texture(uMousse, q * .23 + vec2(0, run * .12)).b - .5, texture(uMousse, q.yx * .27 + vec2(run * .10, .4)).b - .5) * vec2(.42, .34), a = q * vec2(.95, .70 - .34 * hurry) + w + vec2(0, run * .40);
  vec4 roll_ = texture(uMousse, q * vec2(.42, .24) + w * .5 + vec2(.2, run * .26)), deep_ = texture(uMousse, q * vec2(.80, .34) + w + vec2(.6, run * .15)); float cloud = roll_.b * .65 + deep_.b * .35, puff = smoothstep(.36, .62, cloud);
  float here = d * mix(.52, 1., puff); vec2 big = dentelle(a, clamp(here * .86, 0., .93)), small = dentelle(a * 2.7 + .3, clamp(here * 1.05 - .05, 0., 1.)), under = dentelle(a * .55 + .5, clamp(here * .8, 0., 1.)); vec4 m = texture(uMousse, a * 6.);
  float relief = clamp((texture(uMousse, a + vec2(.003, .006)).r - texture(uMousse, a).r) * 7., -1., 1.), k = max(big.x, small.x * .9), lit = max(big.y, small.y) * (.6 + .9 * m.a * (.5 + m.g)) * mix(.60 + .4 * puff, .20 + .9 * puff * puff, smoothstep(.45, .9, d)) * (1. + .7 * relief * smoothstep(1., .5, d));
  vec3 deep = absorbe(mix(1.15, .45, puff)) * vec3(.42, .56, .50) * (.25 + .95 * puff) + vec3(.35, .48, .50) * under.y * .45, c = mix(deep, vec3(.72, .88, .90) * lit * 1.15, k); float bubbles = smoothstep(.80, .97, texture(uMousse, a * 3.7 + .1).g) * (1. - k); c += vec3(.35, .48, .48) * bubbles * .5;
  // Au plus fort : des panaches d'air qui se tordent dans l'eau verte, filés par la vitesse, et des nuées de bulles.
  float full = smoothstep(.62, .98, d); if (full > 0.) {
    vec2 z = q * vec2(1.05, .46) + w * 1.5 + vec2(.1, run * .46); float air = 0., thread = 0.; for (int i = 0; i < 3; i++) { float n = float(i) / 2.; vec2 slip = vec2(0, n * .055); air += texture(uMousse, z + slip).b * .42 + texture(uMousse, z * 2.3 + w + slip * 2.).b * .34 + texture(uMousse, z * 5.1 + slip * 4.).b * .24; thread += texture(uMousse, vec2(z.x * 1.1, z.y * .30) + slip).a; } air /= 3.; thread /= 3.;
    float body = smoothstep(.36, .64, air + (thread - .5) * .22 + (d - 1.) * .25), core = smoothstep(.50, .78, air + (thread - .5) * .15), fizz = smoothstep(.72, .95, texture(uMousse, z * 6. + .3).g) * (1. - body * .7) + smoothstep(.78, .97, texture(uMousse, z * 2.9 + .6).g) * .5 * (1. - body);
    vec3 sea = absorbe(mix(1.5, .55, air)) * vec3(.40, .58, .50) * (.25 + 1.3 * air * air); c = mix(c, mix(sea + vec3(.30, .46, .46) * fizz * .7, mix(vec3(.17, .33, .35), vec3(.86, .97, .98), core), body) * (.80 + .45 * m.a) + vec3(.55, .66, .68) * smoothstep(.25, 0., texture(uMousse, z * vec2(1.6, 1.3) + w).r) * body * .30, full);
    // Par-dessus, l'écume déchirée : sans elle, l'eau filée ressemble à de la soie.
    vec2 y = q * vec2(.95, .62) + w * .9 + vec2(.4, run * .52); float dense = .20 + .66 * smoothstep(.36, .74, air + (cloud - .5) * 1.1); vec2 l1 = dentelle(y, dense), l2 = dentelle(y * 2.6 + .2, dense * .95); float lace = max(l1.x, l2.x * .9); c = mix(c * mix(1., .62, full), vec3(.80, .93, .95) * max(l1.y, l2.y) * (.45 + .85 * m.a) * (.26 + 1.05 * smoothstep(.34, .70, cloud * .6 + air * .4)) * (1. + .6 * relief), lace * full * .92);
  }
  float a_ = max(k, smoothstep(.15, .85, d)); return vec4(c * a_, a_);
}
vec4 render(vec2 p) {
  vec2 u = gl_FragCoord.xy / uRes, q = vec2(u.x * uRes.x / uRes.y, u.y), e = 2. / uRes; vec4 c = vec4(0);
  if (uSea > 0.) c = dehors(u);
  if (uRing > 0.) c = poser(c);
  if (uP < .44) return c;
  // La lèvre s'abat : un rideau blanc descend sur l'objectif.
  float edge = texture(uMousse, vec2(q.x * .38, .3)).b * .75 + texture(uMousse, vec2(q.x * 1.5, uP * 2.)).b * .30 + texture(uMousse, vec2(q.x * .9, q.y * .12 + uP * 6.)).a * .30, front = u.y - 1.75 + (uP - .450) / .040 * 1.55 - edge * .85 + .55, curtain = clamp(front * 2.4, 0., 1.22);
  if (uSea > 0.) c.rgb = mix(c.rgb, vec3(.08, .14, .155), smoothstep(-.6, .3, front) * .55);
  vec4 f = texture(uChamp, u); vec2 g = vec2(texture(uChamp, u + vec2(e.x, 0)).r - texture(uChamp, u - vec2(e.x, 0)).r, texture(uChamp, u + vec2(0, e.y)).r - texture(uChamp, u - vec2(0, e.y)).r);
  if (uSea <= 0.) {
    float h = f.r, thick = smoothstep(0., .55, h), slim = 1. - smoothstep(.0, .75, h), wet = smoothstep(0., max(length(g), .004), h); vec2 flow = texture(uRides, vec2(q.x * 1.3, q.y * .30 + uP * 2.2)).rg * vec2(1., .35) + texture(uRides, vec2(q.x * 3.1, q.y * .8 + uP * 3.4)).rg * vec2(.6, .25);
    vec2 slope = g * uRes.y * .0125 * slim * (.4 + .6 * slim) + flow * .32 * thick; vec3 n = normalize(vec3(-slope, 1.)); float lens = dot(n.xy, normalize(vec2(-.30, .95))), steep = 1. - n.z;
    // L'ombre de l'eau sur la page, puis la goutte : sombre en haut, claire en bas, un éclat net.
    float shadow_ = smoothstep(.02, .35, texture(uChamp, u + vec2(-.0035, .0075) * vec2(uRes.y / uRes.x, 1.)).r); vec4 water = vec4(0., 0., 0., shadow_ * .34 * (1. - wet));
    vec3 r = reflect(vec3(0, 0, -1), n), lamp = normalize(vec3(-.42, .78, .48)); float F = .03 + .97 * pow(steep, 2.2); vec3 light = studio(r, .12) * vec3(.75, .93, 1.) * F * 1.1 + absorbe(.30) * vec3(.55, .70, .72) * pow(clamp(-lens, 0., 1.), 1.6) * 1.1 + vec3(1.) * (smoothstep(.90, .985, dot(n, normalize(lamp + vec3(0, 0, .55)))) * smoothstep(.12, .3, steep) * 1.6 + smoothstep(.72, 1.3, dot(slope, vec2(.45, -.9))) * .25);
    float sheet = smoothstep(.1, .9, f.b), dark = clamp(.06 + .75 * smoothstep(.05, .8, lens) + .30 * steep + sheet * .30, 0., .92); vec3 body = absorbe(.55) * (.030 + .075 * sheet) + absorbe(.35) * sheet * (texture(uRides, vec2(q.x * .9, q.y * .12 + uP * 1.9)).b * .5 + .5) * .07;
    water = mix(water, vec4(body * dark * 2. + light, clamp(dark + luma(light) * .5, 0., 1.)), wet); c = over(water, c);
    if (f.g > 0.) c = over(blanc(q, f.g), c);
  } else if (curtain > 0.) c = over(blanc(q, curtain), c);
  return c;
}`;

  D.arrive = (G) => {
    const wave = G.mesh(LAME, FACE, grille, { solid: true }), mane = G.mesh(CRIN, GRAIN, crin), last = G.shader(FIN), beads = G.mesh(GOUTTE, TACHE, gouttes), field = G.raw(CHAMP); let sea = null, dust = null, bead = null, film = null, key = "";
    return (s, tex, ringed) => {
      const now = `${s.w} ${s.h}`, { p } = s;
      if (now !== key) { key = now; for (const one of [sea, dust, bead, film]) G.free(one); bead = G.target(s.w >> 1, s.h >> 1); film = G.target(s.w >> 1, s.h >> 1); sea = G.target(Math.round(s.w * 0.8), Math.round(s.h * 0.8)); dust = G.target(s.w >> 1, s.h >> 1); }
      // La caméra flotte au ras du creux : elle lève les yeux à mesure que la vague monte, puis la vague lui passe dessus.
      const rise = ease.both(seg(p, 0, 0.42)), rush = seg(p, 0.05, 0.50), hit = seg(p, 0.36, 0.50);
      const moment = mix(0.12, 0.46, ease.out(seg(p, 0, 0.34))) + 0.36 * ease.in(seg(p, 0.27, 0.49)), tall = mix(1.25, 3.1, rise), place = mix(-7.4, -3.1, ease.both(rush)) + 0.5 * hit ** 2, bob = Math.sin(s.t * 2.1) * 0.02;
      const yaw = mix(-0.34, -0.16, ease.both(seg(p, 0.1, 0.5))), pitch = mix(0.10, 0.34, ease.both(seg(p, 0.05, 0.40))) + 0.22 * ease.both(hit), tilt = mix(-0.05, 0.03, rise) + bob;
      const eye = [0.5, 0.30 + bob + 0.05 * rise, 0.55], view = [-yaw, -pitch, tilt, 1.28];
      const base = s.base({ ...tex, uOnde: [place, tall, moment, -0.55], uVue: view, uOeil: eye, uCanvas: [s.w, s.h], uLampe: D.LUNE, uOmbre: 1, uSouffle: 1 });
      const outside = p < 0.505;
      if (outside) { wave(base, sea); mane(base, dust); } else { beads({ ...base, uLong: s.length }, bead); field({ ...base, uGouttes: bead }, film); }
      // Le regard, à l'envers : de l'écran vers le monde.
      const [a, b, c] = view, [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
      const mul = (m, n) => m.map((_, i) => [0, 1, 2].map((j) => m[i][0] * n[0][j] + m[i][1] * n[1][j] + m[i][2] * n[2][j]));
      const R = mul([[cc, -sc, 0], [sc, cc, 0], [0, 0, 1]], mul([[1, 0, 0], [0, cb, -sb], [0, sb, cb]], [[ca, 0, sa], [0, 1, 0], [-sa, 0, ca]]));
      last({ ...base, uMer: sea, uCrin: dust, uAnneau: ringed?.near ?? sea, uBrume: ringed?.mist ?? dust, uChamp: film, uRing: ringed ? 1 : 0, uSea: outside ? 1 : 0, uLook: [0, 0], uRowA: R[0], uRowB: R[1], uRowC: R[2] });
    };
  };
})();
