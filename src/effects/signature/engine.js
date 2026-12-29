// Signatures : le moteur. Des designs en 3D (WebGL), chacun avec une arrivée et un cadre dans la même matière, et parfois une bannière.
//   const G = I42.gl.open(canvas)          null si la carte graphique ne suit pas
//   const run = G.shader(code)             un dessin : code écrit « vec4 render(vec2 p) », p en rayons de photo depuis le centre de la photo
//   run(uniforms, cible)                   cible : G.target(w, h), ou rien pour la scène
//   G.finish({ bloom, gain })              halo, tons, puis l'écran
// Couleurs linéaires, prémultipliées ; une lumière sans opacité s'ajoute à la page.
(() => {
  const I42 = globalThis.I42;
  const VERTEX = "#version 300 es\nvoid main() { vec2 v = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(v * 2. - 1., 0., 1.); }";

  // Le halo : la scène réduite plusieurs fois, puis remontée en s'étalant (13 lectures à la descente, 9 à la montée).
  const DOWN = `uniform sampler2D uTex; uniform vec2 uPix; uniform float uFirst; out vec4 o;
    vec4 at(vec2 u, float x, float y) { vec4 c = texture(uTex, u + vec2(x, y) * uPix); return uFirst > .5 ? c / (1. + max(c.r, max(c.g, c.b)) * .12) : c; }
    void main() { vec2 u = gl_FragCoord.xy / uRes;
      vec4 a = at(u, -2., 2.) + at(u, 2., 2.) + at(u, -2., -2.) + at(u, 2., -2.), b = at(u, 0., 2.) + at(u, -2., 0.) + at(u, 2., 0.) + at(u, 0., -2.);
      vec4 c = at(u, -1., 1.) + at(u, 1., 1.) + at(u, -1., -1.) + at(u, 1., -1.);
      o = at(u, 0., 0.) * .125 + a * .03125 + b * .0625 + c * .125; }`;
  const UP = `uniform sampler2D uTex, uSharp; uniform vec2 uPix; uniform float uMix; out vec4 o;
    void main() { vec2 u = gl_FragCoord.xy / uRes; vec4 s = texture(uTex, u) * 4.;
      for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708; vec2 d = vec2(cos(a), sin(a)); s += texture(uTex, u + d * uPix) * 2. + texture(uTex, u + (d + vec2(-d.y, d.x)) * uPix); }
      o = mix(texture(uSharp, u), s / 16., uMix); }`;
  // Tons de cinéma (courbe ACES), puis une trame d'un demi-niveau contre les bandes dans les dégradés sombres.
  const LAST = `uniform sampler2D uTex, uGlow; uniform float uBloom, uGain, uLight, uSoft; out vec4 o;
    vec3 film(vec3 x) { return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); }
    void main() { vec2 u = gl_FragCoord.xy / uRes; vec4 c = texture(uTex, u); vec3 g = texture(uGlow, u).rgb * uBloom;
      // Un cadre s'éteint avant le bord de sa toile : aucun carré visible.
      float rim = uSoft > 0. ? smoothstep(1., .8, length(u * 2. - 1.)) : 1.; c *= rim; g *= rim;
      vec3 light = film((c.rgb + g) * uGain); light = mix(light * 12.92, 1.055 * pow(max(light, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, light));
      float a = clamp(c.a, 0., 1.), top = max(light.r, max(light.g, light.b));
      a = max(a, top * uLight); // sur une page claire, une lumière doit aussi couvrir un peu
      light += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255. * step(.002, a + top);
      o = vec4(clamp(light, 0., 1.), a); }`;

  // Sans carte graphique, certains navigateurs la remplacent par le processeur, même quand on le refuse : chaque image prendrait une demi-seconde.
  const FAKE = /swiftshader|llvmpipe|softpipe|basic render|software/i;
  let real = null; // la réponse ne change pas tant que la page est ouverte
  function isReal(gl) {
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    return !FAKE.test(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? "");
  }

  function open(canvas, { light = false } = {}) {
    if (real === false) return null;
    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
    if (!gl || !gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return null;
    real ??= isReal(gl);
    if (!real) { gl.getExtension("WEBGL_lose_context")?.loseContext(); return null; }
    const later = gl.getExtension("KHR_parallel_shader_compile");
    const flat = gl.createVertexArray();
    gl.bindVertexArray(flat);
    const programs = [];
    let scene = null, chain = [], images = {};

    function program(body, vertex = VERTEX) {
      const id = gl.createProgram();
      for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\nuniform vec2 uRes;\n${body}`]]) {
        const shader = gl.createShader(kind);
        gl.shaderSource(shader, text);
        gl.compileShader(shader);
        gl.attachShader(id, shader);
      }
      gl.linkProgram(id);
      const item = { id, places: new Map(), checked: false };
      programs.push(item);
      return item;
    }
    // Vrai quand tous les dessins sont compilés : la page ne se fige pas en attendant.
    const ready = () => programs.every(({ id }) => !later || gl.getProgramParameter(id, later.COMPLETION_STATUS_KHR));
    function check(item) {
      if (item.checked) return;
      item.checked = true;
      if (gl.getProgramParameter(item.id, gl.LINK_STATUS)) return;
      throw new Error(gl.getAttachedShaders(item.id).map((shader) => gl.getShaderInfoLog(shader)).join("\n") || gl.getProgramInfoLog(item.id));
    }
    function target(w, h, { wrap = gl.CLAMP_TO_EDGE, near = false } = {}) {
      const tex = gl.createTexture(), fbo = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
      for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, near ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, near ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return { tex, fbo, w, h };
    }
    const free = (one) => { if (one) { gl.deleteTexture(one.tex); gl.deleteFramebuffer(one.fbo); } };
    // Un dessin fait sur place (canvas 2D), avec ses versions réduites : net de loin comme de près.
    function picture(drawing) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, drawing);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
      for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
      return { tex };
    }
    // Une image de l'extension, avec ses versions floues (reflets sur une matière mate).
    function image(name, src, done = () => {}) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([120, 120, 120, 255]));
      images[name] = { tex, ok: false };
      const bytes = Uint8Array.from(atob(src.split(",")[1]), (c) => c.charCodeAt(0));
      createImageBitmap(new Blob([bytes], { type: "image/webp" }), { colorSpaceConversion: "none", premultiplyAlpha: "none", imageOrientation: "flipY" }).then((bitmap) => {
        if (gl.isContextLost()) return;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        images[name].ok = true;
        done();
      }, () => { images[name].ok = true; });
    }
    function setup(item, uniforms, [w, h]) {
      check(item);
      gl.useProgram(item.id);
      gl.viewport(0, 0, w, h);
      let unit = 0;
      for (const [name, value] of Object.entries({ uRes: [w, h], ...uniforms })) {
        if (!item.places.has(name)) item.places.set(name, gl.getUniformLocation(item.id, name));
        const at = item.places.get(name);
        if (!at) continue;
        if (typeof value === "number") gl.uniform1f(at, value);
        else if (Array.isArray(value) || value instanceof Float32Array) {
          if (value.length > 4) gl.uniform4fv(at, value);
          else gl[`uniform${value.length}fv`](at, value);
        } else {
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_2D, value.tex);
          gl.uniform1i(at, unit++);
        }
      }
    }
    function pass(item, uniforms, to) {
      setup(item, uniforms, to ? [to.w, to.h] : [canvas.width, canvas.height]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fbo : null);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    // De vrais objets faits de triangles, aux bords lissés (4 mesures par pixel) : arrays() rend { nom: [nombres par sommet, Float32Array] }, au premier dessin.
    // « index » dans arrays() : les sommets sont partagés entre triangles. solid : le plus proche cache les autres, vu des deux côtés.
    // cut : l'opacité découpe la forme (une aile), sans avoir à trier.
    function mesh(vertex, body, arrays, { solid = false, cut = false } = {}) {
      const item = program(`${I42.gl.common}\n${body}`, `#version 300 es\nprecision highp float;\n${vertex}`), vao = gl.createVertexArray();
      let smooth = null, ready_ = false, count = 0, indexed = false, buffers = [];
      const store = (kind, data) => { const buffer = gl.createBuffer(); buffers.push(buffer); gl.bindBuffer(kind, buffer); gl.bufferData(kind, data, gl.STATIC_DRAW); };
      function fill() {
        for (const buffer of buffers.splice(0)) gl.deleteBuffer(buffer);
        gl.bindVertexArray(vao);
        for (const [name, [n, data]] of Object.entries(arrays())) {
          if (name === "index") { store(gl.ELEMENT_ARRAY_BUFFER, data); count = data.length; indexed = true; continue; }
          const at = gl.getAttribLocation(item.id, name);
          if (!indexed) count = data.length / n;
          if (at < 0) continue;
          store(gl.ARRAY_BUFFER, data);
          gl.enableVertexAttribArray(at);
          gl.vertexAttribPointer(at, n, gl.FLOAT, false, 0, 0);
        }
        ready_ = true;
      }
      const draw = (uniforms, to) => {
        setup(item, uniforms, [to.w, to.h]);
        if (!ready_) fill();
        if (smooth?.w !== to.w || smooth.h !== to.h) {
          if (smooth) { gl.deleteRenderbuffer(smooth.color); if (smooth.deep) gl.deleteRenderbuffer(smooth.deep); gl.deleteFramebuffer(smooth.fbo); }
          smooth = { w: to.w, h: to.h, fbo: gl.createFramebuffer(), color: gl.createRenderbuffer() };
          gl.bindRenderbuffer(gl.RENDERBUFFER, smooth.color);
          gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), gl.RGBA16F, to.w, to.h);
          gl.bindFramebuffer(gl.FRAMEBUFFER, smooth.fbo);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, smooth.color);
          if (solid) {
            gl.bindRenderbuffer(gl.RENDERBUFFER, smooth.deep = gl.createRenderbuffer());
            gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), gl.DEPTH_COMPONENT24, to.w, to.h);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, smooth.deep);
          }
        }
        gl.bindVertexArray(vao);
        gl.bindFramebuffer(gl.FRAMEBUFFER, smooth.fbo);
        gl.clear(gl.COLOR_BUFFER_BIT | (solid ? gl.DEPTH_BUFFER_BIT : 0));
        const modes = solid ? [gl.DEPTH_TEST, ...(cut ? [gl.SAMPLE_ALPHA_TO_COVERAGE] : [])] : [gl.BLEND, gl.CULL_FACE];
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        for (const mode of modes) gl.enable(mode);
        if (indexed) gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0); else gl.drawArrays(gl.TRIANGLES, 0, count);
        for (const mode of modes) gl.disable(mode);
        gl.bindVertexArray(flat);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, smooth.fbo);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.fbo);
        gl.blitFramebuffer(0, 0, to.w, to.h, 0, 0, to.w, to.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      };
      draw.refill = () => { ready_ = false; }; // les objets ont changé : relus au prochain dessin
      return draw;
    }

    const [down, up, last] = [program(DOWN), program(UP), program(LAST)];
    function size(w, h) {
      if (scene?.w === w && scene.h === h) return;
      free(scene);
      chain.forEach(({ a, b }) => { free(a); free(b); });
      scene = target(w, h);
      chain = [];
      for (let [x, y] = [w >> 1, h >> 1]; chain.length < 6 && Math.min(x, y) > 5; [x, y] = [x >> 1, y >> 1]) chain.push({ a: target(x, y), b: target(x, y) });
    }
    function finish({ bloom = 0.6, gain = 1, spread = 0.62, soft = !!canvas.dataset.soft } = {}) {
      if (!bloom) return pass(last, { uTex: scene, uGlow: scene, uBloom: 0, uGain: gain, uLight: light ? 0.75 : 0, uSoft: soft ? 1 : 0 }, null);
      let from = scene;
      chain.forEach(({ a }, i) => { pass(down, { uTex: from, uPix: [1 / from.w, 1 / from.h], uFirst: i ? 0 : 1 }, a); from = a; });
      for (let i = chain.length - 2; i >= 0; i--) { pass(up, { uTex: from, uSharp: chain[i].a, uPix: [1 / from.w, 1 / from.h], uMix: spread }, chain[i].b); from = chain[i].b; }
      pass(last, { uTex: scene, uGlow: from, uBloom: bloom, uGain: gain, uLight: light ? 0.75 : 0, uSoft: soft ? 1 : 0 }, null);
    }
    const shader = (body, common = I42.gl.common) => {
      const item = program(`${common}\n${body}\nout vec4 o;\nvoid main() { o = render((gl_FragCoord.xy - uSpot.xy) / uSpot.z); }`);
      return (uniforms, to = scene) => pass(item, uniforms, to);
    };
    const raw = (body, common = I42.gl.common) => { const item = program(`${common}\n${body}`); return (uniforms, to = scene) => pass(item, uniforms, to); };
    const close = () => gl.getExtension("WEBGL_lose_context")?.loseContext();
    return { gl, canvas, shader, raw, mesh, target, free, image, picture, images, size, finish, ready, close, get scene() { return scene; }, settled: () => ready() && Object.values(images).every(({ ok }) => ok) };
  }

  I42.gl = { open, common: "" };

  // Les designs : I42.signature.add("mercure", { time, span, ground, make(G, "frame" | "arrive") => (s) => dessiner }).
  // colour : sa couleur à lui, montrée dans le menu ; fine : le cadre est dessiné plus grand puis réduit, pour des bords bien lisses.
  const clamp = (n, low = 0, high = 1) => Math.max(low, Math.min(high, n));
  const ease = {
    in: (x) => x ** 3, out: (x) => 1 - (1 - x) ** 3, both: (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2),
    fast: (x) => (x >= 1 ? 1 : 1 - 2 ** (-10 * x)), back: (x, over = 1.7) => 1 + (over + 1) * (x - 1) ** 3 + over * (x - 1) ** 2,
  };
  // Un long calcul coupé en étapes (une fonction génératrice) : rend une fonction qui avance pendant « ms » au plus, et dit si tout est fini.
  const work = (steps) => { let done = false; return (ms = Infinity) => { const end = performance.now() + ms; while (!done && performance.now() < end) done = steps.next().done; return done; }; };
  I42.signature = { all: {}, tools: { clamp, ease, work, seg: (p, from, to) => clamp((p - from) / (to - from)), mix: (a, b, k) => a + (b - a) * k }, add(name, design) { this.all[name] = design; } };
})();
