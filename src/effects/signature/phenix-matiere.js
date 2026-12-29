// Phénix : la matière. Tout l'oiseau est fait de grandes plumes de soie, peintes en longs fils : huit modèles calculés une fois dans une planche,
// puis posés en rubans souples, du plus lointain au plus proche. La tête et les serres sont peintes au trait.
(() => {
  const I42 = globalThis.I42, roll = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
  // Les modèles : rémige, sa variante, secondaire, couverture, mèche du corps, mèche du cou, traîne, aigrette ; puis ce qui n'est pas une plume.
  const KIND = { primary: 0, notched: 1, second: 2, covert: 3, body: 4, hackle: 5, train: 6, crest: 7, flame: 8, spark: 9, solid: 10, head: 11, foot: 12 };

  // ---------- La planche : une colonne par modèle ; rouge : la clarté du fil, vert : sa nuance, bleu : l'ombre portée, alpha : la forme ----------
  const SHEET = /* glsl */ `out vec4 o;
float h1(float n) { return fract(sin(n * 91.7) * 47453.5453); }
float n1(float x) { float i = floor(x), f = x - i; f = f * f * (3. - 2. * f); return mix(h1(i), h1(i + 1.), f); }
vec4 feather(int k, float u, float v) {
  float s = v < 0. ? 0. : 1., y = abs(v) / .74, n = float(k) * 37., blade = k < 4 ? 1. : 0.;
  // La silhouette : mince à l'attache, pleine aux deux tiers, en pointe.
  float w = pow(smoothstep(0., .30, u), .8) * pow(max(0., 1. - pow(u, 4.5)), .85), lines = 9., lean = 1.5;
  if (k == 0) { w = smoothstep(-.02, .22, u) * pow(max(0., 1. - pow(u, 3.4)), .95) * (s < .5 ? .52 : 1.); }
  if (k == 1) { w = smoothstep(-.02, .26, u) * pow(max(0., 1. - pow(u, 2.8)), 1.05) * (s < .5 ? .46 : .94); }
  if (k == 2) { w = smoothstep(.02, .24, u) * pow(max(0., 1. - pow(u, 5.)), .72) * (s < .5 ? .78 : 1.); }
  if (k == 3) { w = smoothstep(-.03, .30, u) * pow(max(0., 1. - pow(u, 3.8)), .70); lean = 1.0; lines = 7.; }
  if (k == 4) { w = pow(smoothstep(0., .40, u), .7) * pow(max(0., 1. - pow(u, 2.6)), .9); lines = 7.; }
  if (k == 5) { w = pow(smoothstep(0., .35, u), .8) * pow(max(0., 1. - pow(u, 2.)), 1.) * .9; lines = 6.; }
  if (k == 6) { w = mix(.30, 1., smoothstep(.05, .66, u)) * smoothstep(0., .03, u) * pow(max(0., 1. - pow(u, 3.4)), 1.25); lines = 9.; }
  if (k == 7) { w = (.16 + .84 * smoothstep(.25, .72, u)) * pow(max(0., 1. - pow(u, 3.)), 1.25) * .8; lines = 5.; }
  w = max(w, .0001); float q = v / .74 / w, a = abs(q);
  // Les fils : couchés le long de la plume ; dans une rémige, ils partent de la tige en biais, très allongés.
  float c = mix(q * lines + (n1(u * 5. + n) - .5) * 1.6, (a - (u - .1) * lean - a * a * .25) * lines + s * 57., blade), id = floor(c), t = abs(fract(c) - .5) * 2., h = h1(id + n), h2 = h1(id * 1.7 + n + 9.);
  float fine = h1(floor(c * 3.) + n + 3.);
  float edge = 1. - .20 * h * h * mix(.6, 1., smoothstep(.4, 1., u)), px = .020 / max(w, .05);
  float cov = smoothstep(px, -px, a - edge) * smoothstep(1., .985 - .10 * h2 * (1. - blade), u);
  // Un fil libre de chaque côté, qui s'écarte à peine.
  if (blade < .5) for (int i = 0; i < 2; i++) { float d = i == 0 ? -1. : 1., at = d * w * (1.03 + .13 * n1(u * 3. + n + d)) * smoothstep(1., .7, u) ; cov = max(cov, smoothstep(.020, .006, abs(v / .74 - at)) * smoothstep(.45, .6, u) * smoothstep(.97, .85, u) * .8); }
  float ink = (.70 + .30 * h) * mix(1., .62, smoothstep(.78, 1., t)) * (.95 + .05 * fine), tone = .5 + (h2 - .5) * .80 + (fine - .5) * .06;
  if (blade > .5) { float r = mix(.040, .008, u), shaft = smoothstep(r + .012, r - .004, y) * step(u, .97); cov = max(cov, shaft); ink = mix(ink, 1., shaft); tone = mix(tone, .95, shaft); ink *= mix(1., .55, smoothstep(r + .07, r + .01, y) * (1. - shaft)); }
  if (k == 6) { float m = max(smoothstep(.085, .055, a), smoothstep(.78, .84, a) * smoothstep(.02, .10, u)); tone = mix(tone, .97, m); ink = mix(ink, 1., m * .8); } // sa tige et son bord, d'or : chaque plume se détache de sa voisine
  float shade = smoothstep(.30, 0., y - w) * smoothstep(.02, .30, w) * smoothstep(0., .06, u) * smoothstep(1., .94, u);
  return vec4(ink * cov, tone * cov, max(shade, cov), cov);
}
void main() { vec4 sum = vec4(0);
  for (int i = 0; i < 4; i++) { vec2 p = (gl_FragCoord.xy + vec2(float(i & 1) - .5, float(i >> 1) - .5) * .5) / uRes; float k = floor(p.x * 8.); sum += feather(int(k), p.y, (fract(p.x * 8.) - .5) * 2.); }
  o = sum * .25; }`;

  // ---------- Un ruban : quatre points de Bézier, une largeur, un modèle ----------
  const RIBBON_V = /* glsl */ `
layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; layout(location=2) in vec4 aC; layout(location=3) in vec4 aD; layout(location=4) in vec4 aE;
uniform vec2 uSize; uniform float uSteps; out vec2 vUV; out vec2 vWay; out float vWide; flat out vec4 vC, vD, vE;
void main() {
  float k = floor(float(gl_VertexID) * .5) / uSteps, s = float(gl_VertexID & 1) * 2. - 1.; vec2 p; vC = aC; vD = aD; vE = aE;
  if (aC.w > 10.5) { vec2 q = vec2(k, s * .5 + .5); p = aA.xy + aA.zw * (q.x - .5) + aB.xy * (q.y - .5); vUV = q; vWay = normalize(aA.zw); vWide = 1.; }
  else {
    float j = 1. - k; p = aA.xy * j * j * j + aA.zw * 3. * j * j * k + aB.xy * 3. * j * k * k + aB.zw * k * k * k;
    vec2 d = (aA.zw - aA.xy) * j * j + (aB.xy - aA.zw) * 2. * j * k + (aB.zw - aB.xy) * k * k; d /= max(length(d), 1e-4);
    vWide = mix(aC.z, aC.z * aE.w, k); p += vec2(-d.y, d.x) * s * vWide; vUV = vec2(mix(aC.x, aC.y, k), s); vWay = d;
  }
  gl_Position = vec4(p / uSize * 2. - 1., 0., 1.);
}`;
  const RIBBON_F = /* glsl */ `
in vec2 vUV; in vec2 vWay; in float vWide; flat in vec4 vC, vD, vE; uniform sampler2D uSheet, uPaint; uniform vec4 uTint; uniform vec3 uHole; uniform vec2 uLight; uniform float uT, uGlow, uDim; out vec4 o;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
// Un bruit qui défile et revient à son départ toutes les 14 secondes : « turns » cases par tour, pour des boucles sans saut.
float flow(float x, float y, float turns) { vec2 p = vec2(x, y - uT / 14. * turns), i = floor(p), f = p - i; f = f * f * (3. - 2. * f); float a = mod(i.y, turns), b = mod(i.y + 1., turns); return mix(mix(hash(vec2(i.x, a)), hash(vec2(i.x + 1., a)), f.x), mix(hash(vec2(i.x, b)), hash(vec2(i.x + 1., b)), f.x), f.y); }
float luma(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }
vec3 tinted(vec3 c, float force) { float l = luma(c), t = max(luma(uTint.rgb), .03); return mix(c, mix(uTint.rgb / t * l * .92, vec3(l) * vec3(1., .985, .96), smoothstep(.34, .95, l)), force * uTint.a); }
const vec3 GOLD = vec3(.93, .53, .150), IVORY = vec3(1., .86, .62), FIRE = vec3(3.4, .82, .13);
// De l'ombre pourpre à l'or, puis à l'ivoire.
vec3 dye(float z) { vec3 c = mix(vec3(.012, .003, .005), vec3(.085, .004, .008), smoothstep(.04, .14, z)); c = mix(c, vec3(.290, .014, .012), smoothstep(.22, .32, z)); c = mix(c, vec3(.74, .160, .026), smoothstep(.40, .50, z)); c = mix(c, vec3(1., .52, .130), smoothstep(.57, .67, z)); return mix(c, vec3(1., .87, .58), smoothstep(.78, .90, z)); }
// Le feu, en aplats de pinceau : pourpre, vermillon, or, puis l'ivoire du cœur.
vec3 fired(float k) { vec3 c = mix(vec3(.16, .006, .006), vec3(.95, .095, .014), smoothstep(.14, .24, k)); c = mix(c, vec3(1.40, .52, .075), smoothstep(.38, .47, k)); c = mix(c, vec3(1.50, 1.00, .36), smoothstep(.60, .69, k)); c = mix(c, vec3(1.6, 1.42, 1.0), smoothstep(.84, .92, k));
  float l = luma(c), m = max(luma(uTint.rgb), .03); return mix(c, mix(uTint.rgb / m * l * .9, vec3(l), smoothstep(.55, 1.2, l)), uTint.a); }
void main() {
  int kind = int(vC.w + .5); float u = vUV.x, v = vUV.y, seed = vD.x, tone = vD.y, shade = vD.z, heat = vD.w, burn = vE.x;
  float open = vE.z > .5 ? smoothstep(-1.2, 1.2, length(gl_FragCoord.xy - uHole.xy) - uHole.z) : 1.;
  if (kind >= 11) { // la tête (deux états de la paupière) ou une serre
    vec2 q = vec2(vUV.x, vUV.y) * .5; vec4 a, b;
    if (kind == 11) { a = texture(uPaint, q + vec2(0., .5)); b = texture(uPaint, q + vec2(.5, .5)); a = mix(a, b, burn < .01 ? 0. : smoothstep(-.005, .005, vUV.y - mix(.580, .480, burn))); } else a = texture(uPaint, q);
    vec3 c = pow(a.rgb / max(a.a, .004), vec3(2.2)); c = tinted(c, .94) * shade;
    o = vec4(c * uDim, 1.) * a.a * open * tone; return;
  }
  if (kind == 10) { float a = smoothstep(1., .72, abs(v)); o = vec4(tinted(dye(tone), .94) * shade * a, a) * open; return; }
  if (kind == 9) { // une braise : un petit trait incandescent
    float a = smoothstep(1., .1, abs(v)) * smoothstep(0., .25, u) * smoothstep(1., .45, u); vec3 c = mix(FIRE, vec3(3.4, 2.2, 1.0), a * a * .8); c = mix(c, uTint.rgb / max(luma(uTint.rgb), .05) * 1.2, uTint.a * .8); o = vec4(c * a * shade, a * .5 * shade) * open; return; }
  if (kind == 8) { // une langue de feu : des contours nets l'un dans l'autre, qui ondulent et se fendent vers la pointe
    float n = seed * 47., sway = (sin(u * 6. - uT * 4.48799 + n) * .24 + sin(u * 12. - uT * 8.07838 + n * 2.) * .09) * u, w = .64 * pow(smoothstep(0., .30, u), .75) * pow(max(0., 1. - u), .80), q = (v - sway) / max(w, .001);
    float core = 1. - abs(q) - .55 * smoothstep(.30, 1., u) * flow(q * 2.2 + n, u * 5., 45.), silk = flow(q * 7. + n * 3., u * 2.2, 27.);
    float k = core * .95 + (1. - u) * .30 + (silk - .5) * .40 - .10, a = smoothstep(0., .14, core) * smoothstep(0., .16, u) * (1. - .5 * smoothstep(.6, 1., u)) * shade; o = vec4(fired(k + tone) * a, a * .92) * open; return; }
  vec4 t = texture(uSheet, vec2((float(kind) + .5 + .5 * v * vE.y) / 8., u));
  float ink = t.r / max(t.a, .02), hue = t.g / max(t.a, .02); vec2 way = normalize(vWay);
  // Un volume simple : clair du côté de la lumière, pourpre de l'autre ; chaque fil bascule un peu avant ou après son voisin.
  float lit = dot(vec2(-way.y, way.x) * v / .74, uLight), rise = kind < 3 ? mix(-.40, .16, smoothstep(.10, .70, u)) + .34 * smoothstep(.70, 1., u) : kind == 3 ? mix(-.40, .04, smoothstep(.15, .75, u)) + .34 * smoothstep(.74, 1., u) : kind == 6 ? mix(-.26, .10, smoothstep(.05, .80, u)) + .26 * smoothstep(.78, 1., u) : kind == 7 ? mix(-.20, .40, u) : mix(-.40, .06, smoothstep(.10, .72, u)) + .26 * smoothstep(.72, 1., u);
  float z = .34 + tone + rise + (kind < 4 ? .12 : .26) * lit + (hue - .5) * .36;
  z += smoothstep(.90, .97, hue) * (kind < 4 ? .34 : kind == 6 ? .42 : .20) * smoothstep(.02, .3, u);
  vec3 c = dye(z) * (.22 + .92 * ink); if (kind != 3) c = mix(c, vec3(.42, .020, .016) * ink, .75 * smoothstep(.78, .86, hue) * (1. - smoothstep(.90, .95, hue)) * smoothstep(1., .6, u)); // quelques fils vermillon
  c = tinted(c * shade * uDim, .94);
  // Les pointes brûlent : le feu remonte les fils, et le bout se découpe en flammèches.
  float lick = kind == 3 ? .0 : kind == 4 || kind == 5 ? .0 : 1.; lick *= min(1., uGlow); if (lick > 0. && burn < .001 && u > .28) {
    float run = flow(v * 5. + seed * 40., u * (kind == 6 ? 9. : 4.), 24.), from = .54, f = smoothstep(from, from + .34, u + (hue - .5) * .34 + (run - .5) * .42) * lick;
    c = mix(c, fired(.18 + (kind == 6 ? .46 : .60) * smoothstep(from, 1., u) + (ink - .7) * .7 + (run - .5) * .55 + .10 * lit) * (.55 + .5 * ink) * shade, f);
    if (kind < 3) { float cut = smoothstep(-.006, .014, 1. - u - .12 * flow(v * 4.5 + seed * 23., u * 2.5, 29.) * smoothstep(.55, 1., u)); t.a *= cut; t.b *= cut; } }
  // La braise : elle court dans les barbes et sur le bord, jamais en aplat.
  vec3 fire = mix(FIRE, uTint.rgb / max(luma(uTint.rgb), .05) * .9, uTint.a);
  c += fire * heat * pow(ink, 4.) * smoothstep(.55, .9, hue) * smoothstep(.1, .5, u) * uGlow;
  float a = t.a, soft = t.b;
  if (burn > .001) { // la plume se consume depuis la pointe, barbe après barbe
    float q = u + (ink - .5) * .035 + (noise(vec2(u * 26. + seed * 40., v * 5.)) - .5) * .14 + abs(v) * .05, edge = 1.10 - burn * 1.22, d = edge - q;
    a *= smoothstep(-.004, .004, d); soft *= step(0., d); c *= smoothstep(.0, .10, d); c += mix(fire * .9, vec3(3., 1.9, .8), smoothstep(.012, .0, d) * .7) * smoothstep(.030, .0, d) * (.4 + ink); }
  float under = soft * .80 * (1. - a) * smoothstep(0., .3, u);
  o = vec4(c * a, a + under) * open;
}`;

  // ---------- La liste des rubans d'une image ----------
  const SIZE = 20;
  function list(most = 1900) {
    const L = { data: new Float32Array(most * SIZE), n: 0, clear() { L.n = 0; return L; },
      push(...v) { if (L.n < most) { L.data.set(v, L.n * SIZE); L.n++; } },
      // Une plume entière : point d'attache, direction, longueur, demi-largeur ; bend : sa courbure.
      plume(x, y, a, long, wide, kind, { bend = 0, side = 1, tone = 0, shade = 1, heat = 0, burn = 0, back = 0, seed = 0 } = {}) {
        const l = long / 3, x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l, x2 = x1 + Math.cos(a + bend * 0.5) * l, y2 = y1 + Math.sin(a + bend * 0.5) * l;
        L.push(x, y, x1, y1, x2, y2, x2 + Math.cos(a + bend) * l, y2 + Math.sin(a + bend) * l, 0, 1, wide, kind, seed, tone, shade, heat, burn, side, back, 1);
      },
      // Un long ruban qui passe par des points ; from, to : la part montrée du modèle.
      path(pts, wide, kind, { from = 0, to = 1, tone = 0, shade = 1, heat = 0, burn = 0, back = 0, seed = 0, side = 1, taper = null } = {}) {
        const m = pts.length - 1, at = (i) => pts[Math.max(0, Math.min(m, i))], w = (k) => wide * (taper ? taper(k) : 1);
        for (let i = 0; i < m; i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], w0 = w(i / m), w1 = w((i + 1) / m);
          L.push(b[0], b[1], b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1], from + (to - from) * i / m, from + (to - from) * (i + 1) / m, Math.max(w0, 1e-3), kind, seed, tone, shade, typeof heat === "function" ? heat((i + 0.5) / m) : heat, burn, side, back, w1 / Math.max(w0, 1e-3)); }
      },
      // Un dessin peint : son centre, son axe, sa hauteur (déjà orientés).
      paint(cx, cy, ax, ay, bx, by, kind, { tone = 1, shade = 1, lid = 0, back = 0 } = {}) { L.push(cx, cy, ax, ay, bx, by, 0, 0, 0, 1, 1, kind, 0, tone, shade, 0, lid, 1, back, 1); } };
    return L;
  }

  // ---------- L'atelier : planches, programme, dessin ----------
  function quill(G) {
    const { gl } = G, later = gl.getExtension("KHR_parallel_shader_compile"), home = gl.getParameter(gl.VERTEX_ARRAY_BINDING), fine = gl.getExtension("EXT_texture_filter_anisotropic");
    const program = (v, f) => { const id = gl.createProgram(); for (const [k, t] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(k); gl.shaderSource(s, `#version 300 es\nprecision highp float;\n${t}`); gl.compileShader(s); gl.attachShader(id, s); } gl.linkProgram(id); return { id, places: new Map(), ok: false }; };
    const VOID = "void main() { vec2 v = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(v * 2. - 1., 0., 1.); }";
    const sheet = program(VOID, `uniform vec2 uRes;\n${SHEET}`), ribbon = program(RIBBON_V, RIBBON_F), mine = [sheet, ribbon], before = G.settled;
    G.settled = () => before() && mine.every(({ id }) => !later || gl.getProgramParameter(id, later.COMPLETION_STATUS_KHR));
    function use(item, uniforms) {
      if (!item.ok) { if (!gl.getProgramParameter(item.id, gl.LINK_STATUS)) throw new Error(gl.getAttachedShaders(item.id).map((one) => gl.getShaderInfoLog(one)).join("\n") || gl.getProgramInfoLog(item.id)); item.ok = true; }
      gl.useProgram(item.id); let unit = 0;
      for (const [name, v] of Object.entries(uniforms)) {
        if (!item.places.has(name)) item.places.set(name, gl.getUniformLocation(item.id, name));
        const at = item.places.get(name); if (!at) continue;
        if (typeof v === "number") gl.uniform1f(at, v); else if (Array.isArray(v)) gl[`uniform${v.length}fv`](at, v); else { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v.tex); gl.uniform1i(at, unit++); }
      }
    }
    let tex = null, paint = null, vao = null, buffer = null;
    const smooth = () => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (fine) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(fine.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); };
    function print(w = 2048, h = 2048) {
      const t = gl.createTexture(), fbo = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 9, gl.RGBA8, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.bindVertexArray(home);
      use(sheet, { uRes: [w, h] }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.deleteFramebuffer(fbo); gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); smooth(); tex = { tex: t };
    }
    function* prepare(kind) {
      const canvas = document.createElement("canvas"); canvas.width = canvas.height = kind === "frame" ? 1024 : 2048; yield* I42.signature.phenix.paint(canvas);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); paint = G.picture(canvas); smooth(); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); yield;
      print(2048, kind === "frame" ? 1024 : 2048); yield;
      vao = gl.createVertexArray(); buffer = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, SIZE * 4, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(home);
    }
    // hole : la photo [x, y, rayon], où les rubans « back » s'effacent.
    function draw(L, to, { tint = [0, 0, 0, 0], hole = [0, 0, 0], light = [-0.6, 0.8], t = 0, glow = 1, dim = 1, clear = true, steps = 10 } = {}) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.fbo); gl.viewport(0, 0, to.w, to.h); if (clear) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } if (!L.n) return;
      use(ribbon, { uSheet: tex, uPaint: paint, uSize: [to.w, to.h], uSteps: steps, uTint: tint, uHole: hole, uLight: light, uT: t, uGlow: glow, uDim: dim });
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, L.data.subarray(0, L.n * SIZE), gl.DYNAMIC_DRAW);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, steps * 2 + 2, L.n); gl.disable(gl.BLEND); gl.bindVertexArray(home);
    }
    return { prepare, draw };
  }
  I42.signature.phenix = { KIND, roll, list, quill };
})();
