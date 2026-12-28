// Signature « Crystal » : la plaque de glace de l'arrivée. Elle est découpée en éclats autour de la photo (cellules de Voronoï), taillés dans
// l'épaisseur ; les fentes courent, puis chaque éclat part avec sa vitesse et sa rotation.
(() => {
  const I42 = globalThis.I42;
  const { seg } = I42.signature.tools;
  const CRACK = 0.12, BURST = 0.33; // parts de l'arrivée

  const VERTEX = /* glsl */ `
in vec3 aSpot, aNormal; in vec4 aPiece, aSpin; in float aEdge;
uniform vec2 uSize; uniform vec3 uSpot; uniform float uFly;
out vec3 vSheet, vNormal, vWorld; out vec4 vPiece; out float vEdge;
mat3 turn(vec3 a, float r) { float c = cos(r), s = sin(r), t = 1. - c; return mat3(t * a.x * a.x + c, t * a.x * a.y + s * a.z, t * a.x * a.z - s * a.y, t * a.x * a.y - s * a.z, t * a.y * a.y + c, t * a.y * a.z + s * a.x, t * a.x * a.z + s * a.y, t * a.y * a.z - s * a.x, t * a.z * a.z + c); }
void main() {
  vec2 from = aPiece.xy - uSpot.xy; float far = length(from), wait = far / 5200., t = max(0., uFly - wait);
  mat3 m = turn(normalize(aSpin.xyz), aSpin.w * t * 1.15);
  vec3 local = m * vec3(aSpot.xy - aPiece.xy, aSpot.z);
  vec2 way = from / max(far, 1.);
  float push = (1. - exp(-t * 2.2)) / 2.2;
  vec3 mid = vec3(aPiece.xy + way * push * (420. + 900. * aPiece.z) * (.55 + 260. / (far + 200.)), push * (260. + 1300. * aPiece.w));
  mid.y -= 900. * t * t;
  vec3 at = mid + local; float zoom = 1100. / max(120., 1100. - at.z);
  vec2 screen = (at.xy - uSize * .5) * zoom + uSize * .5;
  gl_Position = vec4(screen / uSize * 2. - 1., 0., 1.);
  vSheet = aSpot; vNormal = m * aNormal; vWorld = at; vPiece = vec4(aPiece.xy, t, aPiece.w); vEdge = aEdge;
}`;
  const FRAGMENT = /* glsl */ `
in vec3 vSheet, vNormal, vWorld; in vec4 vPiece; in float vEdge; uniform float uFly, uCrack, uFade; uniform vec2 uSize; out vec4 o;
// La glace vue en profondeur : des voiles, des failles et des bulles à plusieurs étages, qui glissent quand l'éclat tourne.
float vein(vec2 q) { vec2 w = vec2(noise(q * .8), noise(q * .8 + 5.)); return pow(1. - abs(fbm(q + w * 1.3) * 2. - 1.), 9.); }
void main() {
  if (vEdge > 1e4 && vPiece.z <= 0.) discard; // tant que la plaque tient, on ne voit pas la tranche
  vec3 n = normalize(vNormal), eye = normalize(vec3((vWorld.xy - uSize * .5) / 1100., -1.)); vec2 q = vSheet.xy / 150.; 
  vec2 bump = vec2(noise(q * .9 + 3.), noise(q * .9 + 9.)) - .5; vec3 m = normalize(n + vec3(bump * .10, 0) + vec3(noise(q * 9.) - .5, noise(q * 9. + 4.) - .5, 0) * .035);
  vec2 lean = eye.xy * 2.2 + n.xy * .9;
  float cloud = fbm(q * .7 + lean * .5), a = vein(q * .55 + lean * .35), b = vein(q * 1.15 + 7. + lean * .8);
  vec3 hue = mix(vec3(.05, .24, .52), uTint.rgb / max(luma(uTint.rgb), .05) * .16, uTint.a), pale = mix(vec3(.55, .82, 1.), uTint.rgb / max(luma(uTint.rgb), .05) * .5 + .3, uTint.a * .7);
  float depth = smoothstep(.24, .82, cloud); vec3 c = hue * mix(.05, .62, depth * depth) + pale * (a * .13 * depth + b * .05);
  for (int i = 0; i < 2; i++) { vec2 g = q * (3.2 + float(i) * 2.4) + lean * (1. + float(i)), id = floor(g); vec2 h = hash2(id + float(i) * 9.); float d = length(fract(g) - .3 - h * .4), z = .05 + .12 * h.x; c += pale * step(.72, h.y) * (smoothstep(z, z - .03, d) * .03 + smoothstep(.018, 0., abs(d - z)) * .12); }
  vec3 r = reflect(eye, m); r.xz = rot(.7 + uT * .22) * r.xz; r.yz = rot(-.2) * r.yz;
  float f = .06 + .94 * pow(1. - clamp(dot(-eye, m), 0., 1.), 5.);
  c = mix(c, studio(r, .12), clamp(f * 1.35, 0., 1.) * mix(.25, 1., smoothstep(0., .12, vPiece.z)));
  if (vEdge > 1e4) c = c * 1.2 + mix(hue * 1.2, pale * .5, noise(q * 6. + vSheet.z * .1)); // la tranche, plus claire
  else {
    // Les fentes courent depuis la photo, puis chaque arête reste vive.
    float far = length(vSheet.xy - uSpot.xy), run = smoothstep(0., 60., uCrack - far * (.8 + .4 * hash(vPiece.xy)));
    c += pale * (smoothstep(1.5, .1, vEdge) * .8 + smoothstep(22., 0., vEdge) * .07 * noise(vSheet.xy * .05)) * run;
  }
  float gone = smoothstep(.62, 1.05, vPiece.z + vPiece.w * .2) , alpha = mix(1., .82, smoothstep(0., .25, vPiece.z)) * (1. - gone) * uFade;
  o = vec4(c * alpha, alpha);
}`;

  // Un éclat : la région de l'écran plus proche de son point que de tous les autres.
  function cell(points, i, box) {
    let shape = box;
    const [x, y] = points[i];
    for (let j = 0; j < points.length && shape.length; j++) {
      if (j === i) continue;
      const nx = points[j][0] - x, ny = points[j][1] - y, d = nx * (x + nx / 2) + ny * (y + ny / 2), next = [];
      shape.forEach((a, k) => {
        const b = shape[(k + 1) % shape.length], u = nx * a[0] + ny * a[1] - d, v = nx * b[0] + ny * b[1] - d;
        if (u <= 0) next.push(a);
        if (u * v < 0) next.push([a[0] + (b[0] - a[0]) * u / (u - v), a[1] + (b[1] - a[1]) * u / (u - v)]);
      });
      shape = next;
    }
    return shape;
  }
  // Une cassure de céramique n'est pas droite : chaque côté est coupé en petits bouts, déplacés selon leur place. Deux voisins bougent donc pareil.
  function jagged(shape, rough) {
    const wave = (a, b) => Math.sin(a * 0.021 + b * 0.013) + 0.7 * Math.sin(b * 0.034 - a * 0.017 + 1.3) + 0.45 * Math.sin(a * 0.083 + b * 0.061 + 2) + 0.3 * Math.sin(b * 0.19 - a * 0.14);
    return shape.flatMap((a, k) => {
      const b = shape[(k + 1) % shape.length], cuts = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 16));
      return Array.from({ length: cuts }, (_, i) => { const px = a[0] + ((b[0] - a[0]) * i) / cuts, py = a[1] + ((b[1] - a[1]) * i) / cuts; return [px + wave(px, py) * rough, py + wave(py + 500, px) * rough]; });
    });
  }
  function shatter(w, h, x, y, { first = 26, step = 1.5, many: most = 8, rough = 0 } = {}) {
    let n = 1;
    const dice = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
    const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)), points = [];
    for (let r = first, ring = 0; r < far + 60; r *= step, ring++) for (let k = 0, many = most + ring * 2; k < many; k++) {
      const a = ((k + (ring % 2) / 2 + (dice() - 0.5) * 0.95) / many) * Math.PI * 2, d = r * (0.72 + dice() * 0.6), at = [x + Math.cos(a) * d, y + Math.sin(a) * d];
      if (at[0] > -90 && at[1] > -90 && at[0] < w + 90 && at[1] < h + 90) points.push(at);
    }
    const box = [[-20, -20], [w + 20, -20], [w + 20, h + 20], [-20, h + 20]], pieces = [];
    points.forEach((_, i) => { const shape = cell(points, i, box); if (shape.length > 2) pieces.push({ shape: rough ? jagged(shape, rough) : shape, lift: dice(), kick: dice(), spin: [dice() - 0.5, dice() - 0.5, (dice() - 0.5) * 0.5, 2.5 + dice() * 5] }); });
    pieces.sort((a, b) => a.lift - b.lift); // ceux qui viennent vers toi sont dessinés en dernier
    const out = { aSpot: [], aNormal: [], aPiece: [], aSpin: [], aEdge: [] };
    for (const { shape, lift, kick, spin } of pieces) {
      const cx = shape.reduce((sum, p) => sum + p[0], 0) / shape.length, cy = shape.reduce((sum, p) => sum + p[1], 0) / shape.length, reach = Math.min(...shape.map((p) => Math.hypot(p[0] - cx, p[1] - cy)));
      const thick = Math.min(16, 5 + reach * 0.12), put = (px, py, pz, nx, ny, nz, edge) => { out.aSpot.push(px, py, pz); out.aNormal.push(nx, ny, nz); out.aPiece.push(cx, cy, kick, lift); out.aSpin.push(...spin); out.aEdge.push(edge); };
      shape.forEach((a, k) => {
        const b = shape[(k + 1) % shape.length], ex = b[0] - a[0], ey = b[1] - a[1], long = Math.hypot(ex, ey) || 1, nx = ey / long, ny = -ex / long, deep = Math.abs((cx - a[0]) * nx + (cy - a[1]) * ny);
        put(cx, cy, thick, 0, 0, 1, deep); put(a[0], a[1], thick, 0, 0, 1, 0); put(b[0], b[1], thick, 0, 0, 1, 0);
        put(cx, cy, -thick, 0, 0, -1, deep); put(b[0], b[1], -thick, 0, 0, -1, 0); put(a[0], a[1], -thick, 0, 0, -1, 0);
        for (const [p, z] of [[a, -thick], [b, -thick], [b, thick], [a, -thick], [b, thick], [a, thick]]) put(p[0], p[1], z, nx, ny, 0, 1e5);
      });
    }
    const sizes = { aSpot: 3, aNormal: 3, aPiece: 4, aSpin: 4, aEdge: 1 };
    return Object.fromEntries(Object.entries(out).map(([name, list]) => [name, [sizes[name], new Float32Array(list)]]));
  }

  I42.signature.shatter = shatter; // le kintsugi casse sa plaque de la même façon
  I42.signature.ice = (G) => {
    let draw = null, sheet = null, key = "";
    draw = G.mesh(VERTEX, FRAGMENT, () => shatter(G.plan.w, G.plan.h, G.plan.spot.x, G.plan.h - G.plan.spot.y));
    return (s) => {
      const { w, h, spot } = G.plan; // la page telle qu'elle est au départ : la netteté peut changer en route, pas les éclats
      const now = `${G.scene.w} ${G.scene.h}`;
      if (now !== key) { G.free(sheet); sheet = G.target(G.scene.w, G.scene.h); key = now; }
      draw({ ...s.base({}), uSpot: [spot.x, h - spot.y, spot.r], uSize: [w, h], uFly: Math.max(0, s.p - BURST) * s.length, uCrack: seg(s.p, CRACK, BURST) ** 1.6 * s.far * 1.5, uFade: 1 }, sheet);
      return sheet;
    };
  };
})();
