// Manga : la matière partagée par le cadre, l'arrivée et la bannière.
// Une planche est faite de vrais traits : des rubans courbes qui s'épaississent et s'affinent, et des aplats (manga-planches.js).
// Elle est dessinée dans une feuille à quatre encres : R trame, G noir, B rouge, A papier ; « presse » la tire ensuite : grain, points de trame, couleurs.
(() => {
  const I42 = globalThis.I42, M = I42.signature.manga ??= {};
  const INK = { n: [0, 1, 0, 1], N: [0, 1, 0, 1], b: [0, 0, 0, 1], P: [0, 0, 0, 1], r: [0, 0, 1, 1], R: [0, 0, 1, 1] };

  // ---------- Le papier et la presse ----------
  M.PRESSE = /* glsl */ `
vec3 rouge() { vec3 c = pow(max(uTint.rgb, 0.), vec3(1. / 2.2)); float l = luma(uTint.rgb); return mix(vec3(.72, .085, .105), c * min(1., pow(.34 / max(l, .001), 1. / 2.2)), uTint.a); }
const vec3 NOIR = vec3(.043, .040, .047), PAPIER = vec3(.957, .941, .902);
// Le moteur passe la lumière par une courbe de film : son inverse rend exactement la couleur voulue.
vec4 ecran(vec3 c, float a) { vec3 y = pow(clamp(c * a, 0., .985), vec3(2.2)), A = 2.51 - 2.43 * y, B = .03 - .59 * y; return vec4((-B + sqrt(B * B + .56 * A * y)) / (2. * A), a); }
float fibre(vec2 q) { return noise(q * .55) * .6 + noise(q * vec2(.09, .4) + 7.) * .4; }
// Trame mécanique : des points à 45°, fixes à l'écran, d'un pas entier : aucun moiré.
float trame(vec2 q, float g, float pas) { vec2 c = mat2(.7071, .7071, -.7071, .7071) * q / pas; vec2 f = fract(c) - .5; float d = length(f), r = g < .5 ? sqrt(g / 3.1416) : 0.; if (g < .5) return smoothstep(.75, -.75, (d - r) * pas) * smoothstep(0., .05, g); f = fract(c + .5) - .5; return 1. - smoothstep(.75, -.75, (length(f) - sqrt((1. - g) / 3.1416)) * pas) * smoothstep(0., .07, 1. - g); }
// Une feuille (trame, noir, rouge, papier) -> couleur. q : pixels ; le papier boit l'encre par endroits.
vec3 presse(vec4 s, vec2 q, float pas) { float f = fibre(q), n = smoothstep(.30, .62, s.g + (f - .5) * .20 * step(.02, s.g)), t = trame(q, clamp(s.r, 0., 1.), pas); vec3 c = PAPIER * (.978 + .04 * f); c = mix(c, NOIR, t * .94); c = mix(c, rouge() * (.93 + .14 * f), smoothstep(.3, .6, s.b)); return mix(c, NOIR * (.8 + .5 * f), n); }
// La pluie : des traits fins qui tombent en biais ; x : largeur d'une colonne, y : longueur d'une case.
float pluie(vec2 q, vec2 pas, float pente, float vite, float fin, float n) { q.x += q.y * pente; float i = floor(q.x / pas.x), h = hash(i * 1.37 + n); float y = q.y / pas.y + uT * vite * (.8 + .4 * h) + h * 17.; float j = floor(y); float k = hash(vec2(i, j) + n), x = (fract(q.x / pas.x) - .2 - .6 * k) * pas.x, v = fract(y); float w = fin * (.4 + .6 * k) * smoothstep(0., .5, v) * smoothstep(1., .86, v); return smoothstep(.6, -.6, abs(x) - w) * step(.42, hash(vec2(j, i) + n * 3.)) * min(1., w * 1.6); }
// Le vent dans l'écharpe et le bas du manteau du sabreur debout : on déplace la lecture de sa feuille. cou : le cou (pixels) et l'échelle de la planche.
vec2 vent(vec2 q, vec3 cou) { vec2 e = (cou.xy - q) / cou.z; float l = clamp(e.x / 450., 0., 1.), haut = smoothstep(-150., -90., e.y) * smoothstep(.03, .5, l), bas_ = smoothstep(-330., -640., e.y) * smoothstep(20., 330., e.x); q.y += cou.z * (haut * (15. * sin(uT * 5.2 - l * 7.) + 6. * sin(uT * 8.7 - l * 13.)) + bas_ * 7. * sin(uT * 3.1 - e.x * .012)); q.x += cou.z * (haut * 6. * sin(uT * 4.1 - l * 5. + 1.) + bas_ * 7. * sin(uT * 2.7 + e.y * .01)); return q; }
// Traits de vitesse vers un point : d, écart au point (pixels) ; ils naissent au bord et meurent en pointe.
float elan(vec2 d, float n, float r0, float r1, float g, float part) { float a = atan(d.y, d.x) / TAU * n, r = length(d), i = floor(a), h = hash(vec2(i, g)), h2 = hash(vec2(i, g + 3.)); float from = mix(r0, r1, h * h), w = (.10 + .42 * h2) * smoothstep(from, from + (r1 - r0) * 1.1, r); float px = r * TAU / n; return smoothstep(.7, -.7, (abs(fract(a) - .5) - w) * px) * step(h2, part) * step(from, r); }
`;
  // Un anneau peint d'un seul geste : p en rayons ; le pinceau part chargé, se vide, et finit en poils secs. Rend l'encre (x) et l'humidité (y).
  M.ANNEAU = /* glsl */ `
float geste(vec2 p, float R, float large, float a0, float tour, float n, float sec, float gonfle, float fait) {
  float r = length(p), th = atan(p.y, p.x), out_ = 0.;
  for (int k = 0; k < 2; k++) { float a = mod(a0 - th, TAU) + float(k) * TAU, s = a / (TAU * tour); if (s > fait || s > 1.) continue;
    float mi = R + .030 * sin(a * 1.0 + n) + .018 * sin(a * 2.3 + n * 2.) + .030 * s, w = large * (.58 + .55 * smoothstep(.06, .0, abs(s - .025)) + gonfle * sin(s * 5.2 + .5 + n) * (1. - s) + .05 * sin(a * 7. + n)) * mix(1., .62, smoothstep(.75, 1., s)), u = (r - mi) / w;
    if (abs(u) > 1.3) continue;
    float bord = 1. - .16 * noise(vec2(a * 9., n + sign(u) * 5.)) - .10 * noise(vec2(a * 34., n + sign(u) * 9.));
    float poil = noise(vec2(u * 17. + n * 3. + .5 * sin(a * 2.), a * 1.1 + n)) * .55 + noise(vec2(u * 46. + n, a * 2.6)) * .45, grain = noise(p * 95. + n);
    float vide = mix(-.12, .80, smoothstep(.16, 1., s + .10 * sin(a * 3. + n))) * sec + pow(abs(u), 5.) * .30 * sec, fin = 1. - .16 * noise(vec2(u * 13. + n, 2.)) * 1. - .04 * noise(vec2(u * 41., n));
    float debut = .004 + .020 * u * u + .022 * noise(vec2(u * 9. + n, 4.)) + .010 * noise(vec2(u * 33., n)); float e = smoothstep(debut, debut + .006, s) * smoothstep(bord + .035, bord - .035, abs(u)) * smoothstep(vide - .10, vide + .10, poil + (grain - .5) * .35) * smoothstep(fin, fin - .012, s) * smoothstep(fait, fait - .012, s + .02 * poil * step(fait, .999)); out_ = max(out_, e); }
  return out_; }
`;

  // ---------- Les rubans et les aplats ----------
  const RIB_V = `layout(location=0) in vec3 a; layout(location=1) in vec3 b; layout(location=2) in vec3 c; uniform vec4 uPlace; uniform vec2 uMid, uSize; uniform float uSteps, uLeast, uDraw, uCount, uBoil, uGras, uGoutte; out vec3 vE; flat out float vL, vN; out float vT;
float h(float n) { return fract(sin(n * 127.1) * 43758.5453); }
void main() { float n = float(gl_InstanceID); vN = n; vT = 0.; float g = clamp((uDraw * 1.12 - n / uCount) / .12, 0., 1.), t = float(gl_VertexID >> 1) / uSteps * g, u = 1. - t, sc = length(uPlace.xy);
  
  if (uGoutte > .5) { vec2 k = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1)), e = c.xy - a.xy; e = vec2(e.x * uPlace.x - e.y * uPlace.y, e.x * uPlace.y + e.y * uPlace.x); float L = length(e), w = b.z * sc + uGras; e /= max(L, 1e-4); vec2 p = a.xy - uMid; p = vec2(p.x * uPlace.x - p.y * uPlace.y, p.x * uPlace.y + p.y * uPlace.x) + uPlace.zw; w *= step(.001, g); vE = vec3((k.x * (L + 2. * w) - w), (k.y * 2. - 1.) * (w + 1.), w); vL = L; p += e * vE.x + vec2(-e.y, e.x) * vE.y; gl_Position = vec4(p.x / uSize.x * 2. - 1., 1. - p.y / uSize.y * 2., 0., 1.); return; }
  vL = 0.; vT = t; vec2 p = u * u * a.xy + 2. * u * t * b.xy + t * t * c.xy, d = u * (b.xy - a.xy) + t * (c.xy - b.xy); float m = 2. * b.z - (a.z + c.z) * .5, w = max(0., u * u * a.z + 2. * u * t * m + t * t * c.z);
  if (uBoil > 0.) { p += (vec2(h(n + uBoil), h(n * 1.7 + uBoil)) - .5) * 1.5; w *= .86 + .28 * h(n * 2.3 + uBoil); }
  p -= uMid; p = vec2(p.x * uPlace.x - p.y * uPlace.y, p.x * uPlace.y + p.y * uPlace.x) + uPlace.zw; d = vec2(d.x * uPlace.x - d.y * uPlace.y, d.x * uPlace.y + d.y * uPlace.x); d /= max(length(d), 1e-4);
  w = w * sc * .5 + uGras; float q = max(w, uLeast * .5); vE = vec3(float(gl_VertexID & 1) * 2. - 1., g > 0. ? w / q : 0., q); p += vec2(-d.y, d.x) * q * vE.x; gl_Position = vec4(p.x / uSize.x * 2. - 1., 1. - p.y / uSize.y * 2., 0., 1.); }`;
  const RIB_F = "in vec3 vE; flat in float vL, vN; in float vT; uniform vec4 uInk; uniform float uGoutte, uSec; out vec4 o;\nfloat h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float no(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }\nvoid main() { if (uSec > 0.) { float v = vE.x, n = vN * 7.3, poil = no(vec2(v * 9. + n, vT * 2.2)) * .5 + no(vec2(v * 26. + n, vT * 4.)) * .5, vide = mix(-.25, .78, smoothstep(.45, 1., vT)) + pow(abs(v), 7.) * .22, d0 = .015 + .05 * no(vec2(v * 7. + n, 1.)), d1 = .985 - .22 * no(vec2(v * 11. + n, 5.)) * (.4 + .6 * uSec), k = 1. - .10 * no(vec2(vT * 13., n + sign(v))) - .05 * no(vec2(vT * 50., n + sign(v) * 3.)); float a = smoothstep(vide - .06, vide + .06, poil) * smoothstep(d0, d0 + .008, vT) * smoothstep(d1, d1 - .008, vT) * smoothstep(k, k - .03, abs(v)); o = uInk * a; return; } if (uGoutte > .5) { float x = clamp(vE.x / max(vL, .01), 0., 1.), r = vE.z * mix(.10, 1., x * x * (3. - 2. * x)), d = length(vec2(vE.x - x * vL, vE.y)) - r; o = uInk * clamp(.5 - d, 0., 1.); return; } o = uInk * min(1., vE.y); }";
  const FILL_V = "layout(location=0) in vec2 a; uniform vec4 uPlace; uniform vec2 uMid, uSize; uniform float uCover; void main() { if (uCover > .5) { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); return; } vec2 p = a - uMid; p = vec2(p.x * uPlace.x - p.y * uPlace.y, p.x * uPlace.y + p.y * uPlace.x) + uPlace.zw; gl_Position = vec4(p.x / uSize.x * 2. - 1., 1. - p.y / uSize.y * 2., 0., 1.); }";
  const FILL_F = "uniform vec4 uInk; out vec4 o; void main() { o = uInk; }";
  // Les planches (gravées trait par trait, près de 500 Ko) : lues seulement quand le thème se montre, une fois par page.
  let asked = null, art = null;
  const load = () => (asked ??= fetch(chrome.runtime.getURL("src/effects/signature/manga-planches.json")).then((r) => r.json()).then((all) => { art = all; }, (error) => { asked = null; console.debug("Intra Refresh", "manga", error); }));
  M.pinceau = (G) => {
    load();
    const { gl } = G, later = gl.getExtension("KHR_parallel_shader_compile"), home = gl.getParameter(gl.VERTEX_ARRAY_BINDING), mine = [], plates = {};
    function program(v, f) { const id = gl.createProgram(); for (const [k, t] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(k); gl.shaderSource(s, `#version 300 es\nprecision highp float;\n${t}`); gl.compileShader(s); gl.attachShader(id, s); } gl.linkProgram(id); const item = { id, places: {}, ok: false }; mine.push(item); return item; }
    const before = G.settled; G.settled = () => !!art && before() && mine.every(({ id }) => !later || gl.getProgramParameter(id, later.COMPLETION_STATUS_KHR));
    const rib = program(RIB_V, RIB_F), fill = program(FILL_V, FILL_F);
    function use(item, u) { if (!item.ok) { if (!gl.getProgramParameter(item.id, gl.LINK_STATUS)) throw new Error(gl.getAttachedShaders(item.id).map((s) => gl.getShaderInfoLog(s)).join("\n")); item.ok = true; } gl.useProgram(item.id); for (const [n, v] of Object.entries(u)) { const at = item.places[n] ??= gl.getUniformLocation(item.id, n); if (at) typeof v === "number" ? gl.uniform1f(at, v) : gl[`uniform${v.length}fv`](at, v); } }
    // Une feuille : 8 bits par encre suffisent. small : gardée avec ses versions réduites.
    function feuille(w, h) { const tex = gl.createTexture(), fbo = gl.createFramebuffer(); w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return { tex, fbo, w, h }; }
    // Des traits [x0,y0,w0, x1,y1,w1, x2,y2,w2] rangés sur la carte graphique.
    function traits(data) { const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(home); return { vao, count: data.length / 9 }; }
    function aplat(loops) { const list = []; for (const l of loops) for (let i = 1; i < l.length - 1; i++) list.push(...l[0], ...l[i], ...l[i + 1]); const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(home); return { vao, count: list.length / 2 }; }
    function planche(name) {
      if (plates[name]) return plates[name];
      const { w, h, l, d } = art[name], S = Math.max(w, h), raw = atob(d); let k = 0;
      const u8 = () => raw.charCodeAt(k++), u16 = () => ((u8() | (u8() << 8)) / 65535 - 0.1) / 0.8 * S;
      const layers = l.map(([kind, n]) => { if (Array.isArray(n)) return { kind, fill: aplat(n.map((c) => Array.from({ length: c }, () => [u16(), u16()]))) }; const f = new Float32Array(n * 9); for (let i = 0; i < n; i++) { const o = i * 9; for (const e of [0, 1, 3, 4, 6, 7]) f[o + e] = u16(); for (const e of [2, 5, 8]) f[o + e] = u8() / 8; } return { kind, ribs: traits(f) }; });
      return plates[name] = { w, h, layers };
    }
    let smooth = null, size = [1, 1], to = null;
    function open(sheet, keep = null) {
      to = sheet; size = [to.w, to.h];
      if (smooth?.w !== to.w || smooth.h !== to.h) { if (smooth) { gl.deleteRenderbuffer(smooth.color); gl.deleteRenderbuffer(smooth.sten); gl.deleteFramebuffer(smooth.fbo); } smooth = { w: to.w, h: to.h, fbo: gl.createFramebuffer(), color: gl.createRenderbuffer(), sten: gl.createRenderbuffer() }; gl.bindFramebuffer(gl.FRAMEBUFFER, smooth.fbo); const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); for (const [r, f, a] of [[smooth.color, gl.RGBA8, gl.COLOR_ATTACHMENT0], [smooth.sten, gl.DEPTH24_STENCIL8, gl.DEPTH_STENCIL_ATTACHMENT]]) { gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, to.w, to.h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, r); } }
      gl.bindFramebuffer(gl.FRAMEBUFFER, smooth.fbo); gl.viewport(0, 0, to.w, to.h); gl.clearColor(...(keep ?? [0, 0, 0, 0])); gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.clearColor(0, 0, 0, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    // at : où va le milieu de la planche (pixels, y vers le bas) ; scale, turn ; draw : la part déjà dessinée.
    const where = (o, w = 0, h = 0) => ({ uPlace: [(o.scale ?? 1) * Math.cos(o.turn ?? 0), (o.scale ?? 1) * Math.sin(o.turn ?? 0), ...(o.at ?? [0, 0])], uMid: o.mid ?? [w / 2, h / 2], uSize: size });
    function ribs(set, ink, o = {}, w, h) { use(rib, { ...where(o, w, h), uInk: ink, uSteps: o.steps ?? 8, uLeast: o.least ?? 1, uDraw: o.draw ?? 1.2, uCount: set.count, uBoil: o.boil ?? 0, uGras: o.gras ?? 0, uGoutte: o.goutte ? 1 : 0, uSec: o.sec ?? 0 }); gl.bindVertexArray(set.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, o.goutte ? 4 : (o.steps ?? 8) * 2 + 2, set.count); gl.bindVertexArray(home); }
    function solid(set, ink, o = {}, w, h) { const u = { ...where(o, w, h), uInk: ink }; gl.enable(gl.STENCIL_TEST); gl.colorMask(false, false, false, false); gl.stencilFunc(gl.ALWAYS, 0, 1); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INVERT); use(fill, { ...u, uCover: 0 }); gl.bindVertexArray(set.vao); gl.drawArrays(gl.TRIANGLES, 0, set.count);
      gl.colorMask(true, true, true, true); gl.stencilFunc(gl.NOTEQUAL, 0, 1); gl.stencilOp(gl.ZERO, gl.ZERO, gl.ZERO); use(fill, { uCover: 1 }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 3); gl.disable(gl.STENCIL_TEST); gl.bindVertexArray(home); }
    function tire(name, o = {}) { const p = planche(name); for (const { kind, ribs: r, fill: f } of p.layers) { if (o.only && !o.only.includes(kind)) continue; const ink = o.ink ?? INK[kind]; if (f) { if (kind !== "N" || (o.draw ?? 1) > .35) solid(f, ink, o, p.w, p.h); } else ribs(r, ink, o, p.w, p.h); } }
    function close() { gl.disable(gl.BLEND); gl.bindVertexArray(home); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, smooth.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.fbo); gl.blitFramebuffer(0, 0, to.w, to.h, 0, 0, to.w, to.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
    return { feuille, planche, traits, ribs, solid, aplat, tire, open, close };
  };

  // Hasard stable, et des traits faits sur place (points [x, y, épaisseur] lissés).
  M.hasard = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
  M.plume = (pts, out = []) => { for (let i = 0; i + 2 < pts.length + (pts.length % 2 ? 0 : -1); i += 2) { const [a, m, c] = [pts[i], pts[i + 1], pts[i + 2]]; out.push(a[0], a[1], a[2], 2 * m[0] - (a[0] + c[0]) / 2, 2 * m[1] - (a[1] + c[1]) / 2, m[2], c[0], c[1], c[2]); } return out; };
  // Une goutte d'encre lancée : ronde devant, effilée derrière.
M.goutte = (x, y, a, s, out, long = 1) => { const c = Math.cos(a) * s * 3 * long, d = Math.sin(a) * s * 3 * long; out.push(x - c, y - d, s, x, y, s, x, y, s); return out; };
  M.INK = INK;
})();
