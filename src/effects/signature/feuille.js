// Signature « Crumpled paper » : la feuille. Son froissage (de vraies facettes aux arêtes nettes, calculées une fois) et la lumière qui
// rase ses plis. Partagé par le cadre, l'arrivée (papier.js) et la bannière (papier-banniere.js).
(() => {
  const I42 = globalThis.I42;
  // Le relief : à chaque échelle, le plus bas de plusieurs plans penchés au hasard. Deux plans se coupent toujours en ligne droite : un pli.
  const RELIEF = /* glsl */ `
float plane(vec2 p, float seed) { vec2 i = floor(p); float low = 1e9;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 c = i + vec2(x, y), h = hash2(c + seed), g = hash2(c + seed + 41.3) - .5, d = p - c - h;
    low = min(low, dot(d, d) + dot(g, d) * 2.4 + hash(c + seed + 7.7) * .55); }
  return low; }
float crumple(vec2 p) {
  p += (vec2(noise(p * 1.1), noise(p * 1.1 + 9.)) - .5) * .16;
  float h = 0., a = 1.;
  // Un creux moins une bosse : les courbures s'annulent, il ne reste que des facettes plates.
  for (int i = 0; i < 4; i++) { float s = float(i) * 19.; h += a * (plane(p, s) - plane(TURN * p + 5.1, s + 60.)); p = TURN * p * 1.93 + 3.1; a *= .36; }
  return h; }
`;
  // Le relief, puis sa pente, sa hauteur et ses arêtes (rg, b, a), en deux dessins faits une seule fois.
  const HEIGHT = /* glsl */ `${RELIEF} uniform vec4 uZone; out vec4 o; void main() { o = vec4(crumple(uZone.xy + gl_FragCoord.xy / uRes * uZone.zw), 0, 0, 1); }`;
  const SLOPE = /* glsl */ `uniform sampler2D uFrom; uniform vec4 uZone; out vec4 o;
float at(ivec2 q) { return texelFetch(uFrom, clamp(q, ivec2(0), ivec2(uRes) - 1), 0).r; }
void main() { ivec2 q = ivec2(gl_FragCoord.xy); vec2 cell = uZone.zw / uRes; float h = at(q), l = at(q - ivec2(1, 0)), r = at(q + ivec2(1, 0)), d = at(q - ivec2(0, 1)), u = at(q + ivec2(0, 1));
  float wide = at(q + ivec2(3, 0)) + at(q - ivec2(3, 0)) + at(q + ivec2(0, 3)) + at(q - ivec2(0, 3)) - 4. * h;
  o = vec4((r - l) / (2. * cell.x), (u - d) / (2. * cell.y), h, wide / (9. * cell.x)); }`;
  // La lumière : une lampe rasante, un ciel doux, et un peu de jour qui traverse la feuille.
  const LIGHT = /* glsl */ `
vec3 lamp(vec2 look) { return normalize(vec3(-.62 + look.x * .8, .60 + look.y * .7, .62)); }
vec3 paper(vec3 n, vec3 skin, vec3 sun, float open_) {
  float d = dot(n, sun), lit = smoothstep(-.12, 1., d); lit *= mix(.72, 1., smoothstep(0., .5, d));
  vec3 sky = mix(vec3(.10, .115, .145), vec3(.30, .33, .39), n.y * .5 + .5) * (.55 + .45 * n.z);
  vec3 h = normalize(sun + vec3(0, 0, 1)); float sheen = pow(max(dot(n, h), 0.), 18.) * .07;
  return skin * (vec3(1.00, .92, .80) * lit * mix(.45, 1., open_) + sky * open_ + vec3(.10, .07, .045) * (1. - lit) * open_) + sheen * lit * (.15 + skin * 1.1); }
float grain(vec2 q) { return (noise(q * vec2(46., 60.)) - .5) * .5 + (noise(q * vec2(150., 120.)) - .5) * .5; } // les fibres
`;
  // Rend la texture du froissage sur une zone de la feuille : [x, y, largeur, hauteur], en unités de pli.
  function sheet(G) {
    const [height, slope] = [G.raw(HEIGHT), G.raw(SLOPE)];
    return (w, h, zone) => {
      const [from, to] = [G.target(w, h, { near: true }), G.target(w, h)];
      height({ uZone: zone }, from);
      slope({ uFrom: from, uZone: zone }, to);
      G.free(from);
      return to;
    };
  }
  I42.signature.paper = { LIGHT, sheet };
})();
