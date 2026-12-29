// Anime : la matière partagée par le cadre, l'arrivée et la bannière. Tout est posé en couleurs d'écran (pose), pour que les teintes peintes soient exactes.
(() => {
  const I42 = globalThis.I42, A = I42.signature.anime = {};
  // Un hasard qui redonne toujours la même suite.
  A.random = (seed) => { let a = seed * 2654435761 >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  // Dessiné « par deux » : douze dessins par seconde.
  A.twos = (t, rate = 12) => Math.floor(t * rate) / rate;

  A.PAINT = /* glsl */ `
// L'inverse de la courbe de cinéma du moteur : une couleur d'écran ressort telle quelle.
vec3 pose(vec3 c) { c = clamp(c, 0., .985); c = mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); vec3 a = 2.51 - 2.43 * c, b = .03 - .59 * c, d = -.14 * c; return (-b + sqrt(max(b * b - 4. * a * d, 0.))) / (2. * a); }
vec3 hex(int h) { return vec3(float(h >> 16), float((h >> 8) & 255), float(h & 255)) / 255.; }
vec3 screen_(vec3 l) { return mix(l * 12.92, 1.055 * pow(max(l, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, l)); }
// L'énergie de la comète, du contour au cœur : 0 encre, 1 bord saturé, 2 corps, 3 clair, 4 cœur. Une couleur choisie la remplace ; un gris reste gris.
vec3 energy(float k) {
  vec3 c = k < .5 ? hex(0x07204f) : k < 1.5 ? hex(0x0f66d6) : k < 2.5 ? hex(0x27bdf2) : k < 3.5 ? hex(0xa6f0ff) : hex(0xfbfff4);
  if (uTint.a > .5) { vec3 t = screen_(uTint.rgb); float top = max(t.r, max(t.g, t.b)), low = min(t.r, min(t.g, t.b)); vec3 v = t / max(top, .02), deep = mix(vec3(luma(v)), v, smoothstep(0., .12, top - low) * .25 + 1.);
    float grey = 1. - smoothstep(0., .25, top - low); // un blanc garde des ombres, sinon le ruban n'a plus de dessin
    c = k < .5 ? deep * .24 : k < 1.5 ? deep * mix(.62, .80, top) * (1. - .42 * grey) : k < 2.5 ? mix(v, vec3(1), .12) * mix(.86, 1., top) * (1. - .22 * grey) : k < 3.5 ? mix(v, vec3(1), .62) : mix(v, vec3(1), .93); }
  return clamp(c, 0., 1.);
}
// L'accent chaud du couchant, éteint quand une couleur est choisie.
vec3 ember() { return mix(hex(0xff8a4a), energy(3.), uTint.a); }
float cut(float at, float x, float soft) { return smoothstep(at - soft, at + soft, x); }
`;
})();
