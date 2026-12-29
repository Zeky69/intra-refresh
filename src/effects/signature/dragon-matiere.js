// Dragon : la matière partagée par le cadre, l'arrivée et la bannière. De vraies écailles en relief, qui se recouvrent et se font de l'ombre.
//   const forge = I42.signature.dragon.forge(G)       la scène en 3D : profondeur, bords lissés, ombres portées
//   forge.part(sommets, couleur, formes)              un objet ; « each » : ce qui change d'une écaille à l'autre
//   forge.draw(cible, [[objet, uniformes]…], ombres)  ombres : le même tableau, ou rien
(() => {
  const I42 = globalThis.I42;
  const HEAD = "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;\n";

  const NAMES = ["aA", "aB", "aC", "aD", "aE"];

  function forge(G, { fine = 1024 } = {}) {
    const { gl } = G, flat = gl.getParameter(gl.VERTEX_ARRAY_BINDING), later = gl.getExtension("KHR_parallel_shader_compile"), programs = [];
    function program(vertex, fragment) {
      const id = gl.createProgram();
      for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const one = gl.createShader(kind); gl.shaderSource(one, HEAD + text); gl.compileShader(one); gl.attachShader(id, one); }
      NAMES.forEach((name, i) => gl.bindAttribLocation(id, i, name));
      gl.linkProgram(id);
      const item = { id, places: new Map(), checked: false };
      programs.push(item);
      return item;
    }
    // La page attend aussi ces dessins-là avant de commencer.
    const before = G.settled;
    G.settled = () => before() && programs.every(({ id }) => !later || gl.getProgramParameter(id, later.COMPLETION_STATUS_KHR));
    function use(item, uniforms) {
      if (!item.checked) { item.checked = true; if (!gl.getProgramParameter(item.id, gl.LINK_STATUS)) throw new Error(gl.getAttachedShaders(item.id).map((one) => gl.getShaderInfoLog(one)).join("\n") || gl.getProgramInfoLog(item.id)); }
      gl.useProgram(item.id);
      let unit = 0;
      for (const [name, value] of Object.entries(uniforms)) {
        if (!item.places.has(name)) item.places.set(name, gl.getUniformLocation(item.id, name));
        const at = item.places.get(name);
        if (!at) continue;
        if (typeof value === "number") gl.uniform1f(at, value);
        else if (value.length === 9) gl.uniformMatrix3fv(at, false, value);
        else if (Array.isArray(value) || value instanceof Float32Array) gl[`uniform${value.length}fv`](at, value);
        else { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, value.tex); gl.uniform1i(at, unit++); }
      }
    }
    function part(vertex, fragment, shapes) {
      const common = I42.gl.common, seen = program(`${common}\n${vertex}`, `uniform vec2 uRes;\n${common}\n${fragment}`), dark = program(`#define DARK\n${common}\n${vertex}`, "void main() {}");
      let vao = null, count = 0, times = 0, rough = null; // rough : moins de triangles pour l'ombre
      function fill() {
        vao = gl.createVertexArray(); gl.bindVertexArray(vao);
        const { index, thin, each = {}, ...all } = shapes();
        const add = (list, step) => { for (const [name, [n, data]] of Object.entries(list)) { const at = NAMES.indexOf(name); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, n, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(at, step); if (step) times = data.length / n; } };
        add(all, 0); add(each, 1);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); const list = thin ? Uint32Array.of(...index, ...thin) : index; gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, list, gl.STATIC_DRAW); count = index.length; if (thin) rough = [thin.length, index.length * 4];
      }
      return (uniforms, shade) => {
        use(shade ? dark : seen, uniforms);
        if (vao) gl.bindVertexArray(vao); else fill();
        const [n, from] = shade && rough ? rough : [count, 0];
        if (times) gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_INT, from, times); else gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, from);
      };
    }
    // Les images de la scène : 8 bits par couleur, en racine carrée (cast et uncast plus bas). Deux fois moins lourd que des nombres à virgule, et des bords plus lisses.
    function sheet(w, h) {
      const tex = gl.createTexture(), fbo = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
      for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      return { tex, fbo, w, h };
    }
    // L'ombre : la scène vue de la lumière, en profondeur seulement.
    let shade = null, smooth = null;
    function shadow() {
      const tex = gl.createTexture(), fbo = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, fine, fine);
      for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
      return { tex, fbo };
    }
    function edges(to) {
      if (smooth?.w === to.w && smooth.h === to.h) return;
      if (smooth) { gl.deleteRenderbuffer(smooth.color); gl.deleteRenderbuffer(smooth.deep); gl.deleteFramebuffer(smooth.fbo); }
      const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); smooth = { w: to.w, h: to.h, fbo: gl.createFramebuffer(), color: gl.createRenderbuffer(), deep: gl.createRenderbuffer() };
      gl.bindFramebuffer(gl.FRAMEBUFFER, smooth.fbo);
      for (const [one, format, place] of [[smooth.color, gl.RGBA8, gl.COLOR_ATTACHMENT0], [smooth.deep, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { gl.bindRenderbuffer(gl.RENDERBUFFER, one); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, format, to.w, to.h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, place, gl.RENDERBUFFER, one); }
    }
    function draw(to, list, dark = list) {
      gl.enable(gl.DEPTH_TEST);
      shade ??= shadow();
      gl.bindFramebuffer(gl.FRAMEBUFFER, shade.fbo); gl.viewport(0, 0, fine, fine); gl.clear(gl.DEPTH_BUFFER_BIT);
      if (dark) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3); for (const [one, uniforms] of dark) one(uniforms, true); gl.disable(gl.POLYGON_OFFSET_FILL); }
      edges(to);
      gl.bindFramebuffer(gl.FRAMEBUFFER, smooth.fbo); gl.viewport(0, 0, to.w, to.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      for (const [one, uniforms] of list) one({ uRes: [to.w, to.h], ...uniforms, uShade: shade }, false);
      gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(flat);
      gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, smooth.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.fbo);
      gl.blitFramebuffer(0, 0, to.w, to.h, 0, 0, to.w, to.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, smooth.fbo); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    }
    // Une texture calculée une fois, avec ses versions réduites : pas de scintillement quand l'écaille est petite.
    function bake(body, size) {
      const tex = gl.createTexture(), fbo = gl.createFramebuffer(), run = G.raw(body); let done = false;
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, Math.log2(size) + 1, gl.RGBA16F, size, size);
      for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { tex, once(uniforms = {}) { if (done) return; done = true; run(uniforms, { fbo, w: size, h: size }); gl.bindTexture(gl.TEXTURE_2D, tex); gl.generateMipmap(gl.TEXTURE_2D); gl.deleteFramebuffer(fbo); } };
    }
    // Des nombres lus par les sommets (le chemin du corps), réécrits à chaque image.
    function table(w, h) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, w, h);
      for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, gl.NEAREST);
      return { tex, write(data) { gl.bindTexture(gl.TEXTURE_2D, tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.FLOAT, data); } };
    }
    return { part, draw, bake, table, sheet, get shade() { return shade ??= shadow(); } };
  }

  // ---------- L'écaille ----------
  // Une grille : u de -1 à 1 en travers, v de 0 (racine) à 1 (pointe). Les deux colonnes de plus sont la tranche, qui redescend.
  function plate(nx, ny) {
    const at = [], index = [], wide = nx + 3;
    for (let j = 0; j <= ny; j++) for (let i = -1; i <= nx + 1; i++) { const k = Math.max(0, Math.min(nx, i)); at.push((k / nx) * 2 - 1, (j / ny) ** 0.8, i !== k ? 1 : 0); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < wide - 1; i++) { const a = j * wide + i; index.push(a, a + 1, a + wide, a + 1, a + wide + 1, a + wide); }
    const thin = [], left = 1, right = nx + 1, mid = 1 + (nx >> 1);
    for (let j = 0; j < ny; j += 2) for (const [l, r] of [[left, mid], [mid, right]]) { const a = j * wide, b = Math.min(ny, j + 2) * wide; thin.push(a + l, a + r, b + l, a + r, b + r, b + l); }
    return { aA: [3, new Float32Array(at)], index: new Uint32Array(index), thin: new Uint32Array(thin) };
  }
  // La forme : form = (largeur, longueur, levée, pointe) ; rend la place dans le repère de l'écaille (travers, longueur, hauteur) et sa pente.
  const PLATE = /* glsl */ `
float outline(float v, float point) { return pow(max(0., 1. - pow(v, mix(6., 2.3, point))), mix(.42, .72, point)) * mix(1., .80 + .20 * sin(min(1., v * 1.7) * 1.5708), .8); }
float rise(vec2 g, vec4 form, float keel) { float w = form.x, u = g.x, v = g.y;
  return w * (.20 * (1. - u * u) * smoothstep(-.1, .5, v) + keel * .26 * exp(-u * u * 26.) * smoothstep(.0, .35, v) * smoothstep(1.04, .72, v) + .06) + form.z * form.y * v * v * (.55 + .45 * v); }
void scale(vec3 g, vec4 form, float keel, out vec3 q, out vec3 n) {
  float o = outline(g.y, form.w); q = vec3(g.x * o * form.x, g.y * form.y, rise(g.xy, form, keel));
  float e = .03, du = (rise(g.xy + vec2(e, 0), form, keel) - rise(g.xy - vec2(e, 0), form, keel)) / (2. * e * max(o, .25) * form.x), dv = (rise(g.xy + vec2(0, e), form, keel) - rise(g.xy - vec2(0, e), form, keel)) / (2. * e * form.y);
  n = normalize(vec3(-du, -dv, 1.)); q.z -= g.z * form.x * .30; if (g.z > .5) n = normalize(vec3(g.x * 1.2, g.y * g.y * 1.4, .25)); }`;

  // Le grain d'une écaille (u, v dans l'image) : stries de croissance, piqûres, griffures, usure du bord. xy : pente, z : creux, w : usure.
  const GRAIN = /* glsl */ `out vec4 o;
float form(vec2 g, out float wear) { vec2 q = vec2(g.x * 2. - 1., g.y); float away = max(abs(q.x) * (1. - .25 * q.y), pow(q.y, 1.6)) + (fbm(g * 4.) - .5) * .10;
  float rings = sin(away * 46. + fbm(g * 7.) * 3.), thin = sin(away * 131. + fbm(g * 9. + 4.) * 6.), pits = smoothstep(.60, .86, noise(g * 58.)) * smoothstep(.3, .6, noise(g * 6. + 3.));
  float cut = 0.; for (int i = 0; i < 9; i++) { float n = float(i); vec2 at = hash2(vec2(n, 3.)), d = g - at; float a = .9 + hash(n + 4.) * 1.3; d = vec2(d.x * cos(a) + d.y * sin(a), -d.x * sin(a) + d.y * cos(a)); cut += exp(-pow(d.y / .0035, 2.)) * smoothstep(.16, .02, abs(d.x)); }
  wear = smoothstep(.72, 1.0, away + (fbm(g * 17.) - .5) * .30) + exp(-q.x * q.x * 160.) * .55 * smoothstep(.1, .5, q.y) * (.3 + noise(g * 24.)) + cut * .16;
  float veins = pow(1. - abs(2. * fbm(vec2(g.x * 13., g.y * 4.)) - 1.), 6.);
  return rings * .0040 * smoothstep(.25, .8, away) + thin * .0011 + (fbm(g * 22.) - .5) * .016 - pits * .010 - cut * .007 - veins * .006; }
void main() { vec2 g = gl_FragCoord.xy / uRes; float e = 1. / uRes.x, w, x; float h = form(g, w);
  o = vec4((form(g + vec2(e, 0), x) - h) / e, (form(g + vec2(0, e), x) - h) / e, clamp(.5 - h * 24., 0., 1.), clamp(w, 0., 1.)); }`;

  // Les fibres de l'iris, déroulées : en travers, l'angle ; en hauteur, la distance à la fente. r : grosses, g : fines, b : profondes, a : cryptes.
  const FIBRES = /* glsl */ `out vec4 o;
vec4 strands(vec2 g) { float a = (g.x - .5) * TAU, d = g.y * 1.25, wave = fbm(vec2(a * 3., d * 4.)) * 2.4, up = fbm(vec2(a * 26. + wave * 1.6, d * 3.5 + 3.)), fine_ = fbm(vec2(a * 74. + wave * 4., d * 6.));
  return vec4(pow(1. - abs(2. * up - 1.), 2.2), pow(1. - abs(2. * fine_ - 1.), 3.), fbm(vec2(a * 15. + 20., d * 3.5)), smoothstep(.56, .30, fbm(vec2(a * 2.2, d * 5.) + 8.))); }
void main() { vec2 g = gl_FragCoord.xy / uRes; o = mix(strands(g), strands(g + vec2(1, 0)), smoothstep(.10, .0, g.x)); }`; // refermé sur lui-même : pas de couture

  // ---------- La lumière ----------
  // Obsidienne : noire, brillante, avec un reflet irisé sombre qui tourne avec l'angle. Bronze sur les arêtes usées. Une clé chaude, un contre-jour froid.
  const PACK = /* glsl */ `
vec4 pack_(vec3 c, float a) { return vec4(sqrt(clamp(c / 5., 0., 1.)) + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255., a); }
vec4 unpack_(vec4 c) { return vec4(c.rgb * c.rgb * 5. * c.a, c.a); }`;
  const LIGHT = /* glsl */ `${PACK}
uniform sampler2DShadow uShade; uniform sampler2D uGrain; uniform vec3 uKey, uRim; uniform float uEmber, uClose; // uClose : vue de tout près, le grain s'adoucit
const vec3 AMBER = vec3(1., .36, .055), BRONZE = vec3(.62, .35, .15);
float shaded(vec3 q, float soft) { if (any(greaterThan(abs(q - .5), vec3(.499)))) return 1.; float sum = 0., a = hash(gl_FragCoord.xy) * TAU; for (int i = 0; i < 6; i++) { vec2 d = vec2(cos(a), sin(a)) * sqrt((float(i) + .5) / 6.) * soft; a += 2.39996; sum += texture(uShade, vec3(q.xy + d, q.z)); } return sum / 6.; }
float ggx(vec3 n, vec3 v, vec3 l, float r) { vec3 h = normalize(v + l); float a = r * r, nh = max(dot(n, h), 0.), nl = max(dot(n, l), 0.), nv = max(dot(n, v), .05), d = nh * nh * (a * a - 1.) + 1., k = a * .5; return a * a / (3.1416 * d * d) * nl / (4. * (nl * (1. - k) + k) * (nv * (1. - k) + k)); }
vec3 ember() { return mix(AMBER, uTint.rgb / max(luma(uTint.rgb), .05) * .40, uTint.a); }
vec3 bronze() { return mix(BRONZE, uTint.rgb / max(max(uTint.r, max(uTint.g, uTint.b)), .05) * .55, uTint.a * .85); }
vec3 film(float c, float seed) { vec3 f = .5 + .5 * cos(TAU * (vec3(1., .85, .70) * (1.1 * c + seed * .35) + vec3(.05, .38, .62))); return mix(f, uTint.rgb / max(luma(uTint.rgb), .08) * .5 * (.5 + f.g), uTint.a * .7); }
// metal : part de bronze ; rough : rugosité ; hide : ce que l'occlusion garde ; lit : l'ombre portée.
vec3 shine(vec3 n, vec3 v, float metal, float rough, float hide, float lit, float seed) {
  float nv = max(dot(n, v), 0.), fres = pow(1. - nv, 5.); vec3 iri = film(nv, seed), base = mix(vec3(.0042, .0042, .0056), bronze() * .06, metal), f0 = mix(vec3(.030, .032, .038) + iri * .066 * (1. - .6 * nv), bronze(), metal);
  vec3 spec = f0 + (1. - f0) * fres * .55, warm = vec3(1., .84, .66) * 6.2, cold = vec3(.42, .66, 1.) * 5.0;
  vec3 c = (base * max(dot(n, uKey), 0.) * .9 + spec * ggx(n, v, uKey, rough)) * warm * lit;
  c += (base * max(dot(n, uRim), 0.) + spec * ggx(n, v, uRim, min(1., rough * 1.15))) * cold * (.25 + .75 * hide) * smoothstep(.95, .35, nv);
  vec3 r = reflect(-v, n); c += studio(r, rough * .9) * spec * .62 * hide * hide * (.50 + .50 * lit);
  c += (base * 1.6 + spec * ggx(n, v, normalize(vec3(-.55, -.25, .80)), min(1., rough * 1.5)) * .8) * vec3(.55, .62, .80) * hide; // un peu de jour dans les ombres
  return c; }
// L'écaille vue de près : g = (u, v), t : le sens de sa pointe.
vec3 scaly(vec2 g, float seed, vec3 n, vec3 t, vec3 v, float lit, float open, float glow) {
  vec2 k = vec2(g.x * .5 + .5, g.y); if (fract(seed * 7.) > .5) k.x = 1. - k.x; vec4 a = texture(uGrain, k * vec2(1., .96) + vec2(0, .02)); vec4 b = texture(uGrain, g * vec2(.21, .30) + seed * 7.3);
  vec3 side = normalize(cross(t, n)); vec2 slope = (a.xy * vec2(fract(seed * 7.) > .5 ? -1. : 1., 1.) * .55 + b.xy * .25) * (1. - .42 * uClose); n = normalize(n - side * (slope.x * .55 + (fract(seed * 31.) - .5) * .22) - t * (slope.y * .55 + (fract(seed * 47.) - .5) * .20)); // chacune un peu de travers : elles n'accrochent pas la lumière ensemble
  float worn = clamp(a.w * a.w * (.35 + .75 * fract(seed * 13.7)) + smoothstep(.70, 1., b.w) * .20, 0., 1.), root = smoothstep(.02, .50, g.y), hide = mix(.10, 1., root) * (.55 + .45 * (1. - a.z));
  vec3 c = shine(n, v, worn * .80, mix(.15 + .15 * fract(seed * 5.1), .38, worn) + a.z * .08 + .04 * uClose, hide, lit * mix(.35, 1., root), fract(seed * 3.3));
  // La braise passe par la racine, là où l'écaille se soulève.
  return c + ember() * glow * pow(1. - g.y, 5.) * (1.6 + 1.2 * open); }`;

  // ---------- L'œil ----------
  // p : sur l'iris, rayon 1 ; look : l'inclinaison du regard ; slit : largeur de la fente ; lod : finesse. Des fibres en relief, sur deux profondeurs.
  const IRIS = /* glsl */ `
float slitted(vec2 p, float slit) { float y = clamp(abs(p.y) / .80, 0., 1.); float w = slit * pow(1. - y * y, .72) - .005; float over = max(abs(p.y) - .80, 0.), d = abs(p.x) - max(w, 0.); return over > 0. ? length(vec2(p.x, over)) + .004 : d * mix(1., .75, smoothstep(.3, 1., slit)); }
uniform sampler2D uFibres;
vec3 iris(vec2 p, vec2 look, float slit, float heat, float pix, out float hole) {
  float r = length(p); vec2 q = p - look * .085 * (1. - r * r), q2 = p - look * .19 * (1. - r * r); hole = smoothstep(pix, -pix, slitted(q, slit));
  float d = max(0., slitted(q, slit)), a = atan(q.y, q.x), far = clamp(length(q), 0., 1.2);
  // Les fibres partent de la fente et filent vers le bord ; les secondes, plus creuses, glissent quand le regard bouge.
  vec2 at = vec2(a / TAU + .5, d / 1.25), dx = vec2(dFdx(q.x), dFdy(q.x)), dy = vec2(dFdx(q.y), dFdy(q.y)); float fine = max(length(dx), length(dy)) * .8;
  vec4 f = textureLod(uFibres, at, max(0., log2(fine * 380.))); float deep = textureLod(uFibres, vec2(atan(q2.y, q2.x) / TAU + .5, length(q2) / 1.25), max(0., log2(fine * 380.))).b, ridge = f.r, thin = f.g, pit = f.a;
  vec3 hot = ember(), gold = mix(vec3(1., .54, .10), hot * 1.25 + .12, uTint.a), dark = hot * vec3(.17, .07, .06);
  vec3 c = mix(dark, hot * .55, deep); c = mix(c, gold * .85, ridge * .50 + thin * .38); c *= 1. - pit * .55; 
  float collar = exp(-pow((d - .10) / .075, 2.)); c += gold * collar * (.35 + .8 * thin) * .55; c *= .20 + .90 * pow(smoothstep(1.02, .20, far), 1.35); c = mix(c, c * mix(vec3(1.05, .50, .30), vec3(.8), uTint.a), smoothstep(.45, .95, far)); // du jaune d'or à la braise, vers le bord c *= mix(1., .16, smoothstep(.80, 1.0, far)); // l'anneau sombre du bord
  c += hot * exp(-d * 9.) * heat * .75 + hot * ridge * heat * .28; c *= smoothstep(.0, .028, d) * .85 + .15;
  vec3 pit_ = hot * heat * .10 * exp(-dot(q, q) * 5.) * (.4 + noise(q * 4. - vec2(0, uT * .25))); return mix(c, pit_, hole); }`;

  I42.signature.dragon = { forge, plate, PLATE, GRAIN, FIBRES, LIGHT, IRIS, PACK };
})();
