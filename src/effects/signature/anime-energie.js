// Anime : l'énergie de la comète, dessinée comme un effet d'animation. Des lames effilées, cinq aplats l'un sur l'autre : le trait d'encre, le bord saturé,
// le corps, le clair, le cœur. Les formes sont redessinées douze fois par seconde ; le mouvement d'ensemble, lui, glisse sans à-coup.
// Deux trajets : le tour de la photo (cadre), ou une ligne dans le ciel (la comète).
(() => {
  const I42 = globalThis.I42, A = I42.signature.anime;
  const SEG = 22, KINDS = [[0, 4], [1, 46], [2, 11], [3, 44], [4, 12], [5, 16], [6, 26]]; // sorte, nombre : ruban, langues, épines de la tête, étincelles, éclats en étoile, débris, entailles
  const VERTEX = () => /* glsl */ `in vec4 aA; in vec2 aB; uniform vec2 uRes; uniform vec3 uSpot; uniform vec4 uWay; uniform float uT, uDraw, uShow, uRing, uRich, uSpin; flat out vec3 vLook; out vec2 vAt; out float vU;
const float TAU = 6.2831853;
float h1(float n) { return fract(sin(n * 127.1 + 3.7) * 43758.5453); }
float wob(float x, float n) { return sin(x * 3.1 + n) * .55 + sin(x * 7.3 - n * 1.7) * .30 + sin(x * 13.7 + n * 2.9) * .15; }
// La place d'un point : s, la distance derrière la tête ; n, l'écart de côté (vers l'extérieur). En rayons de photo.
const float LONG = 6.1;
// Du côté des textes (à droite du cadre), rien ne s'écarte du ruban.
float calm(float s) { if (uRing < .5) return 1.; float a = uWay.x - s / 1.10 + uSpin; return smoothstep(.80, .15, cos(a) - .15 * sin(a)); }
float bulk(float s) { return (.158 * pow(max(0., 1. - s / (LONG * uShow)), .75) + .012) * smoothstep(-.10, .34, s); }
vec2 way(float s, float n) {
  if (uRing > .5) { float free_ = calm(s); if (n > .10) n = .10 + (n - .10) * mix(.30, 1., free_); float out_ = .30 * exp(-max(s, 0.) * 2.1) + .02 * sin(s * 1.9 + uT * .7), r = 1.112 + out_ + n + .028 * smoothstep(3.5, 0., s); r = 1. + (r - 1.) * mix(.78, 1., free_); float a = uWay.x - s / 1.10 * (1. - .12 * exp(-max(s, 0.) * 2.)) + uSpin; return vec2(cos(a), sin(a)) * r; }
  vec2 d = normalize(uWay.xy), e = vec2(-d.y, d.x); return -d * s * uWay.z + e * (n * (1. + .10 * s) + .030 * s * s * .25);
}
void main() {
  float u = aA.x, side = aA.y, layer = aA.z, id = aA.w, kind = aB.x, f = floor(uDraw + .5), seed = id * 7.31, w = 0., s = 0., n = 0., ink = .017, warm = 0.; vec2 p; vec2 q;
  float reach = LONG * uShow, thin = layer < .5 ? 1. : layer < 1.5 ? 1. : layer < 2.5 ? .72 : layer < 3.5 ? .30 : .115, lift = layer < 2.5 ? 0. : layer < 3.5 ? .22 : .30; // le clair se tient vers l'extérieur
  if (kind < .5) { // le ruban : quatre brins qui se croisent
    s = u * reach * (id < .5 ? 1. : .92 - .17 * id); float b = bulk(s) * (id < .5 ? 1. : .42), k = min(s * 1.3, 1.); n = id < .5 ? 0. : (id < 1.5 ? .85 : id < 2.5 ? -.55 : .25) * bulk(s) * sin(s * (1.5 + id * .55) - uT * (1.7 + id * .4) + id * 2.); n += .018 * k * wob(s - uT * 2.4, f * 1.7 + id);
    w = b * (1. + .30 * wob(s * 1.7 - uT * 4., f * 2.3 + id * 3.) * k) * smoothstep(1., .90, u); lift *= b * 1.2;
  } else if (kind < 1.5) { // une langue : elle naît dans le ruban, file en arrière et se recourbe au dehors
    float ph = fract(uT * (.20 + .13 * h1(seed)) + h1(seed + 1.)), g = floor(uT * (.20 + .13 * h1(seed)) + h1(seed + 1.)), r1 = h1(seed + g * 3.1), r2 = h1(seed + g * 5.7), l = mix(.45, 1.05, r1) * mix(1., .55, ph), dirs = r2 < .72 ? 1. : -.42; float s0 = ph * reach * .86;
    s = s0 + (u - .15) * l; n = dirs * (bulk(s0) * .55 + (.13 + .30 * r1 * r1) * pow(u, 1.9) * (1. - .55 * ph) - .10 * pow(u, 4.) * r2) + .012 * wob(s * 2., f + seed); if (dirs < 0.) n = max(n, -.105);
    w = .060 * (.55 + .7 * r2) * pow(sin(3.1416 * pow(clamp(u, 0., 1.), .55)), 1.2) * smoothstep(0., .08, ph) * smoothstep(1., .72, ph); lift = 0.; ink = .013; warm = step(.86, h1(seed + g)); if (layer > 2.5) w *= step(.45, h1(seed + g * 1.3)) * .8;
    if (s0 + .85 * l > reach) w = 0.;
  } else if (kind < 2.5) { // la tête : des épines qui partent vers l'arrière, une pointe en avant
    float a = id < .5 ? 0. : (id - 5.5) * .30 + (h1(f + seed) - .5) * .16, l = id < .5 ? .34 : (.62 + .50 * h1(f * 1.3 + seed)) * (1. - abs(id - 5.5) * .055); s = id < .5 ? .16 - u * l : u * l * cos(a) - .04; n = id < .5 ? 0. : u * l * sin(a) * .62;
    w = (id < .5 ? .125 : .058) * pow(1. - u, .72) * smoothstep(-.02, .10, u + .06); lift = 0.;
  } else if (kind < 3.5) { // une étincelle : un trait étiré, lâché par le ruban
    float v = .45 + .5 * h1(seed), ph = fract(uT * v + h1(seed + 1.)), g = floor(uT * v + h1(seed + 1.)), r1 = h1(seed + g * 3.3), r2 = h1(seed + g * 6.1); float s0 = r1 * reach * .8 + ph * .7, l = .05 + .15 * r2 * (1. - ph);
    s = s0 + u * l; n = bulk(s0) + (.05 + .34 * r2) * (1. - pow(1. - ph, 2.)) + u * l * .35; w = .0105 * sin(3.1416 * pow(u, .7)) * (1. - ph * ph) * (.6 + r2); ink = .006; lift = 0.; warm = step(.62, r2); if (id > 43. * uRich || calm(s0) < .6) w = 0.;
  } else if (kind > 5.5) { // une entaille : un trait du bord, posé dans le corps, qui donne le sens du courant
    float v = .30 + .22 * h1(seed), ph = fract(uT * v + h1(seed + 1.)), g = floor(uT * v + h1(seed + 1.)), r1 = h1(seed + g * 3.3), r2 = h1(seed + g * 6.1), s0 = ph * reach * .8 + .12; s = s0 + u * (.35 + .55 * r1); n = bulk(s0) * (r2 * 1.5 - .85) + .03 * u * (r2 - .3); w = .0115 * (.5 + r1) * sin(3.1416 * pow(u, .6)) * smoothstep(0., .1, ph) * smoothstep(1., .8, ph) * step(s0 + .9, reach); lift = 0.; ink = 0.; thin = 1.; kind = 3.;
  } else if (kind < 4.5) { // un éclat en étoile : deux lames croisées
    float two = mod(id, 2.), star = floor(id * .5), g = floor(uT * (.9 + .3 * h1(star)) + h1(star + 3.)), ph = fract(uT * (.9 + .3 * h1(star)) + h1(star + 3.)), r1 = h1(star * 3. + g * 2.7), r2 = h1(star * 5. + g * 1.9), big = (.05 + .10 * r2) * sin(3.1416 * sqrt(ph)); p = way(star < .5 ? .02 : r1 * reach * .75, star < .5 ? .0 : bulk(r1 * reach) + .06 + .25 * r2); if (star < .5) big = .36 + .05 * h1(f);
    vec2 d = two < .5 ? vec2(0, 1) : vec2(.62, 0); d = mat2(.985, .174, -.174, .985) * d; vec2 e = normalize(vec2(-d.y, d.x)); p += d * big * (u * 2. - 1.); w = big * .085 * pow(1. - abs(u * 2. - 1.), 1.6); if (layer < .5) w = 0.; else if (layer < 1.5) w *= 1.5; p += e * side * w; q = p; kind = 9.;
  } else { // un débris de la comète : une pierre taillée, sombre, bordée de lumière
    float v = .10 + .10 * h1(seed), ph = fract(uT * v + h1(seed + 1.)), g = floor(uT * v + h1(seed + 1.)), r1 = h1(seed + g * 2.3), r2 = h1(seed + g * 4.9), size = (.034 + .075 * r2 * r2) * sin(3.1416 * pow(ph, .6)); vec2 c = way(.12 + ph * (1.4 + 2.2 * r1), bulk(ph * 2.) + .10 + .26 * r2 * (.4 + ph)); if (calm(.12 + ph * (1.4 + 2.2 * r1)) < .35) size *= .45; float turn = uT * (r1 - .5) * 3. + seed;
    float a = -(floor(u * 6. + .001) / 6.) * TAU; vec2 d = vec2(cos(a), sin(a) * .62) * (.72 + .5 * h1(seed + floor(mod(u * 6. + .001, 6.)))); d = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * d; float k = layer < .5 ? 1.28 : layer < 1.5 ? 1. : layer < 2.5 ? .80 : 0.; p = c + d * size * k * (side > 0. ? 1. : 0.) + (layer > 1.5 && layer < 2.5 ? size * vec2(-.12, -.14) : vec2(0)); kind = 5.; w = 0.; q = p;
  }
  if (kind < 4.5) { if (layer < .5) w += ink * step(.0015, w) * smoothstep(0., .05, u) * smoothstep(1., .86, u); w *= thin; n += lift; n = uRing > .5 ? max(n, -.155 + w * .8) : n; vec2 a = way(s - .012, n), b = way(s + .012, n); vec2 d = normalize(b - a + 1e-5); p = way(s, n) + vec2(-d.y, d.x) * side * w * (kind > 1.5 && kind < 2.5 && id < .5 ? -1. : 1.); }
  vLook = vec3(layer, warm, kind); vAt = p; vU = u; gl_Position = vec4((uSpot.xy + p * uSpot.z) / uRes * 2. - 1., 0., 1.);
}`;
  const FRAGMENT = () => /* glsl */ `${A.PAINT} flat in vec3 vLook; in vec2 vAt; in float vU; uniform float uRing, uFade; out vec4 o;
void main() { float k = vLook.x; vec3 c = energy(k); float shine = k > 3.5 ? 1.25 : 1.; if (vLook.y > .5 && k > .5) c = k < 1.5 ? mix(ember() * vec3(.92, .55, .45), energy(1.), uTint.a) : k < 2.5 ? ember() : mix(ember(), mix(vec3(1., .96, .82), energy(4.), uTint.a), k < 3.5 ? .55 : .9);
  if (vLook.z > 4.5 && vLook.z < 6.) c = k < .5 ? energy(0.) * .6 : k < 1.5 ? energy(3.) : energy(0.) + hex(0x101828);
  float a = uFade; if (uRing > .5) a *= smoothstep(.962, .974, length(vAt)); o = vec4(pose(c) * shine, 1.) * a; }`;
  A.energy = (G) => {
    const draw = G.mesh(VERTEX(), FRAGMENT(), () => {
      const a = [], b = [];
      const strip = (kind, id, layer, n) => { for (let i = 0; i < n; i++) for (const [k, side] of [[0, -1], [1, -1], [0, 1], [0, 1], [1, -1], [1, 1]]) { a.push((i + k) / n, side, layer, id); b.push(kind, 0); } };
      // Tout le ruban d'abord, aplat par aplat : les formes se fondent en une seule. Les débris derrière, les étoiles devant.
      const [ribbon, tongue, head, spark, star, rock, notch] = KINDS;
      for (const [kind, n] of [rock]) for (let id = 0; id < n; id++) for (let l = 0; l < 3; l++) strip(kind, id, l, 6);
      for (let l = 0; l < 5; l++) { for (const [kind, n] of [ribbon, tongue, head]) for (let id = 0; id < n; id++) strip(kind, id, l, kind === 0 ? 170 : SEG); if (l === 2) for (let id = 0; id < notch[1]; id++) strip(notch[0], id, 1, 14); }
      for (const [kind, n] of [spark, star]) for (let id = 0; id < n; id++) for (let l = 0; l < 5; l++) strip(kind, id, l, 8);
      return { aA: [4, new Float32Array(a)], aB: [2, new Float32Array(b)] };
    });
    // way : [angle de la tête] pour le cadre, ou [dx, dy, longueur] pour la comète.
    return (s, { spot, way, ring = 0, show = 1, rich = 1, fade = 1, spin = 0 }, to) => draw({ ...s.base({}, spot), uWay: [...way, 0, 0, 0, 0].slice(0, 4), uRing: ring, uDraw: Math.floor(s.t * 12) % 997, uShow: show, uRich: rich, uFade: fade, uSpin: spin }, to);
  };
  A.HEAD = 1.32; // l'angle où se tient la tête, sur le cadre
})();
