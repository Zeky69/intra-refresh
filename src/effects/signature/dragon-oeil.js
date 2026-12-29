// Dragon : l'œil géant dans ses écailles, et le flanc qui le prolonge. I42.signature.dragon.gaze(G, stage) rend (s, réglages, cible) => dessiner.
// Unité : le rayon de l'iris ; l'œil est à l'origine, le museau à droite, le flanc à gauche. Les places viennent de dragon-points.js.
(() => {
  const I42 = globalThis.I42;
  const { plate, PLATE, LIGHT, IRIS } = I42.signature.dragon;
  const BOX = [-17, -4, 23.5, 8], WIDE = 1.62, EDGE = 58;
  const roll = (n) => { const x = Math.sin(n * 63.1 + 1.9) * 43758.5453; return x - Math.floor(x); };
  const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n)), smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

  // La peau : où va chaque point au repos (x, y) quand les paupières bougent, et sa hauteur. Calculée une fois par image dans une petite table.
  const LIDS = /* glsl */ `
float upper(float x) { float k = clamp(1. - x * x / ${(WIDE * WIDE).toFixed(4)}, 0., 1.); return .98 * pow(k, .75) * (1. + .12 * x / ${WIDE}); }
float lower(float x) { float k = clamp(1. - x * x / ${(WIDE * WIDE).toFixed(4)}, 0., 1.); return -.74 * pow(k, .85); }
float away(vec2 p) { return length(p / vec2(1.62, p.y > 0. ? 1. : .76)) - 1.; }
float ball(vec2 p) { return sqrt(max(3.61 - dot(p, p), .0)) - 1.9; }`;
  const FORM = /* glsl */ `${LIDS} uniform vec4 uBox, uWave; uniform vec2 uOpen; out vec4 o;
void main() {
  vec2 p = uBox.xy + gl_FragCoord.xy / uRes * uBox.zw, q = p; float d = away(p), up = upper(p.x), low = lower(p.x), shut = -.34 * clamp(1. - p.x * p.x / 2.62, 0., 1.);
  if (p.y > 0.) q.y -= (1. - uOpen.x) * (up - shut) * pow(1. - clamp((p.y - up) / 1.35, 0., 1.), 1.7); else q.y += (1. - uOpen.y) * (shut - low) * pow(1. - clamp((low - p.y) / 1.0, 0., 1.), 1.7);
  float b0 = ball(q) + .10, floor_ = -.66, k0 = max(.22 - abs(b0 - floor_), 0.) / .22; float lid = max(b0, floor_) + k0 * k0 * .055 + .025 * sin(d * 24.) * smoothstep(.03, .2, d) * exp(-d * 1.6), open_ = p.y > 0. ? uOpen.x : uOpen.y;
  // L'arcade surplombe, la joue remonte, le flanc ondule sur ses muscles.
  float brow = 1.05 * exp(-pow((p.y - 1.95 + .16 * p.x + .05 * p.x * p.x) / .62, 2.)) * exp(-pow((p.x - .3) / 2.7, 2.)), cheek = .55 * exp(-pow((p.y + 2.0) / .9, 2.)) * exp(-pow(p.x / 3., 2.));
  float side = -.52 + brow + cheek + (noise(p * .55 + 3.) - .5) * .40 + .16 * smoothstep(2., 5., p.x) + smoothstep(-2.5, -6., p.x) * (.13 * sin(p.x * .95 + p.y * .30) + .26);
  float z = mix(lid, side, smoothstep(.30, 1.05, d)); z -= (.10 + .16 * open_) * exp(-pow((d - .46) / .12, 2.)) * exp(-p.x * p.x * .85); // le pli de la paupière
  float lift = uWave.x * exp(-pow((d - uWave.y) / .55, 2.)) + uWave.z * exp(-pow((p.x + p.y * .35 + (noise(p * .7) - .5) * .9 - uWave.w) / .80, 2.));
  o = vec4(q, z, lift); }`;
  const SKIN = /* glsl */ `
uniform vec2 uTurn; uniform float uFlip; uniform vec3 uEye, uKey, uSunBox; uniform vec4 uBox; uniform mat3 uSun; uniform sampler2D uForm;
vec4 form_(vec2 p) { return textureLod(uForm, (p - uBox.xy) / uBox.zw, 0.); }
void base_(vec2 p, out vec3 at, out vec3 x, out vec3 y, out vec3 n) { const float e = .035; at = form_(p).xyz; x = form_(p + vec2(e, 0)).xyz - form_(p - vec2(e, 0)).xyz; y = form_(p + vec2(0, e)).xyz - form_(p - vec2(0, e)).xyz; n = normalize(cross(x, y)); }
vec4 place(vec3 p) {
#ifdef DARK
  vec3 q = uSun * p; return vec4((q.xy - uSunBox.xy) / uSunBox.z, q.z / -9., 1.);
#else
  vec2 a = mat2(uTurn.x, uTurn.y, -uTurn.y, uTurn.x) * p.xy / (1. - p.z * .15); a.x *= uFlip; return vec4((uEye.xy + a * uEye.z) / uRes * 2. - 1., -p.z / 4., 1.);
#endif
}
vec3 inShade(vec3 p) { vec3 q = uSun * p; return vec3((q.xy - uSunBox.xy) / uSunBox.z, q.z / -9.) * .5 + .5; }`;
  const SCALES = /* glsl */ `uniform vec2 uRes; in vec3 aA; in vec4 aB, aC; out vec3 vAt, vNormal, vTip, vShade; out vec4 vForm; out vec3 vMore; ${LIDS}${PLATE}${SKIN}
void main() {
  float s = aB.z, big = smoothstep(.10, .34, s), lift = form_(aB.xy).w; vec2 way = aC.xy, side = vec2(way.y, -way.x); vec3 q, n, at, x, y, up; // side × way = vers nous
  scale(aA, vec4(s * .60, s * 1.52, mix(.10, .115, big) + .06 * aB.w + lift, mix(.35, .72, big) + .2 * aC.w), mix(.25, .95, big), q, n);
  vec2 p = aB.xy + side * q.x + way * (q.y - s * .55); base_(p, at, x, y, up);
  vec3 t = normalize(x * way.x + y * way.y), b = normalize(cross(t, up)); p = aB.xy; vAt = at + up * q.z; vNormal = normalize(b * n.x + t * n.y + up * n.z); vTip = t; vForm = vec4(aA.xy, aB.w, 0.); vMore = vec3(away(p), lift, big); vShade = inShade(vAt + vNormal * .012); gl_Position = place(vAt);
}`;
  const HIDE = /* glsl */ `uniform vec2 uRes; in vec3 aA; out vec3 vAt, vNormal, vTip, vShade; out vec4 vForm; out vec3 vMore; ${LIDS}${SKIN}
void main() { vec2 p = uBox.xy + aA.xy * uBox.zw; vec3 at, x, y, up; base_(p, at, x, y, up); vAt = at - up * .012; vNormal = up; vTip = vec3(-1, 0, 0); vForm = vec4(p, 0., 1.); vMore = vec3(away(p), form_(p).w, 0.); vShade = inShade(vAt + up * .02); gl_Position = place(vAt); }`;
  const LIT = /* glsl */ `in vec3 vAt, vNormal, vTip, vShade; in vec4 vForm; in vec3 vMore; out vec4 o; uniform float uPower, uGlow; ${LIDS}${LIGHT}
void main() {
  vec3 v = normalize(vec3(-vAt.xy * .10, 1.)), n = normalize(vNormal), c; float lit = shaded(vShade, .0022), d = vMore.x;
  if (vForm.w > .5) { vec2 p = vForm.xy; if (abs(p.x) < ${WIDE} && p.y < upper(p.x) && p.y > lower(p.x)) discard; vec4 g = texture(uGrain, p * .55); n = normalize(n + vec3(g.xy * .16, 0.)); c = shine(n, v, 0., .36, .22, lit * .5, 0.) + ember() * vec3(1., .72, .5) * smoothstep(.02, .6, vMore.y) * (.25 + 1.1 * texture(uGrain, p * .31 + .4).z) * .75 * uEmber; }
  else { c = scaly(vForm.xy, vForm.z, n, normalize(vTip), v, lit, min(vMore.y * 2., 1.), uEmber * smoothstep(.10, .6, vMore.y) * .45);
    vec4 fine_ = texture(uGrain, vForm.xy * vec2(.5, .8) * 1.7 + vForm.z * 5.); c *= .78 + .40 * fine_.z; }
  c *= mix(.45, 1., smoothstep(.0, .30, d)) * uPower;
  // L'œil éclaire ses paupières : une braise qui rase les écailles les plus proches.
  vec3 to = vec3(vAt.xy * -.55, .25 - vAt.z) + vec3(0, 0, .35), l = normalize(to); float far = length(vAt.xy) - .9; c += ember() * uGlow * (max(dot(n, l), 0.) * .05 + ggx(n, v, l, .34) * .30) * exp(-max(far, 0.) * 2.1) * (.4 + .6 * smoothstep(0., .5, vForm.w > .5 ? .2 : vForm.y));
  o = pack_(c, 1.); }`;
  const BALL = /* glsl */ `uniform vec2 uRes; in vec3 aA; out vec3 vAt, vShade; ${LIDS}${SKIN}
void main() { vec2 p = (aA.xy - .5) * vec2(3.7, 2.6); vAt = vec3(p, ball(p)); vShade = inShade(vAt + vec3(0, 0, .02)); gl_Position = place(vAt); }`;
  const WET = /* glsl */ `in vec3 vAt, vShade; out vec4 o; uniform float uPower, uGlow, uSlit, uPix, uThrough, uVeil; uniform vec2 uGaze, uOpen; uniform vec3 uKey2; ${LIDS}${LIGHT}${IRIS}
void main() {
  vec2 p = vAt.xy; float up = upper(p.x), low = lower(p.x), shut = -.34 * clamp(1. - p.x * p.x / 2.62, 0., 1.); up = mix(shut, up, uOpen.x); low = mix(shut, low, uOpen.y);
  float edge = min(up - p.y, p.y - low); if (edge < -.07) discard; float lit = shaded(vShade, .010), hole; vec2 q = p - uGaze * .42; float r = length(q);
  vec3 v = normalize(vec3(-p * .10, 1.)), n = normalize(vec3(p / 1.9, 1.));
  // Le blanc de l'œil est sombre, veiné ; l'iris, dessous, brûle.
  vec3 c = iris(q / 1.04, uGaze, uSlit, uGlow * .8, uPix, hole) * (.30 + .55 * lit * uPower + .32 * uGlow); float white = smoothstep(1.00, 1.07, r); c *= mix(1., .38, smoothstep(.74, 1.03, r));
  c = mix(c, (vec3(.016, .009, .006) * (.6 + .8 * texture(uGrain, q * .4).z)) * (.4 + .6 * lit) * (uPower + .25), white); hole *= 1. - white;
  // Une ombre de paupière, et l'humidité qui s'y amasse.
  float wet = smoothstep(.0, .30, edge); c *= mix(.06, 1., wet);
  // La membrane : un voile laiteux qui balaie l'œil depuis le coin, juste après l'ouverture.
  float line_ = p.x + .30 * p.y * p.y - mix(-2.6, 2.1, uVeil), veil = smoothstep(-.02, .05, line_); vec3 film_ = vec3(.075, .055, .040) * (.30 + .7 * lit) * (.5 + texture(uGrain, vec2(p.x * .5, p.y * .12)).z) * max(uPower, .2) + c * .22; film_ += vec3(.5, .42, .32) * exp(-pow((line_ - .03) / .018, 2.)) * .35 * uPower;
  c = mix(c, film_, veil * .82); hole *= 1. - veil;
  // La cornée, bombée et mouillée : un reflet net de fenêtre, et un liseré de larme.
  float dome = smoothstep(1.12, .2, r); vec3 m = normalize(vec3(p / 1.9 + q * .55 * dome * (1. - .3 * r), 1.)); vec3 ref = reflect(-v, m); float fres = .035 + .22 * pow(1. - max(dot(m, v), 0.), 4.);
  vec2 w = (m.xy - vec2(-.34, .36)) * mat2(.96, .28, -.28, .96); float pane = smoothstep(.085, .072, abs(w.x)) * smoothstep(.125, .110, abs(w.y)) * smoothstep(.006, .012, abs(w.x + .01)) * smoothstep(.006, .012, abs(w.y - .01)); // une verrière, quelque part
  vec3 gloss = studio(ref, .20) * fres * mix(.9, .16, white) + vec3(.72, .86, 1.) * pane * (.16 + .55 * smoothstep(.10, .24, w.y + .15) * (.7 + .5 * noise(p * 5.))); gloss += vec3(1., .85, .65) * exp(-pow((p.y - low - .055) / .016, 2.)) * smoothstep(1.4, .2, abs(p.x + .3)) * .55 * (.4 + noise(p * 14.));
  gloss *= uPower * smoothstep(.03, .10, edge) * (1. - .7 * veil); c += gloss;
  // Quand on plonge, la pupille n'est plus une tache noire : c'est un passage.
  float gone = hole * uThrough; o = pack_(c, 1. - gone); }`;

  // Seules les écailles que l'on peut voir : from est le bord gauche utile (loin pour la bannière, près pour l'arrivée).
  function scales(from) {
    const raw = atob(I42.signature.dragon.points), bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0)), all = new Uint16Array(bytes.buffer), at = all.filter((_, i) => { const x = BOX[0] + (all[i & ~1] / 65535) * BOX[2]; return x > from && x < 5.2; }), n = at.length / 2, B = new Float32Array((n + EDGE * 2) * 4), C = new Float32Array((n + EDGE * 2) * 4);
    const away = (x, y) => Math.hypot(x / 1.62, y / (y > 0 ? 1.0 : 0.76)) - 1;
    for (let i = 0; i < n; i++) {
      const x = BOX[0] + (at[i * 2] / 65535) * BOX[2], y = BOX[1] + (at[i * 2 + 1] / 65535) * BOX[3], py = y * 1.5, r2 = Math.max(1.2, x * x + py * py), k = 2.1 / r2, vx = -1 - k * (1 - 2 * x * x / r2), vy = k * 2 * x * py / r2 - 0.06, l = Math.hypot(vx, vy) || 1; // le même calcul que sources/ecailles.mjs
      B.set([x, y, 0.088 + 0.30 * smooth(0.05, 2.3, away(x, y)) + 0.20 * smooth(3, 8.5, -x) + 0.10 * Math.exp(-(((y - 1.75) / 0.45) ** 2)) * Math.exp(-((x / 2.2) ** 2)), roll(i)], i * 4); C.set([vx / l, vy / l, 0, roll(i + 0.5)], i * 4);
    }
    // Le bord des paupières : deux rangs serrés de petites perles, couchées le long du bord.
    const lid = (x, side) => { const k = clamp(1 - (x / WIDE) ** 2); return side > 0 ? 0.98 * k ** 0.75 * (1 + 0.12 * x / WIDE) : -0.74 * k ** 0.85; };
    for (let i = 0; i < EDGE; i++) for (const side of [1, -1]) {
      const a = ((i + 0.5) / EDGE) * Math.PI, x = -Math.cos(a) * WIDE * 0.985, y = lid(x, side), e = 0.02, tx = -2 * e, ty = lid(x - e, side) - lid(x + e, side), l = Math.hypot(tx, ty), j = n + i * 2 + (side > 0 ? 0 : 1), out = 0.035;
      B.set([x + (side > 0 ? 1 : -1) * (ty / l) * out * (side > 0 ? 1 : 1), y + side * out * Math.abs(tx / l), 0.078, roll(j)], j * 4); C.set([tx / l, ty / l, 1, roll(j + 0.5)], j * 4);
    }
    return { ...plate(6, 5), each: { aB: [4, B], aC: [4, C] } };
  }
  function sheet(nx, ny) {
    const at = [], index = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) at.push(i / nx, j / ny, 0);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; index.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); }
    return { aA: [3, new Float32Array(at)], index: new Uint32Array(index) };
  }

  I42.signature.dragon.gaze = (G, stage, { grain, fibres }, from = -5.2) => {
    const form = G.raw(FORM), table = G.target(940, 320), skin = stage.part(SCALES, LIT, () => scales(from)), hide = stage.part(HIDE, LIT, () => sheet(180, 64)), ball = stage.part(BALL, WET, () => sheet(40, 30));
    const norm = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    // eye : [x, y, taille de l'iris] en pixels, y vers le haut ; sun : [x, y, demi-largeur] de ce que l'ombre couvre.
    return (s, to, { eye, open = [1, 1], slit = 0.16, look = [0, 0], power = 1, glow = 1, veil = 1, through = 0, ring = [0, 0], wave = [0, 0], key = [-0.62, 0.62, 0.55], sun = [0, 0, 4.2], ember = 1, tilt = -0.10, flip = 1 }) => {
      grain.once(); fibres.once();
      form(s.base({ uBox: BOX, uOpen: open, uWave: [ring[0], ring[1], wave[0], wave[1]] }), table);
      const K = norm(key), x = norm(cr([0, 1, 0], K)), y = cr(K, x), mat = [x[0], y[0], K[0], x[1], y[1], K[1], x[2], y[2], K[2]], at = [sun[0], sun[1], 0], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const more = s.base({ uRes: [to.w, to.h], uGrain: grain, uFibres: fibres, uForm: table, uBox: BOX, uEye: eye, uFlip: flip, uTurn: [Math.cos(tilt), Math.sin(tilt)], uKey: K, uRim: norm([0.80, 0.10, -0.10]), uSun: mat, uSunBox: [dot(x, at), dot(y, at), sun[2]], uPower: power, uGlow: glow, uEmber: ember, uSlit: slit, uPix: 1 / eye[2], uThrough: through, uVeil: veil, uClose: 1, uGaze: look, uOpen: open });
      stage.draw(to, [[ball, more], [hide, more], [skin, more]], [[skin, more], [hide, more]]);
    };
  };
})();
