// Anime : le ciel peint. Un nuage est un amas de milliers de boules éclairées ; des coups de pinceau en relèvent le relief, un par un, et gardent
// chacun une seule direction. La lumière est posée ensuite, en paliers : elle peut donc bouger sans que la peinture soit refaite.
(() => {
  const I42 = globalThis.I42, A = I42.signature.anime;

  // ---------- Les volumes ----------
  // Une tour de cumulonimbus : [x, bas, haut, largeur, force de l'enclume, penché]. Des boules en portent d'autres, de plus en plus petites, vers l'extérieur.
  function pile(list, seed) {
    const R = A.random(seed), out = [];
    const grow = (x, y, z, r, mx, my, depth, least) => {
      out.push([x, y, z, r, mx, my]);
      if (depth <= 0 || r < least) return;
      const n = depth > 2 ? 7 : depth > 1 ? 7 : 5;
      for (let i = 0; i < n; i++) {
        const a = R() * 6.283, up = R() * 0.9 - 0.15, c = Math.sqrt(1 - Math.min(1, up * up)), dx = Math.cos(a) * c, dy = Math.sin(a) * c * 0.9 + 0.28, dz = up, k = 0.36 + R() * 0.30, far = 0.74 + R() * 0.14;
        const l = Math.hypot(dx, dy, dz);
        grow(x + dx / l * r * far, y + dy / l * r * far, z + dz / l * r * far, r * k, mx * 0.62 + dx / l * 0.38, my * 0.62 + dy / l * 0.38, depth - 1, least);
      }
    };
    for (const { x, low, high, wide, anvil = 0, lean = 0, n = 14, z = 0, detail = 3, least = 0.008 } of list) {
      const tall = high - low;
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n, belly = 0.55 + 0.45 * Math.sin(k * 7.3 + seed + x * 9), round = Math.sqrt(1 - (2 * Math.max(k, 0.5) - 1) ** 2.4 * 0.75), w = wide * (0.62 + 0.38 * belly) * (1.12 - 0.42 * k) * round;
        const side = (i % 3 - 1) * 0.62 + (R() - 0.5) * 0.5, r = Math.max(wide * 0.17, w * (0.42 + R() * 0.24));
        grow(x + lean * k * tall + side * w, low + k * tall - r * 0.55, z + (R() - 0.5) * wide * 0.5, r, side * 0.9, k * 1.1 - 0.42, detail, least);
      }
      if (anvil) for (let i = 0; i < 22; i++) { const k = i / 21, dir = k * 2 - 1, r = wide * (0.13 + 0.17 * (1 - Math.abs(dir)) + R() * 0.05); grow(x + lean * tall + dir * anvil, high - r * 0.7 - Math.abs(dir) ** 2 * tall * 0.05 + R() * r * 0.5, z - 0.05, r, dir * 0.6, 0.55, detail - 1, least); }
    }
    return out;
  }
  // Les grands cumulonimbus de la scène : quelques dômes énormes, [x, y, rayon, avancée]. Les petites boules ne festonnent que leur contour ;
  // toutes gardent l'orientation de leur dôme, qui prend donc la lumière d'un seul tenant.
  function domes(list, seed) {
    const R = A.random(seed), out = [];
    for (const [x, y, r, z = 0] of list) {
      out.push([x, y, z, r, 0, 0]);
      for (let i = 0; i < 15; i++) {
        const a = (i + R() * 0.8) / 15 * 6.283, up = R() * 0.62, c = Math.sqrt(1 - up * up), d = [Math.cos(a) * c, Math.sin(a) * c, up], k = r * (0.20 + R() * 0.24), f = 0.92; out.push([x + d[0] * r * f, y + d[1] * r * f, z + d[2] * r * f, k, d[0] * 0.94, d[1] * 0.94]);
        for (let j = 0; j < 6; j++) { const b = a + (R() - 0.5) * 3.2, e = [Math.cos(b), Math.sin(b)]; out.push([x + d[0] * r * f + e[0] * k * 0.86, y + d[1] * r * f + e[1] * k * 0.86, z + d[2] * r * f + k * 0.2, k * (0.32 + R() * 0.30), d[0] * 0.72 + e[0] * 0.24, d[1] * 0.72 + e[1] * 0.24]); }
      }
    }
    return out;
  }
  const BALL_V = `in vec4 aBall; in vec2 aLean; uniform vec4 uBox; out vec2 vQ, vP; flat out vec4 vBall; flat out vec2 vLean;
void main() { int i = gl_VertexID % 6; vec2 c = vec2(i == 1 || i == 2 || i == 4 ? 1. : -1., i == 2 || i == 4 || i == 5 ? 1. : -1.) * 1.25; vQ = c; vBall = aBall; vLean = aLean; vP = aBall.xy + c * aBall.w; vec2 u = (vP - uBox.xy) / uBox.zw * 2. - 1.; gl_Position = vec4(u, 0., 1.); }`;
  const BALL_F = `in vec2 vQ, vP; flat in vec4 vBall; flat in vec2 vLean; uniform float uDome; out vec4 o;
void main() { float own = step(dot(vLean, vLean), 1e-6), wild = mix(1., mix(.62, .10, own), uDome); vec2 q = vQ + wild * (vec2(noise(vP * 90. + vBall.xy * 40.), noise(vP * 90. + 7. + vBall.xy * 40.)) - .5) * .20 + wild * (vec2(noise(vP * 34.), noise(vP * 34. + 9.)) - .5) * .16; float d = dot(q, q); if (d > 1.) discard;
  float z = sqrt(1. - d); vec3 n = normalize(vec3(q, z) * .86 + vec3(vLean, .20) * .86); if (uDome > .5) n = own > .5 ? vec3(q, z) : normalize(vec3(q, z) * .62 + vec3(vLean, sqrt(max(0., 1. - dot(vLean, vLean))))); gl_FragDepth = clamp(.5 - (vBall.z + z * vBall.w) * .55, 0., 1.); o = vec4(n.xy, mix(smoothstep(.0, .75, z), .72 + .28 * smoothstep(0., .5, z), uDome), 1.); }`;

  // ---------- Les coups de pinceau ----------
  // Trois passes, de la brosse large au pinceau fin ; le fin ne sert qu'aux endroits où le relief change.
  const LEVELS = [[17, 1.9, 0], [9.5, 1.5, 0], [5.2, 1.45, 1]];
  const STROKE_V = `uniform sampler2D uForm; uniform vec2 uRes; uniform float uSky, uFine, uDome; out vec2 vC; flat out vec4 vV; flat out float vN;
float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
void main() { int id = gl_VertexID / 6, c = gl_VertexID % 6, start = 0; vec2 cells = vec2(1); vec3 L = vec3(0);
  vec3 S[3] = vec3[3](${LEVELS.map((l) => `vec3(${l.map((n) => n.toFixed(2)).join()})`).join()});
  for (int i = 0; i < 3; i++) { cells = floor(uRes / (S[i].x * uFine)) + 2.; int n = int(cells.x * cells.y); L = S[i] * vec3(uFine, 1., 1.); if (id < start + n) break; start += n; if (i == 2) { gl_Position = vec4(2.); return; } }
  int k = id - start; float f = float(k) + L.x * 1000.; vec2 at = (vec2(float(k % int(cells.x)), float(k / int(cells.x))) + vec2(h1(f), h1(f + .37)) * 1.1 - .55) * L.x, uv = at / uRes;
  vec4 v = texture(uForm, uv); vec2 dir = vec2(1, 0); float wide = L.x * (.62 + .5 * h1(f + .71));
  if (uSky > .5) { if (L.z > .5) { gl_Position = vec4(2.); return; } dir = normalize(vec2(1., (h1(f + .2) - .5) * .34)); v = vec4((h1(f + .5) - .5), h1(f + .9), 0., 1.); wide *= 1.25; }
  else { if (v.a < .5) { gl_Position = vec4(2.); return; }
    vec2 e = vec2(L.x * .9, 0) / uRes; vec4 a = texture(uForm, uv + e), b = texture(uForm, uv - e), d = texture(uForm, uv + e.yx * vec2(0, uRes.x / uRes.y)), g = texture(uForm, uv - e.yx * vec2(0, uRes.x / uRes.y)); float change = length(a.xyz - b.xyz) + length(d.xyz - g.xyz);
    if (L.z > .5 && change < .34) { gl_Position = vec4(2.); return; }
    dir = normalize(vec2(-v.y, v.x) + vec2(.12, .02) + (vec2(h1(f + .3), h1(f + .4)) - .5) * .5); v.xy += (vec2(h1(f + .6), h1(f + .8)) - .5) * mix(.09, .035, uDome); }
  vec2 q = vec2(c == 1 || c == 2 || c == 4 ? 1. : -1., c == 2 || c == 4 || c == 5 ? 1. : -1.); vC = q; vV = v; vN = f; vec2 p = at + dir * q.x * wide * L.y * (uSky > .5 ? 2.6 : 1.) + vec2(-dir.y, dir.x) * q.y * wide; gl_Position = vec4(p / uRes * 2. - 1., 0., 1.); }`;
  const STROKE_F = `in vec2 vC; flat in vec4 vV; flat in float vN; uniform float uSky; out vec4 o;
void main() { float hair = noise(vec2(vC.y * 7. + vN, vC.x * 1.3)), end = abs(vC.x) + .34 * hair, side = abs(vC.y) + .22 * noise(vec2(vC.x * 3., vN)); float a = smoothstep(1., .80, end) * smoothstep(1., .72, side) * mix(1., .55 + .45 * hair, uSky > .5 ? .9 : .35); o = vec4(vV.xyz + (hair - .5) * vec3(.05, .05, .10), 1.) * a; }`;

  const quads = (n) => new Float32Array(n * 6);
  // Peint une couche : box = [x, y, largeur, hauteur] de la scène (1 = la hauteur de l'écran), taille en pixels.
  A.painter = (G, fine = 1) => {
    let balls = [];
    const form = G.mesh(BALL_V, BALL_F, () => {
      const a = new Float32Array(balls.length * 24), b = new Float32Array(balls.length * 12);
      balls.forEach((o, i) => { for (let k = 0; k < 6; k++) { a.set(o.slice(0, 4), (i * 6 + k) * 4); b.set(o.slice(4), (i * 6 + k) * 2); } });
      return { aBall: [4, a], aLean: [2, b] };
    }, { solid: true });
    let count = 0;
    const brush = G.mesh(STROKE_V, STROKE_F, () => ({ aVoid: [1, quads(count)] }));
    const need = (w, h) => LEVELS.reduce((n, [s]) => n + (Math.floor(w / (s * fine)) + 2) * (Math.floor(h / (s * fine)) + 2), 0);
    const to = (w, h, uForm, uSky, uDome = 0) => { const n = need(w, h); if (n > count) { count = n; brush.refill(); } const t = G.target(w, h); brush({ uForm, uSky, uFine: fine, uDome }, t); return t; };
    let blank = null;
    return {
      cloud(list, seed, box, w, h) { const big = Array.isArray(list[0]) ? 1 : 0; balls = (big ? domes : pile)(list, seed); form.refill(); const f = G.target(w, h); form({ uBox: box, uDome: big }, f); const t = to(w, h, f, 0, big); G.free(f); return t; },
      done() { balls = [[0, 0, 0, .1, 0, 0]]; form.refill(); const t = G.target(4, 4); form({ uBox: [0, 0, 1, 1] }, t); count = need(4, 4); brush.refill(); brush({ uForm: t, uSky: 0 }, t); G.free(t); }, // rend la mémoire des grandes toiles
      sky(w, h) { blank ??= G.target(4, 4); return to(w, h, blank, 1); },
    };
  };

  // ---------- La lumière ----------
  A.SKY = /* glsl */ `
uniform vec4 uComet;         // la comète : place dans la scène (x, y), distance devant les nuages, force
uniform vec3 uSun;           // d'où vient le couchant (x, y) et sa force
// Le ciel du soir, de l'horizon (0) au zénith (1) ; pas un dégradé lisse : chaque touche décroche un peu.
vec3 dusk(float y) {
  vec3 c = mix(hex(0x3c4a6e), hex(0x8d819a), smoothstep(.03, .17, y)); c = mix(c, hex(0xe8c3ac), smoothstep(.14, .29, y)); c = mix(c, hex(0xa9b7b6), smoothstep(.27, .41, y));
  c = mix(c, hex(0x3f7893), smoothstep(.38, .57, y)); c = mix(c, hex(0x173f6c), smoothstep(.52, .76, y)); return mix(c, hex(0x0a1a3c), smoothstep(.70, 1.04, y));
}
// Un nuage : ombre, demi-teinte, lumière, arête. d : son éloignement (0 près, 1 à l'horizon).
vec4 cumulus(sampler2D tex, vec2 uv, vec2 sp, float base, float d) {
  vec4 b = texture(tex, uv); if (b.a < .02 || uv.x < 0. || uv.x > 1.) return vec4(0); vec3 v = b.xyz / b.a; vec3 n = vec3(v.xy, sqrt(max(0., 1. - dot(v.xy, v.xy)))); float crease = v.z;
  // Le soleil est bas, à droite, hors du cadre : il prend les sommets et un flanc ; l'autre reste bleu-violet. L'orange n'est qu'un fil, au bord.
  float k = dot(n, normalize(vec3(.62, .58, .30))) + (crease - .9) * .22, up = n.y * .5 + .5, fog = smoothstep(base + .46, base + .04, sp.y);
  vec3 dark = mix(hex(0x222c56), hex(0x3d4a79), up), half_ = hex(0x75749c), light = hex(0xe9bda9), top = hex(0xffeed3);
  vec3 c = mix(dark, mix(dark, half_, .55), cut(.02, k, .09)); c = mix(c, half_, cut(.24, k, .03)); c = mix(c, light, cut(.42, k, .018) * uSun.z); c = mix(c, top, cut(.70, k, .016) * uSun.z);
  c = mix(c, hex(0xf79a62), (1. - smoothstep(.2, .6, texture(tex, uv + vec2(.0052, .0058) / uBox.zw).a)) * cut(.36, k, .03) * uSun.z * .9);
  c = mix(c, mix(hex(0x5f6d90), hex(0xb7a5ab), smoothstep(.12, .5, sp.y)), d * .52); c = mix(c, hex(0x36456a), fog * mix(.80, .70, d)); // au pied, une brume froide
  c = pose(c);
  if (uComet.w > .001) { vec3 q = vec3(uComet.xy - sp, uComet.z); float far = length(q), l = dot(n, q / far), fall = uComet.w / (1. + far * far * 11.), e = (l * .85 + crease * .30) * fall;
    vec3 cold = mix(c * vec3(.42, .62, .95), pose(energy(1.) * .55), .42); cold = mix(cold, pose(mix(energy(1.), energy(3.), .16) * .86), cut(.26, e, .02) * .8); cold = mix(cold, pose(mix(energy(2.), energy(1.), .25) * .94), cut(.42, e, .016)); cold = mix(cold, pose(energy(3.) * .97), cut(.66, e, .012)); c = mix(c, cold, cut(.12, e, .035)); }
  float a = smoothstep(.35, .62, b.a) * smoothstep(base - .02, base + .11, sp.y);
  return vec4(c, 1.) * a;
}
// Un décor dessiné en masques : rouge, la demi-teinte ; vert, la lumière du couchant ; bleu, les faces que la comète éclaire. d : la brume.
vec4 paper(sampler2D tex, vec2 uv, vec2 sp, float d) {
  vec4 t = texture(tex, uv); if (t.a < .004 || uv.x < 0. || uv.x > 1. || uv.y > 1. || uv.y < 0.) return vec4(0);
  vec3 c = mix(mix(hex(0x070d1f), hex(0x3c5570), t.r), mix(dusk(.10), hex(0x4f6c86), .74), d); float far = length(uComet.xy - sp), k = uComet.w / (1. + far * far * 5.);
  c = mix(c, mix(hex(0xff9d55), hex(0xffdf9e), smoothstep(.55, 1., t.g)), smoothstep(.12, .5, t.g) * mix(.92, .55, d) * uSun.z);
  c = mix(c, energy(2.5), clamp(smoothstep(.1, .6, t.b) * k * 1.6, 0., .95)); c = mix(c, energy(1.), clamp(k * .16, 0., .3)); return vec4(pose(c), 1.) * t.a;
}`;
})();
