// Baleine céleste : le cadre. Elle porte la photo sur son dos ; derrière sa queue, un ruban d'eau et d'étoiles referme le cercle.
(() => {
  const I42 = globalThis.I42, B = I42.signature.baleine, { mix } = I42.signature.tools;
  B.LONG = 2.86; B.EYE = 12; // en rayons de photo
  const RING = 1.285, HEAD = -0.24; // le rayon du trajet, l'angle du museau
  B.turn = (t) => 0.045 * Math.sin(t * 0.62) + 0.02 * Math.sin(t * 1.37); // elle va et vient, à peine
  // Le cercle autour de la photo, dans le sens de la nage ; un peu plus large sous le ventre, qui est épais.
  B.ring = (from, to, turn, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(from, to, i / n), r = RING + 0.05 * Math.cos(a - HEAD - Math.PI * 1.72) + 0.13 * Math.max(0, Math.min(1, (HEAD - 2.0 - a) / 0.6)); return [Math.cos(a + turn) * r, Math.sin(a + turn) * r, 0, 0.22]; });
  B.pose = (t) => ({ uFin: [-0.40 + 0.10 * Math.sin(t * 0.9), -0.28 + 0.10 * Math.sin(t * 0.9 + 0.5), 1.30 + 0.06 * Math.sin(t * 0.9 + 1), 0.75], uFluke: 0.16 + 0.24 * Math.sin(t * 1.25 - 4.6), uLong: B.LONG, uEye: B.EYE, uInk: 0.017, uSun: [0.42, 0.72, 0.55, 1], uStar: 1.55, uGlow: 0.55, uBack: 0 });
  B.held = (t) => { const path = B.path(B.ring(HEAD - 4.2, HEAD, B.turn(t))); return B.spine(path, path.long, B.LONG, { t, swim: 0.8, beat: 1.25 }); };

  // Le ruban : trois filets d'eau tressés, en aplats, qui s'amincissent ; des gouttes et des étoiles s'en détachent.
  const RIBBON = () => /* glsl */ `${B.PAINT} uniform float uGrow, uTurn; uniform sampler2D uWhale;
vec4 render(vec2 p) {
  vec4 w = texture(uWhale, gl_FragCoord.xy / uRes); float r = length(p), a = atan(p.y, p.x) - uTurn; a = mod(a - .12, TAU) + .12; float px = 1.3 / uSpot.z;
  vec3 c = vec3(0); float al = 0.; if (r < .94 || r > 1.86) return w; const float A = 3.46, Z = .34;
  float k = (A - a) / (A - Z); // 0 à la queue, 1 au bout
  if (k > .0 && k < 1.) {
    float flow = uT * .55, best = 9., tone = 0., thin = pow(clamp(1. - k / uGrow, 0., 1.), .75) * smoothstep(.0, .22, k);
    for (int i = 0; i < 4; i++) { float f = float(i), c0 = 1.155 + .10 * smoothstep(.30, 0., k) + .050 * sin(a * (2.3 + f * .5) + flow * 1.6 + f * 2.1) * (1. - .5 * k) + .022 * sin(a * 7. + flow * 3.1 + f) + .02 * f * k, wide = thin * (.070 - .012 * f) * (.72 + .45 * noise(vec2(a * 3.2 + flow * 2.2, f * 7.))), d = abs(r - c0) - wide;
      d += .012 * (noise(vec2(a * 16. + flow * 7., r * 9. + f * 5.)) - .5); if (d < best) { best = d; tone = (r - c0) / max(wide, .004); } }
    float e = px * 1.2; float in_ = smoothstep(e, -e, best); if (thin > .01) {
      float lick = noise(vec2(a * 7. + flow * 6., r * 34. + 2. * sin(a * 3. + flow))); vec3 v = water(1.); v = mix(v, water(2.), cut(-.35, tone + (lick - .5) * 1.4, .05)); v = mix(v, water(3.), cut(.30, tone + (lick - .5) * 1.5, .05)); v = mix(v, water(4.), cut(.78, tone + (lick - .5) * 1.1, .05));
      v = mix(v, mix(hex(0xff9fae), water(3.), uTint.a), cut(.62, noise(vec2(a * 5. + flow * 5., r * 16. + 40.)), .02) * .55 * step(tone, .2));
      float ink = smoothstep(e, -e, best - .016 * smoothstep(0., .012, thin * .07)); c = pose(water(0.)) * ink; al = ink; c = mix(c, pose(v), in_); }
  }
  // Les gouttes et les étoiles, dessinées par deux images.
  for (int i = 0; i < 26; i++) { float f = float(i), h = hash(f + 3.), h2 = hash(f + 57.), life = fract(uT * (.10 + .07 * h) + h2), q = mix(A + .05, Z - .2, fract(h * 7.3 + life * .28)) + uTurn, rr = 1.17 + (h2 - .5) * .22 + life * (.10 + .34 * h), size = (.011 + .017 * h2) * sin(life * 3.14) * uGrow; vec2 d = p - vec2(cos(q), sin(q)) * rr;
    if (i % 3 == 0) { float s = min(1., spark(d, size * 4.6)); c = mix(c, pose(mix(hex(0xffe9b8), vec3(1), .3)), s); al = max(al, s); }
    else { float l = length(d) - size * .8, o_ = smoothstep(px, -px, l - .008); c = c * (1. - o_) + pose(water(0.)) * o_; al = max(al, o_); c = mix(c, pose(water(length(d - size * vec2(-.25, .3)) < size * .38 ? 4. : 2.4)), smoothstep(px, -px, l)); } }
  return vec4(c * (1. - w.a) + w.rgb, max(al, w.a)); // la baleine passe devant
}`;
  B.ribbon = (G) => G.shader(RIBBON());
  B.frame = (G, FINISH) => {
    const body = B.body(G), ribbon = B.ribbon(G); let layer = null;
    return (s) => {
      const { t, w, h } = s, k = w / s.spot.r;
      if (layer?.w !== w) { G.free(layer); layer = G.target(w, h); }
      const pose = B.pose(t); pose.uFin[0] += s.look.y * 0.12;
      body(s.base({ ...pose, uBone: B.held(t), uView: [-k / 2, -k / 2, k, k] }), layer);
      ribbon(s.base({ uWhale: layer, uGrow: 1, uTurn: B.turn(t) })); G.finish({ ...FINISH, soft: false });
    };
  };
})();
