// Sakura : le moteur. Tout est peint en couleurs d'écran dans une toile à part, puis rendu à la lumière du moteur en une fois : les tons restent exactement ceux du dessin.
//   Q.flowers(liste)            des milliers de fleurs, qui bougent et éclosent dans la carte graphique
//   Q.picture(toile)            un dessin posé dans le monde ; Q.girl : la silhouette, qui bouge
//   Q.petals(sorte, liste)      les pétales : rivière (bannière), dérive (cadre), tempête (arrivée)
(() => {
  const I42 = globalThis.I42, S = I42.signature.sakura, { SCALE, hue, rgb, box: BOX } = S;
  // view : le coin haut gauche du monde, et l'échelle en pixels. Le vent court vers la gauche, par rafales.
  const VIEW = /* glsl */ `uniform vec2 uSize; uniform vec3 uView; uniform float uT, uWind;
vec4 put(vec2 p) { vec2 q = (p - uView.xy) * uView.z / uSize; return vec4(q.x * 2. - 1., 1. - q.y * 2., 0., 1.); }
vec2 sway(vec2 p, float k) { float a = p.x * .017 + p.y * .006 + uT * 1.05; return k * uWind * vec2(-.55 * sin(a) - .30 * sin(a * 2.1 + p.y * .02) - .4, .40 * sin(a * 1.3 + 1.) + .16 * sin(a * 3.1 + p.x * .03)); }
// La rafale de l'arrivée : uGust = son front (monde), sa largeur, sa force ; 0 ailleurs. bend : l'arbre ploie, des racines vers les pointes.
uniform vec3 uGust; float gust(vec2 p) { float d = (p.x - uGust.x + .35 * (p.y - 180.)) / max(uGust.y, 1.); return uGust.z * smoothstep(0., 1., d) * (1. + .6 * exp(-(d - 1.2) * (d - 1.2) * 1.1)); }
vec2 bend(vec2 p) { float w = mix(.35, 1.5, clamp((length(p - vec2(1100., 200.)) - 60.) / 330., 0., 1.)) * smoothstep(345., 215., p.y); return uGust.z > 0. ? w * gust(p) * vec2(-21. - 6. * sin(uT * 5. + p.x * .02), 7. + 4.5 * sin(uT * 4.3 + p.x * .025 + 1.)) : vec2(0.); }
float back(float x) { x = clamp(x, 0., 1.) - 1.; return 1. + 2.9 * x * x * x + 1.9 * x * x; }`;
  // La couleur choisie : un rose garde sa clarté et sa force, et prend la teinte ; un blanc le rend gris.
  const DYE = S.DYE;
  const CORNER = "vec2 corner() { return vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; }";
  // Les fleurs. uBloom : l'éclosion, au-delà de 1 : tout est ouvert. uHole : la photo, où rien ne se pose.
  const FLOWER_V = /* glsl */ `${VIEW} ${CORNER}
layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; layout(location=2) in vec4 aC; uniform float uBloom; out vec2 q; flat out float vTone, vHeart, vSeed, vLit;
void main() { vec2 c = corner() * 1.1; float grow = uBloom > 1.2 ? 1. : back((uBloom - aB.w) / .13), a = aA.w + .16 * uWind * aC.x * sin(uT * 1.7 + aC.y * 40.); vTone = aB.y; vHeart = aB.z; vSeed = aC.y; q = c; vec2 p = aA.xy; float g = uGust.z > 0. ? gust(p) : 0.; vLit = 0.; if (uGust.z > 0.) { float d = (p.x - uGust.x + .35 * (p.y - 180.)) / uGust.y; vLit = exp(-(d - .9) * (d - .9) * 2.2) * .9 + .38 * smoothstep(1., 2., d) * max(0., sin(p.x * .028 + p.y * .012 + uT * 4.6)); }
  if (aB.y > 23.5) { // un brin d'herbe : il se couche sous le vent
    float t = .5 - .5 * corner().y, h = aA.z; vec2 l = vec2(-.5 - .85 * min(g, 1.4) - .16 * sin(uT * (2. + 5. * min(g, 1.)) + p.x * .05 + aC.y * 3.), -1. + .42 * min(g, 1.4)) * h; q = corner(); gl_Position = put(p + l * vec2(t * t, t) + vec2(corner().x * h * .085 * (1. - t * .9), 0.)); return; }
  if (aB.y > 19.) { float f = sin(uT * (1.1 + 1.6 * aC.y) + aC.y * 50.); c.y *= aB.x * smoothstep(-.75, .35, f); c.x *= .7 + .3 * f; p.x += 3. * sin(uT * .5 + aC.y * 20.); if (g > 0.) { p.x -= 9. * g * aC.y; c.x *= 1. + .5 * g; c.y *= 1. + .8 * g * sin(uT * 11. + aC.y * 60.); } a = 0.; }
  else { p += sway(aA.xy, aC.x); if (g > 0.) { p += bend(aA.xy) + aC.x * g * vec2(-6. - 7.5 * sin(uT * 9. + p.x * .045 + p.y * .03), 4. * sin(uT * 8. + p.x * .05 + 2.)); a += .5 * g * sin(uT * 10. + p.x * .06 + aC.y * 3.); } if (aB.y < 8.) { float b = a * 3.1, s = sin(b), k = cos(b); c = vec2(c.x * k - c.y * s, c.x * s + c.y * k); } c.y *= aB.x; }
  float s = sin(a), k = cos(a); gl_Position = grow <= 0. ? vec4(2., 2., 0., 1.) : put(p + vec2(c.x * k - c.y * s, c.x * s + c.y * k) * aA.z * grow); }`;
  const FLOWER_F = /* glsl */ `${DYE} in vec2 q; flat in float vTone, vHeart, vSeed, vLit; uniform vec3 uTones[12]; uniform sampler2D uSheet; uniform vec4 uHole; out vec4 o;
void main() {
  float r = length(q);
  if (vTone > 23.5) { o = vec4(vTone > 24.5 ? uTones[9] * .80 : uTones[11] * .42, 1.); return; }
  if (vTone > 19.) { float d = 1. - q.x * q.x - abs(q.y); float a = clamp(d / fwidth(d) + .5, 0., 1.); o = vec4(uTones[int(vTone) - 12], 1.) * a; return; }
  if (vTone > 7.5) { float n = vTone - 8.; vec2 u = (vec2(mod(n, 4.), floor(n / 4.)) + .5 + vec2(q.x, q.y) * .4545) / vec2(4., 2.); vec4 c = texture(uSheet, vec2(u.x, 1. - u.y)); if (c.a < .01) discard; o = vec4(dye(c.rgb, 1.), c.a); }
  else { if (r > 1.04) discard; float d = abs(fract(atan(q.y, q.x) * .7957747) - .5) * 2., e = mix(1., .50, d * d) - .15 * smoothstep(.20, 0., d), a = clamp((e - r) / max(fwidth(r), .02) + .5, 0., 1.);
    vec3 c = uTones[int(vTone)]; if (vLit > 0.) c = mix(c, uTones[min(int(vTone) + 2, 7)], min(vLit, 1.) * .55); if (vTone > 2.5) c *= 1. - .10 * smoothstep(.55, 1., d) * smoothstep(.2, .6, r); if (vHeart > .5) c = mix(c, uTones[max(int(vTone) - 2, 0)], smoothstep(.30, .20, r)); o = vec4(c, 1.) * a; }
  if (uHole.z > 0.) o *= smoothstep(-.7, .7, distance(gl_FragCoord.xy, uHole.xy) - uHole.z); }`;
  // Un dessin posé dans le monde. uMode : 0 immobile, 1 le manteau, 2 les cheveux, 3 l'ombrelle ; uRect en unités du monde, uCase dans la planche.
  const PICTURE_V = /* glsl */ `${VIEW} uniform vec4 uRect, uCase; uniform float uMode, uLift, uTurn; uniform vec2 uGrid, uLean; out vec2 u, vP;
void main() { int n = gl_VertexID / 6, k = gl_VertexID % 6; vec2 c = vec2(n % int(uGrid.x), n / int(uGrid.x)) + vec2(k == 1 || k == 2 || k == 4, k == 2 || k == 4 || k == 5); c /= uGrid; u = uCase.xy + c * uCase.zw; vec2 p = uRect.xy + c * uRect.zw;
  if (uMode > .5) { vec2 f = vec2(${BOX.x.toFixed(2)}, ${BOX.y.toFixed(2)}) + vec2(c.x, 1. - c.y) * vec2(${BOX.w.toFixed(2)}, ${BOX.h.toFixed(2)}); float w = uWind;
    if (uMode < 1.5) { float h = clamp((.56 - f.y) / .5, 0., 1.); h *= h; f.x += h * (.13 * (1. - uLift) * smoothstep(.05, -.25, f.x) + w * (-.035 + .030 * sin(uT * 2.6 + f.y * 8. + f.x * 7.))); f.y += h * w * .014 * sin(uT * 3.1 + f.x * 16.); }
    else if (uMode < 2.5) { float d = clamp((.03 - f.x) / .42, 0., 1.), a = 1.30 * (1. - uLift) * smoothstep(0., .3, d) + w * .13 * sin(uT * 2.2) * d; f.y += w * (.030 * sin(uT * 3.4 + f.x * 15.) + .012 * sin(uT * 5.3 + f.x * 27.)) * d * uLift; vec2 z = vec2(.0, .87), e = f - z; float s = sin(a), k2 = cos(a); f = z + vec2(e.x * k2 - e.y * s, e.x * s + e.y * k2) * mix(.86, 1., uLift); }
    else { vec2 z = vec2(.075, .665), e = f - z; float a = uTurn + w * .030 * sin(uT * 1.5 + .6), s = sin(a), k2 = cos(a); f = z + vec2(e.x * k2 - e.y * s, e.x * s + e.y * k2); }
    { float s = uLean.x, k2 = cos(uLean.x); f = vec2(f.x * k2 - f.y * s, f.x * s + f.y * k2); }
    vec2 g = (f - vec2(${BOX.x.toFixed(2)}, ${BOX.y.toFixed(2)})) / vec2(${BOX.w.toFixed(2)}, ${BOX.h.toFixed(2)}); p = uRect.xy + vec2(g.x, 1. - g.y) * uRect.zw; }
  else if (uGust.z > 0.) p += bend(p);
  vP = p; gl_Position = put(p); }`;
  // uGrow : le bois pousse le long de l'anneau, depuis sa racine (cadre) ; 2 : entier.
  const PICTURE_F = /* glsl */ `${DYE} in vec2 u, vP; uniform sampler2D uTex; uniform vec4 uHole; uniform float uGrow, uFade; out vec4 o;
void main() { o = texture(uTex, vec2(u.x, 1. - u.y)) * uFade; if (uDye.a > 0. && o.a > 0.) { vec3 c = o.rgb / o.a; o.rgb = dye(o.rgb, smoothstep(-.22, -.08, c.r - c.b) * smoothstep(.05, .10, c.r - c.g)); } if (uGrow < 1.5) { float a = fract((atan(-vP.y, vP.x) + 2.62) / 6.2831853); a += .006 * sin(length(vP) * .9); o *= smoothstep(0., .012, uGrow * 1.02 - a); } if (uHole.z > 0.) o *= smoothstep(-.7, .7, distance(gl_FragCoord.xy, uHole.xy) - uHole.z); }`;
  // Un pétale : pointe échancrée, un pan d'ombre ; il se retourne en volant.
  const PETAL_F = /* glsl */ `in vec2 q; in float vSoft; flat in vec4 vA; flat in vec3 vB; uniform vec4 uHole; uniform float uPlain; out vec4 o; // uPlain : dans la rafale, une échancrure moins creuse et un pli plus doux
void main() {
  float t = (q.y + 1.) * .5, x = abs(q.x), w = .93 * pow(max(t, 0.), .56) * sqrt(max(1. - t * t * t * t * .74, 0.)), e = min(w - x, .965 - (.125 - .055 * uPlain) * smoothstep(.27 - .09 * uPlain, 0., abs(q.x + .10 * uPlain)) - t), a = clamp(e / (fwidth(q.x) + vSoft) + .5, 0., 1.); if (a < .01) discard;
  vec3 c = mix(vA.rgb, vB, smoothstep(-.02, .02 + vSoft, q.x - .10 + .10 * t + uPlain * .5 * (t - .35) * (t - .35))); c = mix(c, vA.rgb, .42 * uPlain); c = mix(c, vB, .55 * smoothstep(.42, 0., t)); a *= vA.a; if (uHole.z > 0.) a *= smoothstep(-.7, .7, distance(gl_FragCoord.xy, uHole.xy) - uHole.z); o = vec4(c, 1.) * a; }`;
  const PETAL_V = /* glsl */ `${VIEW} ${CORNER} layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; uniform vec3 uTones[12]; out vec2 q; out float vSoft; flat out vec4 vA; flat out vec3 vB;
const float TAU = 6.2831853; float gSlim = .52, gLong = 1.;
// gSlim : le plus mince quand il se présente de profil ; gLong : raccourci quand il pique vers nous.
// p en unités du monde ; a : l'angle ; tumble : il se retourne ; tone : 3 à 7.
void petal(vec2 p, float size, float a, float tumble, float tone, float alpha, float soft) { q = corner() * vec2(.80, 1.06); float f = cos(tumble); vec2 c = q * vec2(gSlim + (1. - gSlim) * abs(f), gLong) * size; float s = sin(a), k = cos(a); int n = int(clamp(tone, 2., 7.)); vSoft = soft; vA = vec4(uTones[n], alpha); vB = uTones[max(n - (f > 0. ? 1 : 2), 1)]; gl_Position = size < .02 ? vec4(2., 2., 0., 1.) : put(p + vec2(c.x * k - c.y * s, c.x * s + c.y * k)); }`;
  // Un point d'un courant, et sa direction ; pace : le chemin parcouru depuis l'envol, il prend de la vitesse puis se calme sur le dernier.
  const PATH = /* glsl */ `uniform highp sampler2D uPaths; vec2 at(float n, int i) { return texelFetch(uPaths, ivec2(clamp(i, 0, 127), int(n + .5)), 0).xy; }
vec2 path(float n, float u, out vec2 d) { float f = clamp(u, 0., .9999) * 127., t = fract(f); int i = int(f); vec2 a = at(n, i - 1), b = at(n, i), c = at(n, i + 1), e = at(n, i + 2); d = normalize((c - a) * (1. - t) + (e - b) * t + vec2(-1e-4, 0.)); return .5 * (2. * b + (c - a) * t + (2. * a - 5. * b + 4. * c - e) * t * t + (3. * b - a - 3. * c + e) * t * t * t); }
float pace(float a, float n) { return n > 3.5 ? 2.55 * (a - .05 * (1. - exp(-a / .05))) : 1.45 * (a - .06 * (1. - exp(-a / .06))) + .9 * a * a; }`;
  // Un voile : une bande de soie qui glisse sur un courant, effilée aux deux bouts, qui se tord. aA : courant, départ, longueur, demi-largeur ; aB : écart, phase, bleu ou rose, force (plus de 1 : un trait, plein puis délié).
  const FOLD = 88, VEIL_V = /* glsl */ `${VIEW} layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; uniform float uP, uUnit; ${PATH} out vec2 q; flat out vec4 vB; out float vFace;
void main() { float s = float(gl_VertexID >> 1) / ${FOLD}., v = float(gl_VertexID & 1) * 2. - 1., a = uP - aA.y, u = 1.5 * a + .8 * a * a - aA.z * (1. - s); vec2 d, p = path(aA.x, u, d), n = vec2(-d.y, d.x); float line = step(1., aB.w), roll = u * 7. + aB.y - uP * 3.; vFace = cos(roll);
  float taper = pow(max(sin(3.14159 * s), 0.), line > .5 ? 1.6 : .9) * smoothstep(1., .90, u) * smoothstep(0., .06, u), w = uUnit * aA.w * taper * (line > .5 ? .5 + .5 * sin(s * 5. + .6) * sin(s * 5. + .6) : .18 + .82 * abs(vFace)); p += n * uUnit * (aB.x + (line > .5 ? 0. : 12. * sin(u * 9. + aB.y))); q = vec2(s, v); vB = aB; vB.w = aB.w - (line > .5 ? aB.w - 1. : aB.w) * smoothstep(.74, .85, uP - (aA.x > 3.5 ? .04 : 0.)); gl_Position = a <= 0. ? vec4(2., 2., 0., 1.) : put(p + n * v * (w + (line > .5 ? .6 : 0.))); }`;
  const VEIL_F = /* glsl */ `${DYE} in vec2 q; flat in vec4 vB; in float vFace; out vec4 o;
void main() { vec3 c = mix(vec3(.80, .89, 1.), dye(vec3(1., .84, .89), 1.), vB.z); float s = smoothstep(0., .22, q.x) * smoothstep(1., .70, q.x), v = q.y; if (vB.w >= 1.) { o = vec4(c, 1.) * (vB.w - 1.) * s * smoothstep(1., .55, abs(v)); return; }
  float body = smoothstep(1., .1, abs(v)) * (.55 + .45 * smoothstep(-1., 1., v)), hem = smoothstep(.10, .02, abs(v - .84)) * .9, pleat = pow(.5 + .5 * sin(v * 9. + q.x * 7. + vB.y), 3.) * smoothstep(1., .6, abs(v)); float a = vB.w * s * (body * .62 + hem * .55 + pleat * .55) * (.6 + .4 * abs(vFace)); o = vec4(c, 1.) * a; }`;
  const KINDS = {
    // La rivière : huit points par courant ; uStretch étire la partie gauche d'une longue bannière. aA : courant, départ, écart, taille ; aB : hasards.
    river: /* glsl */ `uniform vec4 uFlow[24]; uniform vec4 uMoon; uniform vec4 uGirl; uniform float uLeft;
vec2 flow(float n, float u) { float f = clamp(u, 0., .9999) * 7., i = floor(f), t = f - i; int k = int(n) * 8, j = int(i); vec2 a = uFlow[k + max(j - 1, 0)].xy, b = uFlow[k + j].xy, c = uFlow[k + j + 1].xy, d = uFlow[k + min(j + 2, 7)].xy; vec2 p = .5 * (2. * b + (c - a) * t + (2. * a - 5. * b + 4. * c - d) * t * t + (3. * b - a - 3. * c + d) * t * t * t); if (p.x < 700.) p.x = 700. - (700. - p.x) * (700. - uLeft) / 760.; return p; }
void main() { float u = fract(aA.y + uT * mix(.020, .026, aB.y)), n = aA.x, g = aA.z; vec2 p = flow(n, u), d = flow(n, min(u + .01, 1.)) - flow(n, max(u - .01, 0.)); float a = atan(d.y, d.x), wide = mix(25., 37., u) * (.80 + .40 * sin(u * 13. + n * 2.));
  p += vec2(-sin(a), cos(a)) * g * wide + vec2(sin(uT * .8 + aB.x * 30.), cos(uT * .7 + aB.z * 30.)) * 3.;
  float over = step(distance(p, uMoon.xy), uMoon.z) * step(p.y, 296.), dusk = clamp((p.x - uLeft - 40.) / (740. - uLeft), 0., 1.), t = aB.x * .62 + .38 * dusk, tone = over > .5 ? (aB.x < .4 ? 3. : 4.) : t > .78 ? 7. : t > .52 ? 5. : t > .34 ? 4. : 3.;
  vec2 e = (p - uGirl.xy) / uGirl.zw; float size = mix(1.6, 5.8, aA.w) * mix(1., .86, u) * smoothstep(0., .05, u) * smoothstep(1., .97, u) * smoothstep(.8, 1.2, length(e)) * smoothstep(.8, 1.15, length((p - uGirl.xy + vec2(-4., 53.)) / vec2(52., 25.)));
  petal(p, size, a + 1.57 + (aB.x - .5) * 2.2 + .5 * sin(uT * 1.1 + aB.z * 40.), uT * (.7 + aB.y) + aB.z * 40., tone, mix(.55, 1., dusk), 0.); }`,
    // La dérive du cadre : ils quittent la pointe de la branche et descendent vers la silhouette ; d'autres tombent de la droite. aA : départ, arc, rayon, taille.
    drift: /* glsl */ `uniform float uGone; void main() { float u = fract(aA.x + uT * mix(.055, .075, aB.y)), l = u * u * .45 + u * .55, a = aA.y > .5 ? mix(2.30, 3.72, l) : mix(-.30, -1.15, l), r = aA.z + 5. * sin(u * 9. + aB.z * 20.); vec2 p = vec2(cos(a), -sin(a)) * r; p.x = max(p.x, -129.);
  petal(p, aA.w * smoothstep(0., .10, u) * smoothstep(1., .90, u) * (1. - uGone), 2.4 + a + 1.4 * sin(uT * .9 + aB.z * 30.), uT * (.8 + aB.y) + aB.x * 30., aB.x > .5 ? 6. : aB.x > .25 ? 5. : 4., 1., 0.); }`,
    // Les courants (arrivée). Ici le monde est l'écran, en pixels ; uPaths : un courant par ligne, cent vingt-huit points à distance égale.
    // aA : départ sur la couronne (monde), courant, place sur ce courant au départ ; aB : envol, taille, écart, hasard ; aC : 1 s'il tombait déjà (ou, sur le dernier courant, sa place sur la branche du cadre et le moment de s'y poser), ton.
    stream: /* glsl */ `layout(location=2) in vec4 aC; ${PATH} uniform float uP, uUnit; uniform vec3 uCam, uSpot; uniform vec4 uGirl, uMoon;
void main() { float a = max(uP - aB.x, 0.), wrap = step(3.5, aA.z); bool falls = aC.x > .5 && wrap < .5; vec2 w = aA.xy; if (falls) { float f = min(uP, aB.x); w += vec2(9. * sin(uT * 1.1 + aB.w * 20.) - 22. * f, 150. * (f + .2 * aB.w)); } else w += bend(w);
  vec2 from = (w - uCam.xy) * uCam.z; float u = aA.w + pace(a, aA.z), core = aB.z * aB.z * aB.z * .55 + aB.z * .45; vec2 d, on = path(aA.z, u, d), n = vec2(-d.y, d.x); float roll = u * mix(9., 15., wrap) + aA.z * 2.1 - uP * 4.;
  // Le ruban se tord en avançant : l'écart se resserre et s'ouvre, un pétale passe devant, puis derrière.
  float wide = uUnit * mix(38., 28., wrap) * (.45 + .55 * abs(cos(roll))) * smoothstep(1.08, .55, u * wrap); vec2 p = on + n * (core * wide + uUnit * 5. * sin(uT * 1.7 + aB.w * 40.)); float e = smoothstep(0., .115, a); p = mix(from, p, e * e * (3. - 2. * e));
  float size = uUnit * mix(3.5, 7.8, aB.y * aB.y) * (falls ? 1. : smoothstep(0., .02, uP - aB.x)) * step(u, .999), depth = sin(roll) * sign(aB.z), tone = aC.w + .9 * depth;
  if (aB.y > 1.) size *= 2.5; // les rares pétales proches
  vec2 g = (p - uGirl.xy) / uGirl.zw; size *= smoothstep(.75, 1.15, length(g)); if (distance(p, uMoon.xy) < uMoon.z) tone = min(tone, 4.6);
  float l = 0.; if (wrap > .5) { l = smoothstep(.0, 1., (u - aC.z) / .075); p = mix(p, uSpot.xy + aC.xy * uSpot.z * .01, l); size *= 1. - smoothstep(.6, 1., l); }
  gSlim = .55; gLong = 1. - .22 * abs(sin(uT * 1.3 + aB.w * 30.)); float ang = mix(2.4 + aB.w * 3., atan(d.y, d.x) + 1.57 + (aB.w - .5) * .9, e) + .30 * sin(uT * 1.9 + aB.w * 50.);
  petal(p, size, ang, uT * mix(1.2, 2.6, aB.w) + aB.w * 40., tone, 1., aB.y > 1. ? .05 : 0.); }`,
    // L'ourlet de la nuit : un ruban de pétales qui coule le long du bord. aA : place, écart, taille, hasard ; aB : ton.
    hem: /* glsl */ `uniform float uP, uFront, uUnit; ${S.EDGE}
void main() { float H = uSize.y, y = fract(aA.x + uP * mix(.55, .75, aA.w)) * 1.3 - .15, s = (edge(y + .01, uP) - edge(y - .01, uP)) / .02; vec2 t = normalize(vec2(s, 1.)), n = vec2(t.y, -t.x); float roll = y * 8. - uP * 9., core = aA.y * aA.y * aA.y * .6 + aA.y * .4;
  vec2 p = vec2(uFront + H * edge(y, uP), H * y) + n * (core * uUnit * 40. * (.4 + .6 * abs(cos(roll))) + uUnit * (7. + 4. * sin(uT * 1.6 + aA.w * 40.)));
  gSlim = .55; gLong = 1. - .22 * abs(sin(uT * 1.2 + aA.w * 30.)); petal(p, uUnit * mix(3., 7., aA.z * aA.z), atan(t.y, t.x) + 1.57 + (aA.w - .5) * .9 + .3 * sin(uT * 1.8 + aA.w * 50.), uT * mix(1.2, 2.6, aA.w) + aA.w * 40., aB.x + .9 * sin(roll) * sign(aA.y), 1., 0.); }`,
  };
  const LIGHT = /* glsl */ `out vec4 o; uniform sampler2D uTex; uniform float uShade;
vec3 light(vec3 c) { c = mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); c = min(c, .975); vec3 A = 2.51 - 2.43 * c, B = .03 - .59 * c; return (-B + sqrt(B * B + 4. * A * .14 * c)) / (2. * A); }
void main() { vec2 u = gl_FragCoord.xy / uRes; vec4 c = texture(uTex, u); c.rgb *= uShade > 1.5 ? .46 : mix(1., mix(.60, 1., smoothstep(.06, .52, u.x)), uShade); o = vec4(light(clamp(c.rgb, 0., 1.)), c.a); }`;

  // Un décor préparé par petits morceaux. ready : avant le premier dessin ; want : à chaque image, et si la taille a changé, l'ancien décor reste le temps de refaire l'autre.
  S.workshop = (build, close) => {
    let has = null, goal = null, go = null, asked = false;
    // « pause » : la carte graphique a de quoi faire, on lui laisse une image entière.
    const run = (steps) => { let done = false; return (ms) => { const end = performance.now() + ms; while (!done && performance.now() < end) { const one = steps.next(); done = one.done; if (one.value === "pause" && ms !== Infinity) break; } return done; }; }, aim = (spec) => { goal = spec; go = run(build(spec)); }, step = (ms) => { if (has !== goal && go(ms)) has = goal; return has === goal; };
    return { ready(ms, spec) { asked = true; if (!goal) aim(spec()); return step(ms); }, want(spec, quiet = false) { if (!goal || !close(spec, goal)) aim(spec); step(has && asked && !quiet ? 5 : Infinity); } };
  };

  S.quill = (G, kinds) => {
    const { gl } = G, later = gl.getExtension("KHR_parallel_shader_compile"), home = gl.getParameter(gl.VERTEX_ARRAY_BINDING), mine = [];
    const program = (v, f) => { const id = gl.createProgram(); for (const [k, t] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(k); gl.shaderSource(s, `#version 300 es\nprecision highp float; precision highp int;\n${t}`); gl.compileShader(s); gl.attachShader(id, s); } gl.linkProgram(id); const item = { id, places: new Map(), ok: false }; mine.push(item); return item; };
    const flower = program(FLOWER_V, FLOWER_F), picture = program(PICTURE_V, PICTURE_F), petals = Object.fromEntries(kinds.map((k) => [k, k === "veil" ? program(VEIL_V, VEIL_F) : program(`${PETAL_V}\n${KINDS[k]}`, PETAL_F)])), final = G.raw(LIGHT), copy = kinds.includes("stream") ? G.raw("uniform sampler2D uTex; out vec4 o; void main() { o = texelFetch(uTex, ivec2(gl_FragCoord.xy), 0); }") : null, before = G.settled;
    G.settled = () => before() && mine.every(({ id }) => !later || gl.getProgramParameter(id, later.COMPLETION_STATUS_KHR));
    let small = null; const tiny2 = () => (small ??= G.target(16, 16));
    let to = null, common = {}, sheet = null, lines = null, tones = null, dyed = "", colour = [0, 0, 0, 0];
    function use(item, uniforms) {
      if (!item.ok) { if (!gl.getProgramParameter(item.id, gl.LINK_STATUS)) throw new Error(gl.getAttachedShaders(item.id).map((one) => gl.getShaderInfoLog(one)).join("\n") || gl.getProgramInfoLog(item.id)); item.ok = true; }
      gl.useProgram(item.id); let unit = 0;
      for (const [name, v] of Object.entries({ uHole: [0, 0, 0, 0], ...common, ...uniforms })) {
        if (!item.places.has(name)) item.places.set(name, gl.getUniformLocation(item.id, name)); const at = item.places.get(name); if (!at) continue;
        if (typeof v === "number") gl.uniform1f(at, v); else if (name === "uTones") gl.uniform3fv(at, v); else if (name === "uFlow") gl.uniform4fv(at, v); else if (Array.isArray(v)) gl[`uniform${v.length}fv`](at, v); else { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v.tex); gl.uniform1i(at, unit++); }
      }
    }
    const paint = (canvas) => { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const p = G.picture(canvas); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); return p; };
    // Une liste d'objets gardée dans la carte ; n nombres de quatre par objet.
    function store(list, n) { const vao = gl.createVertexArray(), buffer = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STATIC_DRAW); for (let i = 0; i < n; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, n * 16, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(home); return { vao, buffer, count: list.length / n / 4 }; }
    const many = (item, set, uniforms) => { if (!set.count) return; use(item, uniforms); gl.bindVertexArray(set.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, set.count); gl.bindVertexArray(home); };
    return {
      paint, store: (list) => store(list, 3), swarm: (list) => store(list, 2),
      drop(...sets) { for (const one of sets) if (one?.vao) { gl.deleteVertexArray(one.vao); gl.deleteBuffer(one.buffer); } else if (one?.fbo) G.free(one); else if (one) gl.deleteTexture(one.tex); },
      // Les couleurs suivent la teinte choisie ; la planche des fleurs aussi.
      dye(tint) { const now = String(tint); if (now === dyed) return; dyed = now; const d = [...tint].slice(0, 3).map((v) => Math.max(v, 0.0004) ** (1 / 2.2)), top = Math.max(...d); colour = [...d.map((v) => 1 - (1 - v / top) * 1.7), tint[3]]; tones = new Float32Array([...SCALE.map((c) => hue(c, tint)), "#fdf6f0", "#b9c6ea", "#7f94cf", "#4a63a4"].flatMap(rgb)); },
      *stock() { if (!sheet) sheet = paint(yield* S.sheet()); },
      // Le premier emploi de chaque dessin coûte cher à la carte : on les essaie un à un, en tout petit.
      *warm(sets, tex) {
        const tries = [() => this.flowers(sets.flowers, {}), () => this.picture(tex, [0, 0, 1, 1]), ...kinds.map((k) => () => this[k === "veil" ? "veils" : "petals"](...(k === "veil" ? [] : [k]), sets[k], { uPaths: lines ?? sheet, uFlow: S.FLOW, uP: 0.6, uFront: 9, uUnit: 1, uSpot: [0, 0, 1], uCam: [0, 0, 1], uMoon: [0, 0, 1, 0], uGirl: [0, 0, 1, 1] }))], tiny = G.target(16, 16), keep = to; to = tiny; this.dye([0, 0, 0, 0]);
        for (const one of tries) { this.begin(16, 16, { uView: [0, 0, 1], uT: 0, uWind: 0 }); one(); gl.disable(gl.BLEND); to = keep; yield "pause"; to = tiny; }
        to = keep; final({ uTex: tiny, uShade: 0 }, tiny2()); yield "pause"; if (copy) copy({ uTex: tiny }, tiny2()); yield "pause"; G.free(tiny); G.free(small); small = null;
      },
      begin(w, h, uniforms, clear = true) { if (to?.w !== w || to.h !== h) { G.free(to); to = G.target(w, h); } common = { uSize: [w, h], uBloom: 9, uGrow: 9, uFade: 1, uMode: 0, uGrid: [1, 1], uLean: [0, 0], uLift: 1, uTurn: 0, uTones: tones, uSheet: sheet, uGust: [0, 1, 0], uPlain: 0, uDye: colour, ...uniforms }; gl.bindFramebuffer(gl.FRAMEBUFFER, to.fbo); gl.viewport(0, 0, w, h); if (clear) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); },
      set(uniforms) { common = { ...common, ...uniforms }; },
      flowers: (set, uniforms) => many(flower, set, uniforms),
      veils(set, uniforms) { use(petals.veil, uniforms); gl.bindVertexArray(set.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2 * FOLD + 2, set.count); gl.bindVertexArray(home); },
      // Les courants, relus à chaque image : list = [x, y, 0, 0] × 128 par ligne.
      paths(list) { const rows = list.length / 512; if (!lines) { lines = { tex: gl.createTexture() }; gl.bindTexture(gl.TEXTURE_2D, lines.tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 128, rows); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); } gl.bindTexture(gl.TEXTURE_2D, lines.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 128, rows, gl.RGBA, gl.FLOAT, list); return lines; },
      petals: (kind, set, uniforms) => many(petals[kind], set, uniforms),
      picture(tex, rect, uniforms) { use(picture, { uTex: tex, uRect: rect, uCase: [0, 0, 1, 1], ...uniforms }); const [a, b] = uniforms?.uGrid ?? [1, 1]; gl.drawArrays(gl.TRIANGLES, 0, 6 * a * b); },
      // La silhouette : pieds en x, y ; open : l'ombrelle, lift : le vent la soulève, 0 à 1.
      girl(tex, [x, y], tall, { open = 1, lift = 1, turn = 0, lean = 0, ...more } = {}) {
        const rect = [x + BOX.x * tall, y - (BOX.y + BOX.h) * tall, BOX.w * tall, BOX.h * tall], grid = [14, 14];
        for (const [cell, mode] of [[S.OPEN(open), 3], [0, 4], [1, 1], [2, 2]]) { use(picture, { uTex: tex, uRect: rect, uCase: [(cell % 5) / 5, Math.floor(cell / 5) / 3, 1 / 5, 1 / 3], uMode: mode === 4 ? 0.9 : mode, uGrid: grid, uLift: lift, uTurn: turn, uLean: [lean, 0], uDye: [0, 0, 0, 0], ...(mode === 4 ? { uWind: 0, uLift: 1 } : {}), ...more }); gl.drawArrays(gl.TRIANGLES, 0, 6 * 14 * 14); }
      },
      // Un dessin plein écran, posé dans la même toile.
      over(run, uniforms) { gl.disable(gl.BLEND); gl.enable(gl.BLEND); run(uniforms, to); gl.bindFramebuffer(gl.FRAMEBUFFER, to.fbo); gl.viewport(0, 0, to.w, to.h); },
      end(shade = 0, out = G.scene) { gl.disable(gl.BLEND); out === G.scene ? final({ uTex: to, uShade: shade }, out) : copy({ uTex: to }, out); },
      get layer() { return to; }, get colour() { return colour; },
    };
  };
})();
