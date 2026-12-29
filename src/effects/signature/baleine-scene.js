// Baleine céleste : la scène. Un soleil géant qui se couche, des nuages peints, une mer qui sert de miroir, la barque.
// Le ciel est peint une fois, par petites étapes ; ensuite seuls bougent l'eau, la baleine, la fille et les étoiles.
(() => {
  const I42 = globalThis.I42, A = I42.signature.anime, B = I42.signature.baleine;
  const { SEA } = B;

  // ---------- La plaque peinte ----------
  const PLATE = () => /* glsl */ `${B.PAINT} uniform sampler2D uSky, uBack, uMain; uniform vec4 uBox; uniform vec3 uSunAt; out vec4 o;
vec3 dusk(float y) { vec3 c = mix(hex(0xffd79a), hex(0xffa27a), smoothstep(.0, .13, y)); c = mix(c, hex(0xf0607f), smoothstep(.10, .30, y)); c = mix(c, hex(0xa13c92), smoothstep(.27, .50, y)); c = mix(c, hex(0x51297f), smoothstep(.46, .72, y)); return mix(c, hex(0x1d1450), smoothstep(.66, 1.02, y)); }
vec4 cloud(sampler2D tex, vec2 p, float far) {
  vec2 uv = (p - uBox.xy) / uBox.zw; vec4 b = texture(tex, uv); if (b.a < .02) return vec4(0); vec3 v = b.xyz / b.a, n = vec3(v.xy, sqrt(max(0., 1. - dot(v.xy, v.xy)))); vec2 to = uSunAt.xy - p; float d = length(to);
  // Le soleil est derrière : il allume les bords tournés vers lui, le reste est mauve ; le ciel violet refroidit les sommets.
  float k = dot(n, normalize(vec3(to / d * vec2(.8, .55) + vec2(0., .42), .16))) + (v.z - .9) * .42, up = n.y * .5 + .5, near = smoothstep(1.7, .25, d);
  vec3 dark = mix(hex(0x46266f), hex(0x5d3a94), up), half_ = mix(hex(0x7a3d8f), hex(0xa24f98), near), lit = mix(hex(0xd8668f), hex(0xff9a86), near), top = mix(hex(0xff9f8c), hex(0xffe6b8), near);
  vec3 c = mix(dark, half_, cut(.12, k, .03)); c = mix(c, lit, cut(.42, k, .018)); c = mix(c, top, cut(.70, k, .016)); vec2 e = to / d * .0075;
  c = mix(c, mix(hex(0xffc58f), hex(0xfff3cf), near), (1. - smoothstep(.2, .6, texture(tex, uv + e / uBox.zw).a)) * cut(.10, k, .05));
  float low = smoothstep(${(SEA + 0.30).toFixed(2)}, ${SEA.toFixed(2)}, p.y); c = mix(c, dusk((p.y - ${SEA}) / .70), low * mix(.62, .72, far) + far * .22); return vec4(c, 1.) * smoothstep(.35, .62, b.a);
}
void main() { vec2 p = uBox.xy + gl_FragCoord.xy / uRes * uBox.zw; vec4 s = texture(uSky, fract(gl_FragCoord.xy / uRes)); s /= max(s.a, .01); vec2 to = p - uSunAt.xy; float d = length(to);
  float y = (p.y - ${SEA}) / .70; vec3 c = dusk(y + s.x * .08 - .10 * exp(-d * d * 7.)) + (s.y - .5) * .03;
  // Le soleil : un disque plein, deux auréoles posées en aplat.
  c = mix(c, hex(0xffb487), cut(d + s.x * .012, uSunAt.z * 1.62, .006) * .30); c = mix(c, hex(0xffcf96), cut(d + s.x * .010, uSunAt.z * 1.26, .005) * .42);
  vec3 sun = mix(hex(0xffb277), hex(0xfff6d8), smoothstep(-.75, .35, to.y / uSunAt.z)); c = mix(c, sun, smoothstep(.0016, -.0016, d - uSunAt.z));
  // De longs voiles, coupés net, devant le soleil et dans le haut du ciel.
  for (int i = 0; i < 7; i++) { float f = float(i), h = hash(f + 21.), at = ${SEA} + .10 + .075 * f + .02 * h, x = p.x + (h - .5) * 3.4, l = .30 + .55 * hash(f + 4.), th = .0085 * (.6 + h) * sqrt(max(0., 1. - x * x / l / l)); float w = noise(vec2(p.x * 9., f * 3.)) * .5 + .6; c = mix(c, mix(dusk(y * .6), hex(0xfff0cc), .20 + .28 * smoothstep(.7, .0, d)), smoothstep(.0015, -.0015, abs(p.y - at - .006 * sin(p.x * 5. + f)) - th * w) * smoothstep(.0, .002, th) * .75); }
  // Les étoiles du haut du ciel.
  for (int i = 0; i < 2; i++) { float g = i == 0 ? 38. : 15.; vec2 z = p * g, id = floor(z), q = z - id - .2 - .6 * hash2(id + float(i) * 31.); float r = hash(id + 5.), on = step(i == 0 ? .55 : .86, hash(id + 9.)), size = (i == 0 ? .05 : .045) * (.5 + r); float a = smoothstep(size, size * .5, length(q)); if (i == 1) a = max(a, spark(q, .20)); c = mix(c, hex(0xfff2dc), min(a, 1.) * on * smoothstep(.46, .86, y)); }
  vec4 k = cloud(uBack, p, 1.); c = c * (1. - k.a) + k.rgb * k.a; k = cloud(uMain, p, 0.); c = c * (1. - k.a) + k.rgb * k.a; o = vec4(pose(c), 1.); }`;

  // ---------- L'image ----------
  // uDark : la nuit qui tombe quand elle passe devant le soleil ; uWet : l'eau cache encore ce qui est sous la ligne.
  B.SCENE = () => /* glsl */ `${B.PAINT}${B.WATER}
uniform sampler2D uPlate, uWhale, uGirl; uniform vec4 uBox, uView, uGirlAt; uniform vec3 uSunAt, uCam; uniform float uDark, uWet, uLine, uSwell, uWhaleOn; uniform vec2 uLamp;
vec3 plate(vec2 p) { p.y = max(p.y, ${SEA + 0.002}); return textureLod(uPlate, (p - uBox.xy) / uBox.zw, 0.).rgb; }
vec4 whale(vec2 p) { vec2 u = (p - uView.xy) / uView.zw; return u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1. ? vec4(0) : textureLod(uWhale, u, 0.); }
vec4 girl(vec2 p) { vec2 u = (p - uGirlAt.xy) / uGirlAt.zw; if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) return vec4(0); vec4 g = textureLod(uGirl, u, max(0., log2(float(textureSize(uGirl, 0).y) * uView.w / (uGirlAt.w * uRes.y)))); return g.a < .01 ? vec4(0) : vec4(pose(g.rgb), 1.) * g.a; }
vec3 night(vec3 c) { return mix(c, c * vec3(.20, .26, .62) + pose(hex(0x140f45)) * .5, uDark); }
vec3 scene(vec2 sp) {
  vec2 c0 = uView.xy + uView.zw * .5, p = c0 + (sp - c0) / uCam.z + uCam.xy * .15; vec3 c;
  if (p.y > ${SEA}) c = night(plate(p));
  else {
    float dy = ${SEA} - p.y, far = 1. / (dy * 9. + .10), x = (p.x - uSunAt.x) * far; vec2 g = vec2(x * 3.4, far * 7.5);
    // Une eau presque plate : des rides en amande, plus serrées vers l'horizon.
    float a = noise(vec2(g.x * 1.2 + uT * .10, g.y * 2.2 - uT * .35)), b = noise(vec2(g.x * 3.1 - uT * .16, g.y * 5. + uT * .5)), wave = (a - .5) * .7 + (b - .5) * .45;
    vec2 at = c0 + (vec2(p.x + wave * .055 * (.25 + dy * 3.), ${SEA} + dy * (1.12 + wave * .55)) - c0);
    c = night(plate(at)); vec4 w = uWhaleOn > .5 ? whale(vec2(p.x + wave * .05, 2. * uLine - p.y + wave * .06)) : vec4(0); w *= smoothstep(-.02, .01, uLine - p.y); c = mix(c, w.rgb / max(w.a, .01) * .62, w.a * .72);
    c = mix(c * vec3(.86, .74, .98), pose(hex(0x2b1a66)), smoothstep(.02, .30, dy) * .62);
    // Les éclats : un chemin de soleil au milieu, des filets froids ailleurs.
    float lane = smoothstep(.34, .0, abs(p.x - uSunAt.x) - .10 - dy * .20), glint = b * .6 + a * .5; c = mix(c, pose(mix(hex(0xff9f7e), hex(0xffe9b8), cut(.70, glint, .02))), cut(mix(.86, .555, lane), glint, .012) * (1. - uDark * .85) * mix(.35, .92, lane));
    c = mix(c, pose(water(2.6)), cut(.70, noise(vec2(g.x * 1.7 + 30. + uT * .08, g.y * 3.4 - uT * .2)), .012) * .42 * smoothstep(.0, .08, dy));
    // Sous la surface, une lueur monte ; autour de la barque, des ronds.
    vec2 q = vec2(p.x - uSwell_x, (p.y - uLine) * 3.1); float r = length(q); float up = uSwell * smoothstep(.46, .05, r + (a - .5) * .12 + (b - .5) * .10); c = mix(c, pose(water(2.)), cut(.20, up, .02) * .55); c = mix(c, pose(water(3.)), cut(.52, up, .02) * .6); c = mix(c, pose(water(4.)), cut(.60, up * (.34 + .95 * b), .012) * .85);
    q = vec2(p.x - uGirlAt.x - uGirlAt.z * .5, (p.y - uGirlAt.y - uGirlAt.w * .125) * 3.6) / uGirlAt.z; r = length(q); float ring = abs(fract(r * 3.6 - uT * .26) - .5) * 2.; c = mix(c, pose(water(3.6)), smoothstep(.86 + .07 * r, .95 + .03 * r, ring + (b - .5) * .07) * smoothstep(1.0, .45, r) * .55);
    vec4 m = girl(vec2(p.x + wave * .03, 2. * (uGirlAt.y + uGirlAt.w * .115) - p.y + wave * .02)); c = mix(c, m.rgb / max(m.a, .01) * .55, m.a * .60 * smoothstep(.0, .02, uGirlAt.y + uGirlAt.w * .13 - p.y));
  }
  if (uWhaleOn > .5) { vec4 w = whale(sp) * mix(1., smoothstep(uLine - .004, uLine + .004, sp.y + .006 * sin(sp.x * 60. + uT * 5.)), uWet); c = c * (1. - w.a) + w.rgb; }
  vec4 s = splash((sp - uView.xy) / uView.zw, uSunAt.xy - sp); { float x_ = sp.x - uSwell_x, sea_ = uLine - .050 * sqrt(max(0., 1. - x_ * x_ * 7.)) + .010 * noise(vec2(sp.x * 40., uT * 4.)); s *= smoothstep(sea_ - .002, sea_ + .002, sp.y); } c = c * (1. - s.a) + night(s.rgb) * s.a;
  vec4 g = girl(sp); c = c * (1. - g.a) + mix(g.rgb, g.rgb * vec3(.62, .66, .95), uDark * .7);
  float l = length(sp - uLamp) / uGirlAt.z; c += pose(hex(0xffc37a)) * (.20 * smoothstep(.13, .0, l) + .07 * smoothstep(.34, .0, l)) * (1. + uDark); return c;
}`.replace("uSwell, uWhaleOn;", "uSwell, uSwell_x, uWhaleOn;");

  // plan : { box, size, fine, back, main, sun, seed, girl } ; rend les textures, prêtes après ready().
  B.stage = (G, plan, more = []) => {
    const P = A.painter(G, plan.fine), plate = G.raw(PLATE()), L = {}, [bw, bh] = plan.size, sheet = B.girlSheet(plan.girl), gl = G.gl; let drawn = null; const tiny = G.target(8, 8), rest = new Float32Array(4);
    const done = () => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, tiny.fbo); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, rest); };
    const uniforms = () => ({ uPlate: L.plate, uGirl: L.girl, uBox: plan.box, uSunAt: plan.sun });
    const steps = [
      () => pose(0, {}), () => { L.sky = P.sky(bw, bh); }, () => { L.back = P.cloud(plan.back, plan.seed + 2, plan.box, bw, bh); }, () => { L.main = P.cloud(plan.main, plan.seed, plan.box, bw, bh); }, () => P.done(),
      () => { L.plate = G.target(bw, bh); plate({ uSky: L.sky, uBack: L.back, uMain: L.main, uBox: plan.box, uSunAt: plan.sun }, L.plate); for (const k of ["sky", "back", "main"]) { G.free(L[k]); delete L[k]; } }, ...more.map((go) => () => go(uniforms(), tiny)),
    ];
    function* build() { while (!G.ready()) yield; for (const step of steps) { step(); done(); yield; } }
    function pose(t, how) {
      const now = Math.floor(t * 12); if (now === drawn && L.girl) return; drawn = now; B.girl(sheet, { t: now / 12, ...how });
      if (!L.girl) { L.girl = G.picture(sheet.canvas); return; }
      gl.bindTexture(gl.TEXTURE_2D, L.girl.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, sheet.canvas); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
    }
    return { pose, uniforms, ready: I42.signature.tools.work(build()) };
  };
  // Où poser la feuille de la fille : ses pieds en (x, y), haute de k.
  B.girlAt = (x, y, k) => { const b = B.girlBox; return [x + b.x * k, y + b.y * k, b.w * k, b.h * k]; };
})();
