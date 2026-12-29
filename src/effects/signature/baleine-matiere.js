// Baleine céleste : la matière partagée par le cadre, l'arrivée et la bannière. Couleurs peintes, courbes, trajets.
// Le hasard, la peinture des nuages et les couleurs d'écran exactes (pose, hex, cut) viennent du thème Anime.
(() => {
  const I42 = globalThis.I42, A = I42.signature.anime, B = I42.signature.baleine = {};
  const { clamp } = I42.signature.tools;
  B.SEA = 0.30; // la ligne d’horizon (1 : la hauteur de l’écran)

  B.PAINT = /* glsl */ `${A.PAINT}
// Une couleur choisie teint la peau et l'eau : même valeur, autre teinte. Un gris reste gris.
vec3 dye(vec3 c, float k) {
  if (uTint.a < .5) return c; vec3 t = screen_(uTint.rgb); float top = max(t.r, max(t.g, t.b)), l = pow(luma(c), .85); vec3 v = t / max(top, .02); float lv = luma(v);
  vec3 d = l < lv ? v * (l / max(lv, .05)) : mix(v, vec3(1), (l - lv) / max(1. - lv, .02)); return mix(c, clamp(d, 0., 1.), k);
}
// L'eau dessinée : 0 l'encre, 1 l'ombre, 2 le corps, 3 le clair, 4 l'écume.
vec3 water(float k) { vec3 c = k < .5 ? hex(0x1b1450) : k < 1.5 ? hex(0x2b57b8) : k < 2.5 ? hex(0x35a9dc) : k < 3.5 ? hex(0x9fe6ee) : hex(0xfffaf0); return dye(c, .92); }
// Une étincelle à quatre branches.
float spark(vec2 d, float r) { d = abs(d) / r; return smoothstep(1., .55, pow(d.x, .5) + pow(d.y, .5)) + smoothstep(.17, .09, length(d)); }
`;

  // ---------- Courbes ----------
  // Une courbe douce par des points [x, y], sans dépasser d'un point à l'autre.
  B.curve = (points) => {
    const n = points.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]));
    for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
    return (x) => {
      if (x <= points[0][0]) return points[0][1]; if (x >= points[n - 1][0]) return points[n - 1][1];
      let i = 0; while (x > points[i + 1][0]) i++;
      const w = points[i + 1][0] - points[i][0], k = (x - points[i][0]) / w, a = k * k, b = a * k;
      return (2 * b - 3 * a + 1) * points[i][1] + (b - 2 * a + k) * w * m[i] + (3 * a - 2 * b) * points[i + 1][1] + (b - a) * w * m[i + 1];
    };
  };

  // ---------- Vecteurs ----------
  const V = B.V = {
    add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit: (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  };
  // Un trajet dans l'espace : points [x, y, z, roulis], relus à distance régulière. Au-delà des bouts, il continue tout droit.
  B.path = (points, fine = 26) => {
    const list = [], n = points.length, at = (i) => points[clamp(i, 0, n - 1)];
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < fine; j++) {
      const k = j / fine, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
      list.push(b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * k + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * k * k + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * k ** 3)));
    }
    list.push([...at(n - 1)]);
    const far = [0]; for (let i = 1; i < list.length; i++) far.push(far[i - 1] + Math.hypot(list[i][0] - list[i - 1][0], list[i][1] - list[i - 1][1], list[i][2] - list[i - 1][2]));
    const long = far.at(-1), last = list.length - 1;
    const read = (d) => {
      let a = 0, b = last; while (b - a > 1) { const m = (a + b) >> 1; if (far[m] <= d) a = m; else b = m; }
      const k = (d - far[a]) / Math.max(1e-6, far[b] - far[a]); return list[a].map((v, q) => v + (list[b][q] - v) * k);
    };
    return { long, read };
  };
})();
