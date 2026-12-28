// Signature « Morpho » : l'aile et son vol. Le dessin (contour, nervures, taches, ocelles du dessous) est fait une fois sur une toile 2D ;
// le bleu, lui, n'est pas une couleur : comme chez le vrai morpho, il naît de l'angle entre l'aile, la lumière et l'œil.
(() => {
  const I42 = globalThis.I42;
  const SIDE = 512;
  const FORE = "M10 236C70 150 210 52 372 26C420 18 462 26 474 52C484 82 452 130 420 184C400 220 392 262 372 292C346 318 260 300 170 278C100 262 50 256 10 246Z";
  const HIND = "M8 240C90 244 230 262 330 288C372 300 392 330 384 362C378 380 366 384 366 396C366 412 346 416 342 428C336 446 314 444 306 456C296 470 274 464 262 474C246 486 226 474 210 480C180 490 150 478 128 456C84 410 40 340 14 280Z";
  const VEINS = {
    fore: ["M12 238C120 160 240 90 440 44", "M12 240C150 180 280 120 462 80", "M150 178C240 160 340 140 446 118", "M150 180C250 190 330 180 428 160", "M145 186C240 220 320 220 408 204", "M130 196C210 240 290 256 390 246", "M20 242C140 252 250 276 370 284"],
    hind: ["M12 246C120 262 240 280 376 330", "M110 270C200 300 290 330 384 362", "M108 274C190 330 260 370 352 412", "M104 278C160 340 220 400 306 452", "M96 280C130 350 170 410 232 474", "M40 262C60 330 100 400 160 474"],
  };
  // Trois canaux : rouge, où il y a de l'aile ; vert, où elle brille (dessus) ou s'éclaircit (dessous) ; bleu, les taches claires.
  function art() {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIDE * 2;
    const c = canvas.getContext("2d", { willReadFrequently: false });
    c.fillStyle = "#000"; c.fillRect(0, 0, SIDE * 2, SIDE * 2);
    const [fore, hind] = [new Path2D(FORE), new Path2D(HIND)];
    const dots = (list, color) => { c.fillStyle = color; for (const [x, y, r, q = r] of list) { c.beginPath(); c.ellipse(x, y, r, q, 0, 0, 7); c.fill(); } };
    const lines = (list, color, width) => { c.strokeStyle = color; c.lineWidth = width; c.lineCap = "round"; for (const d of list) c.stroke(new Path2D(d)); };
    const within = (shape, paint) => { c.save(); c.clip(shape); paint(); c.restore(); };
    const soft = (blur, paint) => { c.save(); c.filter = `blur(${blur}px)`; paint(); c.restore(); };
    const inner = (shape, x, y, k) => { c.save(); c.translate(x, y); c.scale(k, k); c.translate(-x, -y); c.fill(shape); c.restore(); };

    // ---------- Dessus : le bleu, bordé de noir ----------
    const top = (shape, veins, reach, from) => {
      c.globalCompositeOperation = "source-over"; c.fillStyle = "#f00"; c.fill(shape);
      c.globalCompositeOperation = "lighter";
      within(shape, () => { c.fillStyle = "#0f0"; soft(9, () => inner(shape, ...from, reach)); });
      c.globalCompositeOperation = "multiply"; within(shape, () => { lines(veins, "#f56f", 3.4); lines(veins, "#f8bf", 7); });
      c.globalCompositeOperation = "lighter";
    };
    top(hind, VEINS.hind, 0.84, [40, 268]);
    dots([[352, 340, 5], [340, 372, 5.5], [318, 404, 5.5], [288, 432, 5], [252, 450, 5], [214, 460, 4.5], [366, 352, 3], [350, 390, 3], [322, 424, 3], [292, 448, 3]], "#00f");
    c.save(); c.globalCompositeOperation = "source-over"; c.filter = "blur(10px)"; c.fillStyle = "#400"; within(hind, () => { c.translate(0, 12); c.fill(fore); }); c.restore(); // l'aile de devant fait de l'ombre à l'autre
    top(fore, VEINS.fore, 0.80, [30, 232]);
    dots([[446, 66, 8, 6], [424, 96, 7, 5], [436, 126, 5], [416, 156, 5], [402, 190, 5], [392, 224, 4.5], [380, 258, 4.5], [456, 90, 3.5], [440, 148, 3], [420, 184, 3], [404, 236, 3]], "#00f");
    dots([[352, 60, 26, 7]], "#009");

    // ---------- Dessous : une écorce brune et ses ocelles ----------
    c.translate(SIDE, 0);
    const eye = (x, y, r) => { c.globalCompositeOperation = "source-over"; dots([[x, y, r * 1.35]], "#f60"); dots([[x, y, r * 1.12]], "#fb9"); dots([[x, y, r * 0.86]], "#f00"); dots([[x - r * 0.18, y - r * 0.12, r * 0.24]], "#fff"); };
    const under = (shape, veins, bands) => {
      c.globalCompositeOperation = "source-over"; c.fillStyle = "#f40"; c.fill(shape);
      within(shape, () => { for (const [d, color, width, blur] of bands) soft(blur, () => lines([d], color, width)); lines(veins, "#f20", 3); });
    };
    under(hind, VEINS.hind, [["M150 250C170 330 160 400 120 470", "#f90", 26, 7], ["M392 320C370 420 270 480 130 480", "#fa1", 14, 3], ["M372 310C340 400 260 450 130 452", "#f10", 8, 2]]);
    eye(300, 334, 25); eye(262, 390, 20); eye(196, 424, 23);
    under(fore, VEINS.fore, [["M210 90C230 150 220 220 200 300", "#f90", 24, 7], ["M452 40C420 140 380 230 372 300", "#fa1", 16, 3], ["M420 50C394 140 356 220 346 292", "#f10", 8, 2]]);
    eye(352, 122, 22); eye(330, 190, 17); eye(304, 246, 13);
    c.setTransform(1, 0, 0, 1, 0, SIDE);

    // ---------- Le corps et ses antennes ----------
    c.globalCompositeOperation = "source-over";
    lines(["M250 150C236 90 206 44 176 18", "M262 150C276 90 306 44 336 18"], "#f40", 5);
    dots([[174, 16, 7, 10], [338, 16, 7, 10]], "#f60");
    const fur = (x, y, w, h) => { const g = c.createLinearGradient(x - w, 0, x + w, 0); for (const [at, color] of [[0, "#f10"], [0.35, "#f90"], [0.6, "#f50"], [1, "#f00"]]) g.addColorStop(at, color); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, 7); c.fill(); };
    fur(256, 372, 15, 92); fur(256, 236, 25, 58); fur(256, 166, 17, 19);
    lines(Array.from({ length: 9 }, (_, i) => `M243 ${316 + i * 15}Q256 ${322 + i * 15} 269 ${316 + i * 15}`), "#f10", 3);
    return canvas;
  }

  // Un papillon : deux ailes souples (une grille chacune) et un corps. aPart : place dans l'aile, puis -1 ou 1 pour le côté, 0 pour le corps.
  const [NU, NV] = [6, 4], EACH = (NU + 1) * (NV + 1) * 2 + 4;
  function swarm(list) { // list : [[quatre nombres], [quatre nombres]] par papillon, rendus tels quels à la feuille de pose
    const each = EACH, part = new Float32Array(list.length * each * 3), one = new Float32Array(list.length * each * 4), two = new Float32Array(list.length * each * 4), index = [];
    list.forEach(([a, b], n) => {
      let k = n * each;
      const put = (x, y, side) => { part.set([x, y, side], k * 3); one.set(a, k * 4); two.set(b, k * 4); k++; };
      for (const side of [-1, 1]) {
        const base = k;
        for (let y = 0; y <= NV; y++) for (let x = 0; x <= NU; x++) put(x / NU, y / NV, side);
        for (let y = 0; y < NV; y++) for (let x = 0; x < NU; x++) { const i = base + y * (NU + 1) + x, j = i + NU + 1; index.push(i, i + 1, j, i + 1, j + 1, j); }
      }
      const base = k;
      for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) put(x, y, 0);
      index.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    });
    return { aPart: [3, part], aOne: [4, one], aTwo: [4, two], index: [1, new Uint32Array(index)] };
  }
  // pose : le code qui place un papillon, « void pose(out vec3 at, out float size, out float head, out float lift, out vec2 tilt) ».
  // at en pixels (z vers toi), size : longueur d'une aile, head : direction, lift : angle des ailes (0 à plat, 1.5 fermées), tilt : penché.
  const vertex = (pose) => /* glsl */ `${I42.gl.common}
in vec3 aPart; in vec4 aOne, aTwo; uniform vec2 uSize; out vec2 vArt; out vec3 vTop, vAlong; out vec4 vMore;
${pose}
mat3 lean(vec2 t) { float a = cos(t.x), b = sin(t.x), c = cos(t.y), d = sin(t.y); return mat3(c, 0, -d, 0, 1, 0, d, 0, c) * mat3(1, 0, 0, 0, a, b, 0, -b, a); }
void main() {
  vec3 at; float size, head, lift; vec2 tilt; pose(at, size, head, lift, tilt);
  vec3 p, top = vec3(0, 0, 1), along = vec3(1, 0, 0); vec2 art;
  if (aPart.z == 0.) { p = vec3((aPart.x - .5) * .92, (aPart.y - .5) * .92 + .03, .035); art = vec2(aPart.x * .5, aPart.y * .5); }
  else {
    float x = aPart.x * .96, bend = lift + .28 * x * x * sin(lift * 1.3 + .4); // le bout de l'aile traîne un peu
    p = vec3(x * cos(bend) * aPart.z, aPart.y - .54, x * sin(bend)); top = vec3(-sin(bend) * aPart.z, 0, cos(bend)); along = vec3(cos(bend) * aPart.z, 0, sin(bend));
    art = vec2(aPart.x * .5, .5 + aPart.y * .5);
  }
  mat3 m = lean(tilt); float c = cos(head), s = sin(head); mat3 r = mat3(c, s, 0, -s, c, 0, 0, 0, 1); p = r * (m * p) * size; vTop = r * (m * top); vAlong = r * (m * along);
  at += p; float zoom = 1600. / max(260., 1600. - at.z); vec2 to = (at.xy - uSize * .5) * zoom + uSize * .5;
  // Deux papillons ne se traversent jamais : chacun a son étage, plus haut quand il vole vers toi.
  float floor_ = float(gl_VertexID / ${EACH}) + .5 + clamp(p.z / size, -1., 1.) * .4; gl_Position = vec4(to / uSize * 2. - 1., -clamp((at.z - p.z) / 1500., 0., 1.) * .5 - floor_ / 2400., 1.); if (size < .5) gl_Position = vec4(2, 2, 2, 1);
  vArt = art; vMore = vec4(aPart.z, fract(aTwo.w * 7.31), aPart.x, zoom);
}`;
  const FRAGMENT = /* glsl */ `
in vec2 vArt; in vec3 vTop, vAlong; in vec4 vMore; uniform sampler2D uArt; uniform vec2 uLook; uniform float uDim; out vec4 o;
void main() {
  vec3 n = normalize(vTop), sun = normalize(vec3(-.45 + uLook.x * .9, .60 + uLook.y * .8, .72)); bool under = n.z < 0.; vec2 at = vArt; if (vMore.x != 0. && under) at.x += .5;
  vec4 a = texture(uArt, at); float cover = clamp((a.r - .5) / max(fwidth(a.r), .02) + .5, 0., 1.); if (cover < .02) discard;
  if (under) n = -n; n = normalize(n + vec3(vec2(noise(vArt * 13.), noise(vArt * 13. + 5.)) - .5, 0) * .38 * step(.5, abs(vMore.x))); vec3 h = normalize(sun + vec3(0, 0, 1)), c; float d = max(dot(n, sun), 0.);
  if (vMore.x == 0.) c = mix(vec3(.005, .005, .008), vec3(.060, .050, .048), a.g) * (.35 + d);
  else if (under) { c = mix(vec3(.045, .022, .012), vec3(.42, .27, .15), a.g * a.g) + vec3(.55, .46, .32) * a.b * .8; c *= .22 + .85 * d + .10 * noise(vArt * 400.); }
  else {
    // Les écailles : des milliers de lamelles. De face, un bleu électrique ; de biais, il vire au violet puis s'éteint.
    float face = n.z, gleam = pow(max(dot(n, h), 0.), 9.), scale = .82 + .36 * noise(vec2(vArt.x * 90., vArt.y * 900.)), turn = clamp(face * 1.5 - .55 + (vMore.y - .5) * .22 + a.g * .10, 0., 1.);
    vec3 blue = mix(vec3(.075, .010, .36), mix(vec3(.004, .055, .62), vec3(.012, .27, 1.02), smoothstep(.45, 1., turn)), smoothstep(.05, .6, turn));
    float t = max(luma(uTint.rgb), .04); vec3 own = uTint.rgb / max(t, max(uTint.r, max(uTint.g, uTint.b)) * .55) * .42; own = mix(own * vec3(.45, .28, .50), own, turn); blue = mix(blue, own, uTint.a);
    float mine = a.g * a.g * mix(.55, 1.1, smoothstep(.0, .55, vMore.z)); c = blue * mine * scale * (.13 + 1.45 * gleam) + vec3(.008, .008, .012) + vec3(.05, .06, .09) * pow(max(dot(n, h), 0.), 24.) * (1. - a.g);
    c += vec3(.80, .88, 1.) * a.b * (.25 + .75 * d) * .85; c += blue * pow(max(dot(n, h), 0.), 60.) * mine * 1.3;
  }
  c *= mix(.45, 1., smoothstep(0., .16, vMore.z + step(vMore.x, 0.) * step(0., vMore.x))) * uDim; // creux au ras du corps
  o = vec4(c * cover, cover);
}`;
  I42.signature.morpho = { art, swarm, vertex, FRAGMENT };
})();
