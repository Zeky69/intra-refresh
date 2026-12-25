// Signature « Reactor » : un réacteur mécanique en métal brossé. À l'arrivée, l'écran est fermé par un iris de lames ; le cœur s'allume,
// l'anneau se déverrouille cran par cran, les lames s'ouvrent, et le cœur vient se poser autour de la photo.
(() => {
  const I42 = globalThis.I42;
  const { seg, mix, ease } = I42.signature.tools;
  const CODE = /* glsl */ `
uniform float uTurn, uLock, uPower, uCore, uIris, uOpen, uFull, uSwing; uniform vec2 uLook;
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
vec2 slice(vec2 p, float n, out float id) { float a = atan(p.y, p.x) / TAU * n; id = floor(a + .5); float f = (a - id) / n * TAU; return vec2(length(p), f * length(p)); }
float up(float d, float bevel) { return smoothstep(0., bevel, -d); } // le haut d'une pièce aux bords chanfreinés
vec3 glowHue() { return mix(vec3(.10, .92, 1.), uTint.rgb / max(luma(uTint.rgb), .05) * .55, uTint.a); }
// Le métal brossé : le reflet s'étire en travers des rayures, comme sur une vraie pièce tournée.
vec3 metal(vec3 n, vec3 eye, vec2 across, float rough, vec3 base) {
  vec3 c = vec3(0); float total = 0.;
  for (int i = -2; i <= 2; i++) { float k = float(i) * .5, w = exp(-k * k * 1.6); vec3 r = reflect(eye, normalize(n + vec3(across * k * .34, 0.))); r.xz = rot(.9 + uLook.x * .6) * r.xz; r.yz = rot(-.35 + uLook.y * .4) * r.yz; c += studio(r, rough) * w; total += w; }
  vec3 soft = n; soft.xz = rot(.9 + uLook.x * .6) * soft.xz; soft.yz = rot(-.55) * soft.yz; // la part mate, qui donne son corps à la pièce
  return c / total * base + base * studio(soft, .92) * .55;
}
// La hauteur des pièces de l'anneau ; kind dit de quoi elles sont faites.
float ring(vec2 p, out float kind, out float light) {
  float far = length(p), h = 0., id; kind = 0.; light = 0.;
  float lip = abs(far - 1.035) - .032; h = max(h, up(lip, .022) * .055);
  float canal = abs(far - 1.10) - .030; if (canal < 0.) light = 1.;
  // L'anneau mobile : douze blocs, une fente sur deux allumée.
  vec2 q = slice(rot(uTurn) * p, 12., id); float block = box(q - vec2(1.215, 0), vec2(.075, .262), .02);
  float a = up(block, .022) * .10; a -= up(box(q - vec2(1.215, 0), vec2(.036, .16), .012), .014) * .034;
  if (mod(id + 12., 2.) < .5) { float slot = box(q - vec2(1.215, 0), vec2(.011, .10), .01); if (slot < 0.) light = max(light, .9); } else { float r = min(length(q - vec2(1.215, .10)), length(q - vec2(1.215, -.10))); a += (up(r - .024, .010) - 1.7 * up(r - .012, .007)) * .018; }
  if (a > h) { h = a; kind = 1.; }
  // La couronne fixe, gravée de repères.
  float rim = abs(far - 1.375) - .062, b = up(rim, .022) * .085; vec2 g = slice(p, 48., id); float long_ = mod(id + 48., 4.) < .5 ? .034 : .018;
  b -= up(box(g - vec2(1.375 + .040 - long_, 0), vec2(long_, .0065), .003), .008) * .03 * step(rim, 0.);
  if (b > h) { h = b; kind = 2.; }
  // Trois mâchoires qui tiennent le tout, et leurs vérins.
  vec2 c = slice(rot(.5236 + uLock * .35) * p, 3., id); c.x -= .10 * (1. - uLock);
  float arm = box(c - vec2(1.36, 0), vec2(.145, .155 - .22 * (c.x - 1.28)), .03), d = up(arm, .028) * .17;
  d -= up(box(c - vec2(1.39, 0), vec2(.066, .068), .02), .016) * .05; float eye = length(c - vec2(1.39, 0)) - .030; if (eye < 0. && d > h) light = 1.6;
  float bolt = length(vec2(c.x - 1.275, abs(c.y) - .108)); d += (up(bolt - .022, .009) - 1.8 * up(bolt - .010, .006)) * .02;
  if (d > h) { h = d; kind = 3.; if (eye >= 0.) light = 0.; } else if (kind == 1. && light == 1. ) light = canal < 0. ? 1. : light;
  return h;
}
vec4 machine(vec2 p) {
  float far = length(p), e = max(1.1 / uSpot.z, .004), kind, light, k2, l2;
  if (far > 1.72 || far < .94) return vec4(0);
  float h = ring(p, kind, light); vec2 s = vec2(ring(p + vec2(e, 0), k2, l2) - ring(p - vec2(e, 0), k2, l2), ring(p + vec2(0, e), k2, l2) - ring(p - vec2(0, e), k2, l2)) / (2. * e);
  float cover = smoothstep(.0, .012, h), dark = 0.;
  vec3 n = normalize(vec3(-s * .30, 1.)), eye = normalize(vec3(p * .34, -1.)); vec2 way = p / far;
  // Les pièces hautes font de l'ombre aux basses.
  for (int i = 1; i <= 5; i++) { float t = float(i) * .028; dark += max(0., ring(p + vec2(-.55, .83) * t, k2, l2) - h - t * .55); }
  float shade = exp(-dark * 9.), grain = noise(vec2(far * 210., atan(p.y, p.x) * 3.)) - .5;
  vec3 base = kind == 1. ? vec3(.60, .62, .66) : kind == 2. ? vec3(.17, .18, .20) : kind == 3. ? vec3(.80, .81, .85) : vec3(.24, .25, .27);
  base *= 1. + grain * .22;
  vec3 c = metal(normalize(n + vec3(way * grain * .07, 0)), eye, way, .30, base) * shade;
  c += base * .018;
  // La lumière du canal lèche les pièces voisines.
  vec3 hue = glowHue(); float near = exp(-abs(far - 1.10) * 11.), pulse = .72 + .28 * sin(uT * 2.2) , run = pow(.5 + .5 * cos(atan(p.y, p.x) * 3. - uT * 2.6), 10.);
  c += hue * near * uPower * base * (.35 + .8 * max(0., dot(n.xy, way * sign(1.10 - far)))) * (pulse + run);
  float bed = smoothstep(.030, .012, abs(far - 1.10));
  if (light > 0. && (kind == 0. || light != 1.)) { float plasma = .6 + .8 * noise(vec3(way * 9., uT * 2.4)); c = mix(c, vec3(.01), .8) + (hue * 2.4 + vec3(.9) * bed) * light * uPower * (pulse * plasma + run * 1.6); cover = 1.; }
  cover = max(cover, smoothstep(1.0, 1.02, far) * smoothstep(1.44, 1.42, far));
  float outside = smoothstep(1.62, 1.40, far) * .45 * smoothstep(1.0, 1.05, far); // ombre portée sur la page
  cover *= smoothstep(.985, 1.0, far);
  return vec4(c * cover, max(cover, outside));
}
// L'iris : neuf lames courbes, chacune posée sur la précédente.
vec4 iris(vec2 px) {
  vec2 p = (px - uRes * .5) / (uRes.y * .5); const float N = 9., CURVE = 2.6; float best = -1., d = 0., after = -9.; vec2 dir = vec2(1, 0);
  for (int i = 0; i < 9; i++) {
    float a = float(i) / N * TAU + uSwing, b = a + TAU / N; vec2 n = vec2(cos(a), sin(a)), m = vec2(cos(b), sin(b));
    float mine = length(p + n * (CURVE - uIris)) - CURVE, next = length(p + m * (CURVE - uIris)) - CURVE;
    if (mine > 0. && next <= 0.) { best = float(i); d = mine; after = next; dir = normalize(p + n * (CURVE - uIris)); }
  }
  if (best < 0.) { float gap = 9.; for (int i = 0; i < 9; i++) { float a = float(i) / N * TAU + uSwing; vec2 n = vec2(cos(a), sin(a)); gap = min(gap, -(length(p + n * (CURVE - uIris)) - CURVE)); } return vec4(0, 0, 0, exp(-gap * 9.) * .7 * uFull); }
  vec2 along = vec2(-dir.y, dir.x), q = vec2(atan(dir.y, dir.x) * CURVE, d); vec3 hue = glowHue(), eye = normalize(vec3(p * .42, -1.));
  float bevel = smoothstep(.022, .0, d), groove = abs(d - .20) - .006, seam = abs(d - .52) - .004, cut = abs(fract(q.x * 1.6 + best * .37) - .5) / 1.6 - .003; cut = d > .52 ? cut : 9.;
  float line = min(min(groove, seam), cut), dent = smoothstep(.007, .0, line);
  vec2 v = vec2(fract(q.x * 9.) - .5, (d - .36) * 9.); float vent = box(v, vec2(.20, .62), .18) / 9.; float on = step(.42, hash(floor(q.x * 1.1) + best * 7.)) ; dent = max(dent, smoothstep(.004, -.004, vent) * on);
  vec2 w = vec2(abs(fract(q.x * 1.6 + best * .37 + .5) - .5) / 1.6 - .045, d - .585); float bolt = length(w), stud = smoothstep(.017, .012, bolt) - smoothstep(.008, .005, bolt);
  float grain = noise(vec2(d * 330., q.x * 5.)) - .5, scuff = fbm(vec2(q.x * 2.2, d * 3.) + best * 5.);
  vec3 n = normalize(vec3(-dir * bevel * 1.1 + dir * grain * .05 + (dent > .01 && dent < .99 ? dir * .22 : vec2(0)) + normalize(w + 1e-4) * stud * step(.010, bolt) * .5, 1.));
  vec3 base = mix(vec3(.17, .18, .20), vec3(.30, .31, .34), hash(best * 3.1 + floor(d / .52) * 1.7)) * (.75 + scuff * .5) * (1. + grain * .25);
  vec3 c = metal(n, eye, dir, .34, base) * (1. - dent * .86) + base * .02;
  c *= mix(.22, 1., smoothstep(0., .20, -after)); // l'ombre de la lame suivante
  // La lumière du cœur sur les lames, et le filet d'énergie le long de chaque bord.
  vec2 to = (uSpot.xy - px) / (uRes.y * .5); float gone = length(to); vec3 lamp = normalize(vec3(to, .22));
  c += hue * uCore * base * (max(0., dot(n, lamp)) * 1.7 + pow(max(0., dot(reflect(eye, n), lamp)), 9.) * 3.) / (.12 + gone * gone * 2.6);
  float beam = exp(-pow((d - .20) / .007, 2.)), charge = uPower * (.25 + 1.6 * pow(.5 + .5 * cos(q.x * 1.3 - uT * 7. + best), 6.));
  c += hue * beam * charge * 1.9 + hue * exp(-abs(d - .20) * 26.) * charge * .10 * uPower;
  c += (hue + .5) * exp(-d * 60.) * uOpen * .9;
  return vec4(c, 1.);
}
vec4 render(vec2 p) {
  vec4 c = vec4(0); float far = length(p); vec3 hue = glowHue();
  if (uFull > .5) c = iris(gl_FragCoord.xy);
  float under = smoothstep(1.95, 1.3, far) * .6 * uFull; c.rgb *= 1. - under * step(.5, c.a);
  vec4 m = machine(p); c = m + c * (1. - m.a);
  if (uCore > 0. && far < 1.02) {
    // Le cœur : une boule de plasma dont les filaments tournent.
    float z = sqrt(max(0., 1. - far * far)); vec3 q = vec3(p, z); q.xz = rot(uT * .8) * q.xz; float swirl = fbm(q * 2.6 + fbm(q * 4. - uT * .9) * 1.6 - uT * .5), wire = pow(1. - abs(swirl * 2. - 1.), 7.);
    vec3 b = hue * (.06 + wire * 1.9 + pow(swirl, 3.) * 1.1) + vec3(1., 1., 1.) * (exp(-far * far * 9.) * 2. + pow(wire, 3.) * 1.6); float in_ = smoothstep(1.02, .985, far);
    c = mix(c, vec4(b * uCore * (.6 + .4 * uPower), 1.), in_ * min(1., uCore));
  }
  c.rgb += hue * uCore * exp(-max(0., far - 1.) * 1.5) * .07 * uPower;
  return c;
}`;

  // Un tour par crans : la pièce accélère, dépasse un peu, et se cale.
  const notch = (t, pace, step) => { const n = Math.floor(t / pace); return (n + ease.back(seg(t / pace - n, 0, 0.34), 2.2)) * step; };
  function path(p, s) {
    const land = ease.both(seg(p, 0.44, 0.88)), open = seg(p, 0.40, 0.94), big = Math.min(s.w, s.h) * 0.17;
    return {
      spot: { x: mix(s.w / 2, s.spot.x, land), y: mix(s.h / 2, s.spot.y, land) - Math.sin(land * Math.PI) * s.h * 0.04, r: mix(big, s.spot.r, land) },
      turn: ease.back(seg(p, 0.12, 0.24), 2) * 0.5236 - ease.back(seg(p, 0.25, 0.37), 2) * 1.0472 + ease.both(seg(p, 0.4, 0.95)) * 3.1416, lock: 1 - ease.back(seg(p, 0.30, 0.38)) * (1 - ease.both(seg(p, 0.8, 0.95))),
      power: seg(p, 0.02, 0.10) * (p < 0.1 ? 0.55 + 0.45 * Math.sin(p * 190) : 1), core: ease.out(seg(p, 0.03, 0.34)) * 1.0 * (1 - ease.both(seg(p, 0.72, 0.93))),
      iris: p < 0.4 ? -0.02 + 0.05 * ease.back(seg(p, 0.33, 0.39)) : 0.03 + ease.both(open) ** 1.35 * 2.5, swing: 0.2 + ease.both(open) * 1.1 + 0.05 * ease.back(seg(p, 0.33, 0.39)), open: seg(p, 0.33, 0.4),
    };
  }
  I42.signature.add("reacteur", {
    time: 1600, colour: "#2fd0d0", span: 1.95, fine: 1.9, ground: "#0b0c0e",
    make(G, kind) {
      G.image("studio", I42.studio);
      const full = kind === "arrive", draw = G.shader(CODE);
      return (s) => {
        const at = full ? path(s.p, s) : { spot: s.spot, turn: notch(s.t, 2.4, 0.5236), lock: 1, power: s.force, core: 0, iris: 9, swing: 0, open: 0 };
        draw(s.base({ uTurn: at.turn, uLock: at.lock, uPower: at.power, uCore: at.core, uIris: at.iris, uSwing: at.swing, uOpen: at.open, uFull: full ? 1 : 0, uLook: [s.look.x, s.look.y] }, at.spot));
        G.finish({ bloom: 0.3, gain: 1.15 });
      };
    },
  });
})();
