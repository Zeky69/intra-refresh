// Oni : la crinière. De grandes mèches d'encre, blanches à la racine, qui prennent feu vers la pointe.
// Chaque mèche connaît deux poses : au vent autour du masque (a : une courbe, en unités du masque) et enroulée autour de la photo (b : un arc, en rayons).
(() => {
  const I42 = globalThis.I42, O = I42.signature.oni, SEG = 30;
  const hasard = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
  O.hasard = hasard;

  const PLACE = /* glsl */ `
layout(location=0) in vec4 aV; layout(location=1) in vec4 aP; layout(location=2) in vec4 aQ; layout(location=3) in vec4 aB; layout(location=4) in vec4 aW; layout(location=5) in vec4 aK;
uniform vec2 uRes; uniform float uT, uTourne, uVent, uPousse, uCouche, uGros; uniform vec4 uMasque; uniform vec3 uPhoto;
out vec2 vV; flat out vec4 vK; out vec2 vL;
// aV : le long, le travers, hasard, couche. aP aQ : la courbe. aB : angle de départ, d'arrivée, rayon, rayon au bout. aW : largeurs a et b, coup de queue, creux. aK : feu, ton, retard, genre.
vec2 mane(float u) { vec2 a = aP.xy, b = aP.zw, c = aQ.xy, d = aQ.zw; float n = aV.z * 40.; float v = 1. - u; vec2 p = v * v * v * a + 3. * v * v * u * b + 3. * v * u * u * c + u * u * u * d;
  vec2 t = normalize(d - a + 1e-4), s = vec2(-t.y, t.x); float g = uVent * u * u; p += s * g * (.17 * sin(uT * 2.3 - u * 4.2 + n) + .075 * sin(uT * 4.7 - u * 8. + n * 1.7)) + t * g * .07 * sin(uT * 1.7 + n);
  float co = cos(uMasque.w) * uMasque.z, si = sin(uMasque.w) * uMasque.z; return uMasque.xy + vec2(p.x * co - p.y * si, p.x * si + p.y * co); }
vec2 anneau(float u) { float n = aV.z * 40., a = mix(aB.x, aB.y, u), r = mix(aB.z, aB.w, u * u) + aW.w * sin(u * 3.14159) + aW.z * pow(u, 5.) + uVent * u * (.020 * sin(uT * 1.5 - u * 7. + n) + .012 * sin(uT * 2.9 - u * 13. + n * 1.3)); return uPhoto.xy + vec2(cos(a), sin(a)) * r * uPhoto.z; }
vec2 lieu(float u, float k) { return k <= 0. ? mane(u) : k >= 1. ? anneau(u) : mix(mane(u), anneau(u), k); }
void main() { if (abs(aV.w - uCouche) > .25) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float k = aK.w > .5 ? 0. : clamp(uTourne * 1.5 - aK.z * .5, 0., 1.); k = k * k * (3. - 2. * k); float gr = clamp(uPousse * 1.35 - aK.z * .35, 0., 1.), u = aV.x * gr;
  vec2 p = lieu(u, k), t = lieu(min(u + .012, 1.012), k) - lieu(u - .012, k); t /= max(length(t), 1e-3);
  float w = mix(aW.x * uMasque.z, aW.y * uPhoto.z, k) * uGros, x = aV.x, f = mix(.62, 1., smoothstep(0., .30, x)) * pow(max(0., 1. - pow(x, 1.9)), .85); if (aK.x > 1.) f = pow(max(0., sin(3.14159 * pow(x, .72))), 1.15); f *= 1. + .20 * sin(x * 9. + aV.z * 30.) * x; w *= f * smoothstep(0., .1, gr); if (aK.w > 1.5) w *= 1. - clamp(uTourne * 1.6, 0., 1.);
  p += vec2(-t.y, t.x) * w * aV.y; vV = aV.xy; vK = vec4(aK.xy, aV.z * 40., aK.w); vL = vec2(w, w / max(f, .02));
  gl_Position = vec4(p / uRes * 2. - 1., 0., 1.); }`;
  // La plume : trois tons nets, des fils d'encre, un trait de contour ; puis le feu.
  const ENCRE_MECHE = /* glsl */ `in vec2 vV; flat in vec4 vK; in vec2 vL; uniform float uFeu, uTrait; out vec4 o;
void main() { float u = vV.x, v = vV.y, n = vK.z, w = max(vL.x, .5), bord = (1. - abs(v)) * w;
  float fil = noise(vec2(v * 3.6 + n, u * 1.7)) * .6 + noise(vec2(v * 9. + n * 2., u * 2.6)) * .4, ton = .64 + .24 * v + (fil - .5) * 1.05 + .10 * sin(u * 5. + n) + vK.y - .55 * smoothstep(.13, .0, u + .05 * fil);
  vec3 noire = mix(vec3(.125, .180, .235), feu(.25) + .05, uTint.a), grise = mix(vec3(.520, .640, .670), mix(vec3(.62), feu(1.6), .35), uTint.a), c = mix(noire, grise, cran(ton, .36)); c = mix(c, vec3(.955, .965, .945), cran(ton, .56));
  float fente = abs(v - .55 * sin(n * 5.) - .16 * sin(u * 4. + n)) * w; c = mix(c, noire, smoothstep(uTrait * .8, uTrait * .3, fente / (.35 + smoothstep(.05, .45, u) * smoothstep(.95, .6, u))) * step(uTrait * 5., vL.y) * .8);
  float lent = uT * 1.6, h = u + (noise(vec2(v * 2.2 + n, u * 5. - lent)) - .5) * .30 + (noise(vec2(v * 5. + n, u * 11. - lent * 1.7)) - .5) * .12, k = (h - (1. - vK.x * uFeu)) / max(vK.x * uFeu, .001);
  float mange = 1.; if (vK.x * uFeu > .01) { float coeur = 1. - abs(v) * .75; vec3 f = feu(3.); float froid = k + (1. - coeur) * .75 + (fil - .5) * .55; f = mix(f, feu(2.25), cran(froid, .34)); f = mix(f, feu(1.55), cran(froid, .62)); f = mix(f, feu(1.), cran(froid, .92)); f = mix(f, feu(.45), cran(froid, 1.24)); mange = smoothstep(.0, .05, noise(vec2(v * 4.2 + n, u * 9. - lent * 2.2)) * .65 + noise(vec2(v * 11. + n, u * 20. - lent * 3.)) * .35 - .78 * smoothstep(.42, 1.25, k + abs(v) * .22)) ; c = mix(c, f, cran(k, .0)); }
  float e = max(smoothstep(uTrait * 1.05, uTrait * .55, bord), smoothstep(.016, .008, u)); c = mix(c, NUIT, e * mix(1., .0, clamp(k * 3., 0., 1.) * step(.01, vK.x * uFeu)));
  float a = clamp(bord + .5, 0., 1.) * mange; o = vec4(c, 1.) * a; }`;

  // Une mèche : { p: [4 points], b: [départ, arrivée, rayon, bout], la, lb, queue, creux, feu, ton, retard, fixe, couche }
  O.crin = (G, list) => {
    const N = list.length * (SEG + 1) * 2, V = new Float32Array(N * 4), P = V.slice(), Q = V.slice(), B = V.slice(), W = V.slice(), K = V.slice(), index = new Uint32Array(list.length * SEG * 6), R = hasard(77); let n = 0, k = 0;
    for (const m of list) { const s = R(), p = m.p ?? [[0, 0], [0, 0], [0, 0], [0, 0]];
      for (let i = 0; i <= SEG; i++) for (const side of [-1, 1]) { const o = n * 4; V.set([i / SEG, side, s, m.couche ?? 0], o); P.set([...p[0], ...p[1]], o); Q.set([...p[2], ...p[3]], o); B.set(m.b ?? [0, 0, 1, 1], o); W.set([m.la ?? .1, m.lb ?? .1, m.queue ?? 0, m.creux ?? 0], o); K.set([m.feu ?? 0, m.ton ?? 0, m.retard ?? 0, +(m.fixe ?? 0)], o); if (i < SEG && side < 0) { index.set([n, n + 1, n + 2, n + 1, n + 3, n + 2], k); k += 6; } n++; } }
    // Les deux faces : une mèche qui se retourne reste dessinée.
    const both = new Uint32Array(index.length * 2); both.set(index); for (let i = 0; i < index.length; i += 3) both.set([index[i], index[i + 2], index[i + 1]], index.length + i);
    return G.mesh(PLACE, O.ENCRE + ENCRE_MECHE, () => ({ aV: [4, V], aP: [4, P], aQ: [4, Q], aB: [4, B], aW: [4, W], aK: [4, K], index: [1, both] }));
  };

  // La coiffe : ce qui part du front reste au masque ; le reste s'envole, puis s'enroule autour de la photo.
  const RAD = Math.PI / 180;
  O.coiffe = () => {
    const R = hasard(4242), out = [], entre = (a, b) => a + (b - a) * R();
    // derrière : la grande crinière, en éventail ; dans la pose de la photo, deux courants partent du masque
    for (let i = 0; i < 50; i++) {
      const f = (i * 0.618) % 1, a = (-38 + 256 * f) * RAD, L = entre(2.1, 4.3), c = Math.cos(a), s = Math.sin(a), root = [c * 0.72, 0.34 + s * 0.90], bend = (c > 0 ? 1 : -1) * entre(0.1, 0.8);
      const sens = (170 + 62 * (0.5 - f) * -1 * 1.0 * (f < 0.8 ? 1 : -0.5) + entre(-10, 10)) * RAD, W = [Math.cos(sens), -Math.sin(sens) * -1]; const long = i % 4 !== 0, from = 137 + entre(-9, 9), to = long ? entre(188, 338) : entre(98, 44), rr = long ? entre(1.05, 1.34) : entre(1.05, 1.17), over = long && to > 290;
      out.push({ p: [root, [root[0] + c * 0.75, root[1] + s * 0.62], [root[0] + c * 0.45 + W[0] * L * 0.42, root[1] + s * 0.55 + W[1] * L * 0.30 + 0.12], [root[0] * 0.6 + W[0] * L, root[1] * 0.8 + W[1] * L + bend * 0.25]], b: [from * RAD, to * RAD, rr, Math.min(rr + entre(-0.02, 0.14), over ? 1.30 : 1.5)], la: entre(0.13, 0.24), lb: long ? entre(0.050, 0.115) : entre(0.035, 0.06), queue: long ? entre(0.02, 0.22) * (over ? 0.6 : 1) : entre(0.02, 0.1), creux: entre(-0.03, 0.05), feu: entre(0.30, 0.62), ton: i % 5 === 1 ? -0.34 : entre(-0.10, 0.10), retard: R(), couche: 0 });
    }
    out.sort((a, b) => a.ton - b.ton);
    // des langues de feu qui se détachent, pointues des deux côtés
    for (let i = 0; i < 30; i++) { const bas = i < 24, a = bas ? 176 + 160 * (i / 23) + entre(-6, 6) : 112 - 62 * ((i - 24) / 5), g = bas ? 1 : -1, w = bas ? 1 : 0.5, an = R() * 360 * RAD, d = [Math.cos(an) * 1.2, 0.4 + Math.sin(an) * 1.2], r0 = bas ? entre(1.10, 1.36 - 0.10 * (a > 300)) : entre(1.05, 1.12); out.push({ p: [[d[0] - 1.2, d[1] + 0.2], [d[0] - 1.6, d[1] + 0.5], [d[0] - 2.1, d[1] + 0.3], [d[0] - 2.7, d[1] + 0.75]], b: [a * RAD, (a + g * entre(20, 44)) * RAD, r0, r0 + 0.13 * w * R()], la: entre(0.06, 0.13), lb: entre(0.018, 0.040) * (bas ? 1 : 0.7), queue: entre(0.06, 0.34) * w * (a > 318 ? 0.4 : 1), feu: 1.25, retard: R(), couche: 0 }); }
    // devant : des pointes rejetées en arrière depuis le bord du front ; elles cachent le crâne
    for (let i = 0; i < 34; i++) { const x = -0.92 + 1.84 * ((i * 0.618) % 1), e = Math.abs(x), y = 1.03 - 0.42 * e ** 3, a = (90 - x * 78 + entre(-13, 13)) * RAD, L = entre(0.55, 1.0) + 0.55 * e, c = Math.cos(a), d = Math.sin(a), g = Math.sign(x); if (x <= 0.30) continue; if (x > 0.30) { const X = 0.74 + 0.20 * (x - 0.3) / 0.62; out.push({ p: [[X - 0.25, 0.75 - 0.5 * R()], [X + 0.22, 0.72], [X + 0.34 + 0.16 * L, 0.05], [X + 0.05 + 0.45 * R(), -0.25 - 0.95 * L]], la: entre(0.10, 0.16), feu: entre(0.25, 0.5), ton: entre(-0.14, 0.12), retard: R(), fixe: 2, couche: 0 }); continue; } out.push({ p: [[x, y - 0.10], [x + c * L * 0.34 + 0.05, y + d * L * 0.42], [x + c * L * 0.55 - 0.30 * L, y + d * L * 0.62], [x + c * L * 0.55 - L * (0.95 + 0.25 * x), y + d * L * 0.52 + 0.10 - 0.25 * e * L]], la: entre(0.10, 0.17), feu: entre(0.10, 0.42), ton: entre(-0.14, 0.16), retard: R(), fixe: true, couche: 1 }); }
    // aux tempes : de longues mèches qui tombent de chaque côté du visage, derrière lui
    for (let i = 0; i < 14; i++) { const g = i % 2 ? 1 : -1, y = entre(0.15, 0.80), L = entre(0.9, 1.7), w = entre(0.10, 0.45); out.unshift({ p: [[g * 0.70, y], [g * (0.98 + w * 0.4), y - 0.05], [g * (1.00 + w * 0.6) - 0.10, y - L * 0.55], [g * (0.86 + w * 0.4) - 0.55 * L * (g > 0 ? 0.35 : 1), y - L * 0.95]], la: entre(0.10, 0.17), feu: entre(0.25, 0.5), ton: entre(-0.20, 0.08), retard: R(), fixe: g > 0 ? 2 : 1, couche: 0 }); }
    // la fumée des yeux et de la gueule : des rubans qui partent d'un coup, puis s'enroulent
    for (let i = 0; i < 15; i++) {
      const lieu = i % 5, L = entre(1.1, 2.2), m = entre(-0.12, 0.12), [x, y] = [[-0.66, 0.262], [-0.69, 0.245], [-0.52, -0.47], [-0.50, -0.55], [0.54, -0.50]][lieu], g = lieu === 4 ? 1 : -1, monte = lieu < 2 ? entre(0.30, 0.95) : entre(-0.45, 0.25);
      out.push({ p: [[x, y + m * 0.3], [x + g * 0.45 * L, y + 0.05 + m], [x + g * 0.60 * L, y + monte * 0.2 - 0.35 * m], [x + g * L * (g > 0 ? 0.7 : 1), y + monte + m]], la: lieu < 2 ? entre(0.03, 0.06) : entre(0.035, 0.085), feu: 1.35, retard: R(), fixe: g > 0 ? 2 : 1, couche: lieu < 2 ? 2 : 0 });
    }
    return out;
  };
})();
