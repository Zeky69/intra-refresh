// Breaker : la bannière. Une mer en pleine tempête, un phare au loin à droite. Son faisceau balaie la pluie et allume les crêtes au passage.
//   I42.signature.deferlante.banner(G) => (s) => dessiner
(() => {
  const I42 = globalThis.I42, D = I42.signature.deferlante;
  const roll = (n) => { const x = Math.sin(n * 53.1 + 2.7) * 43758.5453; return x - Math.floor(x); };

  // ---------- La mer, le rocher et la tour : un seul maillage ----------
  const [LARGE, LOIN] = [380, 250], LAMPE = 7.35, RECUL = 30; // hauteur de la lampe, distance du phare
  // La tour, tournée comme sur un tour : [hauteur, rayon, matière] ; 1 pierre blanche, 2 bande, 3 métal, 4 verre.
  const TOUR = [[1.5, 0.86, 1], [1.7, 0.80, 1], [2.9, 0.70, 1], [2.9, 0.70, 2], [3.9, 0.625, 2], [3.9, 0.625, 1], [4.9, 0.555, 1], [4.9, 0.555, 2], [5.8, 0.50, 2], [5.8, 0.50, 1], [6.45, 0.47, 1], [6.55, 0.74, 3], [6.68, 0.76, 3], [6.68, 0.42, 3], [6.92, 0.42, 3], [6.92, 0.38, 4], [7.68, 0.38, 4], [7.68, 0.50, 3], [7.80, 0.47, 3], [8.10, 0.20, 3], [8.20, 0.06, 3], [8.62, 0.02, 3]];
  function decor() {
    const a = [], index = []; let base = 0;
    const grid = (w, h, put) => { for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { a.push(...put(i / w, j / h, i, j)); if (i < w && j < h) { const k = base + j * (w + 1) + i, l = k + w + 1; index.push(k, k + 1, l, k + 1, l + 1, l); } } base += (w + 1) * (h + 1); };
    grid(LARGE, LOIN, (x, y) => [x * 2 - 1, y, 0, 0]);
    grid(28, TOUR.length - 1, (x, _, __, j) => [x * Math.PI * 2, TOUR[j][0], TOUR[j][1], TOUR[j][2]]);
    grid(90, 40, (x, y) => [x * Math.PI * 2, y, 0, 5]);
    return { aA: [4, new Float32Array(a)], index: [1, new Uint32Array(index)] };
  }
  const MONDE = /* glsl */ `${I42.gl.common}
uniform sampler2D uRides, uMousse; uniform vec4 uCam; uniform vec2 uCanvas, uPhare; // uCam : focale, hauteur de l'horizon, hauteur de l'œil, lacet ; uPhare : place au sol
vec4 vue(vec3 p) { return vec4(p.x * uCam.x * uCanvas.y / uCanvas.x, (p.y - uCam.z) * uCam.x - uCam.y * p.z, -p.z * 1.001 - .4, -p.z); }
// Sept houles croisées, à crêtes pincées (Gerstner). q : ce qui se pince, là où l'écume naît.
vec3 houle(vec2 g, out float q) {
  vec3 p = vec3(g.x, 0., g.y); q = 0.; float far = length(g), calm = mix(.75, 1., smoothstep(8., 26., far)); float set = .72 + .56 * noise(g * .055 + vec2(uT * .05, 3.)); float L[7] = float[7](19., 12.5, 8.1, 5.3, 3.4, 2.2, 1.45), W[7] = float[7](1.02, .62, 1.38, .88, .35, 1.55, 1.12);
  for (int i = 0; i < 7; i++) { float k = TAU / L[i], a = L[i] * (i < 3 ? .043 : .032) * (i < 3 ? set * calm : calm), w = W[i]; vec2 d = vec2(cos(w), sin(w)); float f = k * dot(d, g) - sqrt(9.8 * k) * uT * .62 + float(i) * 1.9, s = sin(f), c = cos(f); p.xz += d * a * .92 * c; p.y += a * s + a * a * k * .5 * (s * s * 2. - 1.); q += a * k * .92 * s; }
  return p;
}`;
  const POSE = `${MONDE}
in vec4 aA; out vec3 vPos, vN; out vec4 vQuoi; // matière, pincement, tour, hauteur
void main() {
  if (aA.w < .5) {
    float z = 1.6 * pow(95., aA.y * (.86 + .14 * aA.y)), wide = z * uCanvas.x / uCanvas.y / uCam.x * 1.12 + 1.5; vec2 g = vec2(aA.x * wide, -z); float q, r, e = .03 + z * .004; vec3 p = houle(g, q), u = houle(g + vec2(e, 0), r) - houle(g - vec2(e, 0), r), v = houle(g - vec2(0, e), r) - houle(g + vec2(0, e), r);
    vN = normalize(cross(u, v)); vPos = p; vQuoi = vec4(0., q, 0., p.y);
  } else if (aA.w < 4.5) {
    float c = cos(aA.x), s = sin(aA.x); vPos = vec3(uPhare.x + c * aA.z, aA.y, uPhare.y + s * aA.z); vN = normalize(vec3(c, aA.w > 2.5 ? .35 : .08, s)); vQuoi = vec4(aA.w, 0., aA.x, aA.y);
  } else { // le rocher : un dôme cassé
    float e = .035; vec3 q[3]; for (int i = 0; i < 3; i++) { float a = aA.x + (i == 1 ? e : 0.), t = aA.y + (i == 2 ? e : 0.), r = t * 4.6; vec2 d = vec2(cos(a), sin(a)); float n = noise(vec3(d * r * .9, 3.)), m = noise(vec3(d * r * 2.4, 9.)), h = 1.75 * pow(max(0., 1. - t * t), .8) * (.75 + .5 * n) + (abs(m - .5) * 1.1 - .2) * smoothstep(.10, .35, t) - t * t * 1.1; h = floor(h * 5. + m * .8) / 5. * .55 + h * .45; q[i] = vec3(uPhare.x + d.x * r * 1.55 * (.8 + .4 * n), h, uPhare.y + d.y * r); }
    vPos = q[0]; vN = normalize(cross(q[2] - q[0], q[1] - q[0])); if (vN.y < 0.) vN = -vN; vQuoi = vec4(5., 0., aA.x, q[0].y);
  }
  gl_Position = vue(vPos);
}`;
  // Le faisceau : deux cônes opposés qui tournent autour de la lampe.
  const FAISCEAU = /* glsl */ `
uniform vec2 uTour; uniform vec3 uFeu; uniform float uEclair;
const float LAMPE = ${LAMPE};
float pinceau(vec3 p) { vec2 g = p.xz - uPhare; float l = length(g); vec2 d = g / max(l, .001); float a = max(dot(d, uTour), dot(d, -uTour) * .999); return smoothstep(.978, .9985, a) / (1. + l * .045) * smoothstep(1., 4., l); }`;
  const PEAU = /* glsl */ `${D.EAU}
uniform sampler2D uCiel; uniform vec4 uCam; uniform vec2 uPhare, uLook; ${FAISCEAU}
in vec3 vPos, vN; in vec4 vQuoi; out vec4 o;
vec3 nuit(vec3 d, float rough) { vec2 u = vec2(atan(d.x, -d.z) / TAU + .5, asin(clamp(d.y, -1., 1.)) / 3.14159 + .5); return textureLod(uCiel, u, rough * 7.).rgb; }
// Une couleur choisie teinte la mer sans la remplacer : elle est surtout dans le faisceau et les bandes de la tour.
vec3 mer(float d) { return mix(exp(-vec3(2.9, .98, .76) * d), absorbe(d), .32); }
void main() {
  vec3 to = vec3(0, uCam.z, 0) - vPos, eye = normalize(to), n = normalize(vN), c; float far = length(to), ray = pinceau(vPos) * mix(.35, 1., smoothstep(3., 14., length(vPos))); vec3 lamp = normalize(vec3(uPhare.x, LAMPE, uPhare.y) - vPos), fire = uFeu * ray;
  if (vQuoi.x < .5) {
    float d = smoothstep(40., 4., far); vec2 g = vPos.xz; vec4 a = texture(uRides, g * .062 + uT * vec2(.008, .014)), b = texture(uRides, g * .19 - uT * vec2(.021, -.03)), e = texture(uRides, g * .55 + uT * vec2(.05, .06)); vec2 s = a.rg * 1.3 + b.rg * 1.1 + e.rg * .7 * d; n = normalize(n + vec3(-s.x, 0, -s.y) * .34 * mix(.35, 1., d)); if (dot(n, eye) < .03) n = normalize(n + eye * (.05 - dot(n, eye)));
    float nv = clamp(dot(n, eye), 0., 1.), F = .02 + .98 * pow(1. - nv, 5.) * .75; vec3 r = reflect(-eye, n); r.y = abs(r.y) + .02; float up = smoothstep(-.6, 1.7, vPos.y), pinch = vQuoi.y;
    c = mer(1.35) * vec3(.075, .11, .12) * (.25 + 1.2 * up) + mer(.55) * vec3(.10, .15, .13) * smoothstep(.5, 1.9, vPos.y) * smoothstep(.1, .7, pinch) * 1.2 + nuit(r, .16 + .22 * (1. - d)) * F * 1.15;
    c += fire * mer(.45) * (.05 + .30 * smoothstep(.2, 1.7, vPos.y)) + fire * pow(max(dot(r, lamp), 0.), 22.) * F * 3.6;
    // Les moutons : l'écume naît où la houle se pince, puis traîne en dentelle sur le dos de la vague.
    float patch_ = texture(uMousse, g * .021 + uT * .003).b, shore = length((g - uPhare) * vec2(.72, 1.)), foam = smoothstep(.40, .86, pinch + (patch_ - .5) * .9) * .95 + smoothstep(.15, .6, pinch) * .30 * patch_ + .22 * smoothstep(.45, .7, patch_) + .75 * smoothstep(7.5, 3.8, shore) * (.45 + patch_); foam *= mix(.42, 1., smoothstep(4., 15., far)); vec2 k2 = g - vec2(n.x, 1.) * vPos.y * 1.5, wind = vec2(dot(k2, vec2(.52, .85)), dot(k2, vec2(-.85, .52)));
    vec2 l1 = dentelle(vec2(wind.x * .085, wind.y * .17) + s * .02, clamp(foam, 0., 1.)), l2 = dentelle(vec2(wind.x * .24, wind.y * .43) + s * .03, clamp(foam * 1.2 - .06, 0., 1.)); float k = mix(max(l1.x, l2.x * .9), foam * .75, smoothstep(16., 40., far)), lit = mix(max(l1.y, l2.y), .8, smoothstep(16., 40., far));
    vec3 white = (vec3(.060, .090, .105) * (.4 + .8 * n.y) + vec3(.10, .15, .17) * up + fire * (.30 + .5 * max(dot(n, lamp), 0.))) * lit; white *= mix(.60, 1., smoothstep(.40, .66, gl_FragCoord.x / uRes.x)); c = mix(c, white, clamp(k, 0., 1.));
  } else if (vQuoi.x < 4.5) {
    float side = dot(n, normalize(vec3(-.75, .25, -.35))) * .5 + .5, rim = pow(1. - max(dot(n, eye), 0.), 3.); vec3 base = vQuoi.x < 1.5 ? vec3(.62, .66, .66) : vQuoi.x < 2.5 ? mix(vec3(.30, .035, .025), uTint.rgb * .35, uTint.a) : vec3(.05, .06, .07);
    float rust = noise(vec2(vQuoi.z * 6., vQuoi.w * 1.2)) * .5 + noise(vec2(vQuoi.z * 19., vQuoi.w * .9)) * .5; base *= .55 + .7 * rust; c = base * (vec3(.030, .050, .060) + vec3(.09, .13, .15) * side * side) + vec3(.07, .11, .12) * rim * (.3 + side);
    float w = vQuoi.z - 1.75; if (vQuoi.x < 2.5) for (int i = 0; i < 3; i++) { vec2 q = vec2(w * .6 + float(i) * .16 - .16, vQuoi.w - 2.35 - float(i) * 1.45); float m = smoothstep(.02, .0, max(abs(q.x) - .055, abs(q.y) - .13)); c = mix(c, uFeu * .55, m); }
    if (vQuoi.x > 3.5) { float bars = smoothstep(.10, .16, abs(fract(vQuoi.z / TAU * 10.) - .5)); c = uFeu * (1.2 + 1.5 * bars * max(dot(n, eye), 0.)); }
    else if (vQuoi.w > 6.4) c += uFeu * base * 2.2 * smoothstep(1.2, .1, abs(vQuoi.w - LAMPE));
  } else {
    float wet = smoothstep(1.3, .0, vPos.y), m = fbm(vPos * 2.2); vec3 r = reflect(-eye, n); float s = clamp(dot(n, normalize(vec3(-.6, .7, .1))) * .5 + .5, 0., 1.); c = mix(vec3(.030, .032, .034), vec3(.012, .014, .015), wet) * (.4 + m) * (.25 + 1.3 * s * s) + nuit(vec3(r.x, abs(r.y), r.z), .35) * wet * .22 * (.3 + s); c += uFeu * .010 * smoothstep(.2, 1., n.y) * smoothstep(5., 1., length(vPos.xz - uPhare));
    float surf = smoothstep(.55, -.35, vPos.y - .25 * sin(uT * 1.3 + vPos.x * .8) - .75 * noise(vPos.xz * 1.3 + uT * .4) + .3); vec2 l = dentelle(vPos.xz * .21 + vec2(0, vPos.y * .3 - uT * .02), surf); c = mix(c, (vec3(.075, .110, .125) + uFeu * .012) * l.y * (.5 + n.y * .6), mix(l.x, surf * .55, .55) * .9);
  }
  c += vec3(.35, .42, .55) * uEclair * .10 * max(n.y, 0.);
  vec3 haze = nuit(normalize(vec3(-eye.x, .035, -eye.z)), .42) * .55; o = vec4(mix(c, haze, 1. - exp(-pow(far * .0135, 1.6))), 1.);
}`;

  // ---------- L'eau dans l'air : crêtes soufflées, et des gerbes contre le rocher ----------
  const POUSSIERES = 1500;
  const nuage = () => { const a = [], b = []; for (let n = 0; n < POUSSIERES; n++) for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]) { a.push(x, y); b.push(roll(n + 0.13), roll(n + 0.41), roll(n + 0.67), roll(n + 0.89)); } return { aB: [4, new Float32Array(b)], aA: [2, new Float32Array(a)] }; };
  const SOUFFLE = `${MONDE}${FAISCEAU}
in vec2 aA; in vec4 aB; out vec3 vBout; out vec4 vPart; out vec3 vLum;
void main() {
  float rock = step(aB.w, .42), veil = step(.72, aB.z), rate = mix(.45, .30, rock) * (1. + .5 * aB.x), k = uT * rate + aB.y * 7., n0 = floor(k), life = k - n0, age = life / rate; vec3 h = hash3(vec3(aB.xy * 73., mod(n0, 89.)));
  vec3 p; float on, size;
  if (rock > .5) { float gust = floor(uT / 3.4 + step(.5, aB.x) * .5), at = fract(uT / 3.4 + step(.5, aB.x) * .5) * 3.4; age = at - h.y * .25; vec3 g = hash3(vec3(gust, aB.x > .5 ? 4. : 9., 2.)), j = hash3(vec3(aB.xyw * 57.)); // une lame frappe : la gerbe monte, retombe
    p = vec3(uPhare.x + mix(-5.6, 3.8, g.x) + (j.x - .5) * 1.6, .2, uPhare.y + 3.6); vec3 v = vec3((j.x - .5) * 4.6 + .4, (1.4 + 6.4 * j.y * j.y) * (.6 + .5 * g.y), (j.z - .5) * 1.2); p += v * (1. - exp(-age * .9)) / .9; p.y -= 1.9 * age * age * mix(1., .55, veil); p.x -= .35 * age * age; on = smoothstep(0., .12, age) * smoothstep(2.9, .9, age) * step(-.2, p.y); size = mix(.020, .28 + .40 * j.z, veil) * (1. + age * .55); }
  else { float z = 5. + 30. * h.y * h.y, wide = z * uCanvas.x / uCanvas.y / uCam.x; float q; p = houle(vec2((h.x * 2. - 1.) * wide, -z), q); on = smoothstep(.45, .85, q) * smoothstep(0., .15, life) * smoothstep(1., .3, life); p += vec3(-1.7, .35, .4) * age * (.6 + .6 * h.z); size = mix(.012 + .016 * h.z, .30 + .5 * h.z, veil) * (1. + age * .5); }
  vec4 g = vue(p); float px = 1.2 * g.w / (uCanvas.y * .5 * uCam.x), wide = max(size, px); vec2 off = aA * wide * uCam.x * mix(vec2(1), vec2(1.5, .9), veil); g.xy += vec2(off.x * uCanvas.y / uCanvas.x, off.y); gl_Position = on > .003 ? g : vec4(2, 2, 2, 1); vBout = vec3(aA, veil);
  vPart = vec4(on * mix(min(1., size * size / (px * px)) * .8, rock > .5 ? .040 : .075, veil), rock, h.xy); vLum = vec3(.080, .118, .135) * (1. + .5 * h.y) + uFeu * (pinceau(p) * .32 + rock * .045 * h.z);
}`;
  const GRAIN = /* glsl */ `uniform sampler2D uMousse; in vec3 vBout; in vec4 vPart; in vec3 vLum; out vec4 o; void main() { float r = dot(vBout.xy, vBout.xy), a = smoothstep(1., .1, r) * vPart.x; if (vBout.z > .5) { vec4 m = texture(uMousse, vBout.xy * .11 + vPart.zw * 9.); a = pow(max(0., 1. - r), 1.2) * smoothstep(.46, .84, m.b * .50 + m.a * .74 + .08 * (1. - r)) * vPart.x * 2.6; } o = vec4(vLum * a, a); }`;

  // ---------- Le ciel, peint une fois dans le cadrage de la bannière ----------
  const VOUTE = /* glsl */ `uniform vec4 uCam; uniform vec2 uPhare; uniform float uGraine; out vec4 o;
void main() {
  vec2 u = gl_FragCoord.xy / uRes; vec3 d = normalize(vec3((u.x * 2. - 1.) * 1.1 * uRes.x / uRes.y / uCam.x / 1.1, (u.y * 2. - 1. - uCam.y) / uCam.x, -1.)); float up = max(d.y, 0.), side = d.x - uPhare.x / -uPhare.y * .72;
  vec3 p = vec3(d.x, 0, d.z) / (up + .085) * .62 + vec3(uGraine, 0., 0.); float big = fbm(p * vec3(.55, 1., .75)), mid = fbm(p * vec3(1.3, 1., 1.7) + big * 2.2), fine = fbm(p * vec3(3.4, 1., 4.6) + mid * 2.6), rag = big * .50 + mid * .36 + fine * .24;
  float belly = smoothstep(.36, .74, rag), glow = exp(-side * side * 2.6) * exp(-up * 3.4); vec3 c = mix(vec3(.022, .036, .046), vec3(.0045, .0075, .0115), smoothstep(0., .42, up)); c = mix(c * 1.6, c * .34, belly); c += vec3(.034, .056, .064) * glow * mix(1.1, .10, belly) + vec3(.060, .092, .100) * glow * smoothstep(.09, .0, abs(rag - .49)) * smoothstep(.02, .16, up); c += vec3(.016, .027, .031) * exp(-up * 26.);
  // Les rideaux de pluie sous les nuages, au loin.
  float shaft = fbm(vec2(d.x * 9. + up * 1.6 + uGraine, up * .8)) ; c *= 1. - .45 * smoothstep(.45, .75, shaft) * exp(-up * 7.); o = vec4(c * vec3(.74, .94, 1.16), rag);
}`;
  const FIN = /* glsl */ `${D.EAU}
uniform sampler2D uMer, uCrin, uVoute; uniform vec4 uCam; uniform vec2 uPhare; uniform float uUnit, uPlace; ${FAISCEAU}
float rayons(vec2 q, float n) { return texture(uMousse, vec2(q.x + q.y * .13, q.y * .055) * n).a; }
vec4 render(vec2 _) {
  vec2 u = gl_FragCoord.xy / uRes; vec4 m = texture(uMer, u), b = texture(uCrin, u), sky = texture(uVoute, vec2(u.x * .94 + .03 + .028 * sin(uT * .045), u.y));
  vec3 bolt = vec3(.42, .52, .70) * uEclair * exp(-pow((u.x - uPlace) * 3.2, 2.)) * smoothstep(.80, .35, sky.a) * smoothstep(.45, .75, u.y); vec3 c = (sky.rgb + bolt) * (1. - m.a) + m.rgb;
  // La lumière prise dans la pluie : la distance la plus courte entre le regard et l'axe du faisceau, des deux côtés de la lampe.
  vec3 d = normalize(vec3((u.x * 2. - 1.) * uRes.x / uRes.y / uCam.x, (u.y * 2. - 1. - uCam.y) / uCam.x, -1.)), lamp = vec3(uPhare.x, LAMPE - uCam.z, uPhare.y); vec2 q = vec2(u.x * uRes.x, u.y * uRes.y) / uUnit;
  float glow = 0.; for (int i = 0; i < 2; i++) { vec3 w = vec3(uTour.x, -.012, uTour.y) * (i == 0 ? 1. : -1.); float e = dot(d, w), den = max(1. - e * e, .0006), l = dot(lamp, d), s = (l * e - dot(lamp, w)) / den; s = max(s, 0.); float t = max(dot(lamp + w * s, d), 0.), gap = length(lamp + w * s - d * t), wide = .16 + s * .050; float face = .35 + .9 * pow(max(-e, 0.), 4.); glow += exp(-gap * gap / (wide * wide)) * wide / (.22 + s * .058) / (1. + s * .055) * face * min(1. / sqrt(den), 3.) * smoothstep(.0, .8, s + .5) * smoothstep(70., 16., s) * smoothstep(7., 19., t); } glow = glow / (1. + glow * .75);
  float rain = rayons(q + vec2(0, uT * 1.55), 1.7) * .5 + rayons(q * 1.02 + vec2(.3, uT * 1.25), 3.1) * .5, fog = textureLod(uMousse, q * vec2(.16, .22) + vec2(uT * .010, uT * .004), 2.).b; vec3 light = uFeu * glow * (.30 + .55 * fog + .85 * smoothstep(.50, .78, rain)) * .30;
  vec2 to = (u - vec2(lamp.x / -lamp.z * uCam.x * uRes.y / uRes.x * .5 + .5, (lamp.y / -lamp.z * uCam.x + uCam.y) * .5 + .5)) * uRes / uUnit; float r = length(to), flash = pow(max(-uTour.y * 0. + abs(dot(normalize(uPhare), uTour)), 0.), 60.);
  light += uFeu * (.0016 / (r * r + .0012) + .018 / (r + .06) * .5) * (.35 + .35 * flash) + uFeu * flash * .03 * exp(-abs(to.y) * 26.) * exp(-abs(to.x) * 1.6);
  c += light * mix(1., .35, m.a * smoothstep(.0, .25, uCam.y * .5 + .5 - u.y)); c = c * (1. - b.a) + b.rgb;
  // La pluie proche : des fils fins, qu'on ne voit vraiment que dans la lumière.
  float near = smoothstep(.66, .92, rayons(q + vec2(.6, uT * 2.6), .9)) * .6 + smoothstep(.66, .95, rayons(q + vec2(.1, uT * 2.1), 1.6)) * .5; c += (vec3(.020, .029, .033) + light * .55) * near;
  // Calme sous les textes, plein à droite.
  c *= mix(.44, 1., smoothstep(uPlace - .62, uPlace - .16, u.x)) * (1. - .28 * smoothstep(.35, .0, u.y)); return vec4(c, 1.);
}`;

  D.banner = (G) => {
    const textures = D.textures(G, { ciel: true }), world = G.mesh(POSE, PEAU, decor, { solid: true }), dust = G.mesh(SOUFFLE, GRAIN, nuage), vault = G.raw(VOUTE), last = G.shader(FIN); let sea = null, mist = null, sky = null, key = "";
    return (s) => {
      const tex = textures(s), wide = s.w / s.h, focal = 3.0 * (s.unit / s.h), place = Math.min(0.86, s.room.x + 0.04), uCam = [focal, 0.10, 2.3, 0], uPhare = [(place * 2 - 1) * wide / focal * RECUL, -RECUL];
      const now = JSON.stringify([s.w, s.h, uPhare, focal, s.seed]);
      if (now !== key) { key = now; for (const one of [sea, mist, sky]) G.free(one); [sea, mist, sky] = [G.target(s.w, s.h), G.target(s.w >> 1, s.h >> 1), G.target(s.w, s.h)]; vault(s.base({ uCam, uPhare, uGraine: (s.seed % 97) * 0.37 }), sky); }
      // Un tour en onze secondes. L'éclair : rare, deux battements, loin derrière les nuages.
      const turn = s.t * 0.571 - 0.9, cell = Math.floor(s.t / 9), when = (s.t / 9 - cell) * 9 - 2 - roll(cell) * 4, flash = roll(cell + 0.5) > 0.45 && when > 0 && when < 0.6 ? Math.exp(-when * 9) + 0.7 * Math.exp(-Math.max(0, when - 0.16) * 11) * (when > 0.16) : 0;
      const t = s.base({}).uTint, top = Math.max(t[0], t[1], t[2], 0.05), uFeu = t[3] ? [0, 1, 2].map((i) => 3.2 * (0.45 + 0.55 * t[i] / top)) : [3.35, 2.85, 2.10];
      const base = s.base({ ...tex, uCam, uPhare, uCanvas: [s.w, s.h], uTour: [Math.cos(turn), Math.sin(turn)], uFeu, uEclair: flash, uUnit: s.unit, uPlace: place, uLook: [s.look.x, s.look.y] });
      world(base, sea); dust(base, mist); last({ ...base, uMer: sea, uCrin: mist, uVoute: sky }); G.finish({ bloom: 0.14, gain: 1.15, spread: 0.55 });
    };
  };
})();
