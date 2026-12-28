// Signature « Morpho » : une nuée de papillons bleus couvre l'écran, ailes ouvertes. Un frisson part de la photo, ils s'envolent en vague,
// et quelques-uns viennent se poser autour d'elle : c'est le cadre, où ils respirent doucement. L'aile est dans papillons-aile.js.
(() => {
  const I42 = globalThis.I42;
  const { seg } = I42.signature.tools;
  const { art, swarm, vertex, FRAGMENT } = I42.signature.morpho;
  const roll = (n) => { const x = Math.sin(n * 78.23 + 4.1) * 43758.5453; return x - Math.floor(x); };

  // ---------- Ceux qui restent ----------
  // [angle, distance, taille, direction] : une couronne libre, dense en bas à gauche et en haut à droite.
  const PERCHES = [[218, 1.25, 0.68, 34], [247, 1.24, 0.46, 2], [192, 1.20, 0.50, 78], [268, 1.13, 0.34, -30], [172, 1.12, 0.30, 112], [231, 1.42, 0.30, 60], [203, 1.44, 0.24, 20],
    [40, 1.23, 0.58, -46], [68, 1.22, 0.42, -8], [13, 1.20, 0.44, -84], [88, 1.12, 0.26, 22], [-8, 1.11, 0.25, -120], [54, 1.45, 0.25, -60],
    [128, 1.10, 0.21, 40], [312, 1.10, 0.23, -140]];
  const perched = PERCHES.toReversed().map(([a, r, size, head], i) => [[(a * Math.PI) / 180, r, size, (head * Math.PI) / 180], [roll(i), roll(i + 30), roll(i + 60), roll(i + 90)]]);
  // Posé : les ailes s'ouvrent et se ferment lentement ; de temps en temps, un battement nerveux.
  const REST = /* glsl */ `
float breathe(float seed) { float slow = .5 + .5 * sin(uT * (.55 + .5 * seed) + seed * 40.), beat = pow(max(0., sin(uT * (.31 + .1 * seed) + seed * 90.)), 60.); return .22 + .50 * slow * slow + beat * .5 * abs(sin(uT * 17. + seed * 9.)); }`;
  const POSED = vertex(/* glsl */ `${REST}
uniform float uLand, uForce; uniform vec3 uFrom;
void pose(out vec3 at, out float size, out float head, out float lift, out vec2 tilt) {
  float late = aTwo.x * .34, k = clamp((uLand - late) / (1. - .34), 0., 1.), in_ = 1. - pow(1. - k, 2.6), fly = 1. - in_; // chacun arrive à son heure, en courbe
  vec2 perch = uSpot.xy + vec2(cos(aOne.x), sin(aOne.x)) * aOne.y * uSpot.z; float a = aOne.x + (aTwo.y - .5) * 1.6, far = uSpot.z * (5. + 5. * aTwo.z);
  vec2 start = perch + vec2(cos(a), sin(a)) * far, side = vec2(-sin(a), cos(a)); at.xy = mix(start, perch, in_) + side * sin(in_ * 3.14159) * uSpot.z * (1.2 + 1.6 * aTwo.w) * (aTwo.y > .5 ? 1. : -1.) + vec2(0, sin(uT * 21. + aTwo.x * 9.) * uSpot.z * .07 * fly);
  at.z = fly * uSpot.z * 2.2 + uSpot.z * (.02 + .12 * aTwo.z); size = aOne.z * uSpot.z * (.75 + .25 * uForce) * smoothstep(0., .12, k) * (1. + fly * .5);
  head = aOne.w + fly * (aTwo.y > .5 ? 1.5 : -1.5); float open_ = smoothstep(.80, 1., k);
  lift = mix(.35 + .85 * sin(uT * 46. + aTwo.x * 30.), breathe(aTwo.w), open_); tilt = vec2(.20 * (aTwo.y - .5), .5 * (aTwo.z - .5)) + fly * vec2(.5, .3) + uLook * vec2(.10, .12).yx;
}`.replace("void pose", "uniform vec2 uLook;\nvoid pose"));

  // ---------- La nuée ----------
  const SWARM = vertex(/* glsl */ `
uniform float uLong, uFar;
void pose(out vec3 at, out float size, out float head, out float lift, out vec2 tilt) {
  vec2 from = aOne.xy - uSpot.xy; float far = length(from), wait = .15 + .33 * far / uFar + .06 * aTwo.x, age = max(0., uP - wait) * uLong, near = (uP - wait + .16) / .16; // le frisson passe juste avant l'envol
  vec2 way = normalize(from / max(far, 1.) + (aTwo.yz - .5) * 1.5 + vec2(0, .35)); float go = age * age * 2200. + age * 260.;
  at = vec3(aOne.xy + way * go + vec2(-way.y, way.x) * sin(age * 9. + aTwo.x * 6.) * 60. * min(1., age * 3.), aOne.w * 6. + go * (aTwo.z * 1.5 - .35));
  size = aOne.z * (1. - smoothstep(.42, .62, age)); float turn = atan(way.y, way.x) - 1.5708, start = aTwo.y * TAU; turn = start + mod(turn - start + 3.14159, TAU) - 3.14159; head = mix(start, turn, smoothstep(0., .25, age));
  float shiver = clamp(near, 0., 1.) * step(age, 0.); lift = mix(.62 + .30 * aTwo.x, .06, smoothstep(0., .75, near)) + shiver * smoothstep(.6, 1., near) * (.36 + .36 * sin(uP * uLong * 38. + aTwo.x * 9.)) + smoothstep(0., .04, age) * (.25 + .95 * sin(age * 56. + aTwo.x * 6.));
  tilt = vec2(.35 * (aTwo.z - .5), .45 * (aTwo.x - .5)) + vec2(.5, 0) * smoothstep(0., .2, age);
}`);
  function crowd(plan) {
    const { w, h } = plan, size = Math.max(58, Math.sqrt((w * h) / 58)), list = [];
    let i = 0;
    for (let layer = 0; layer < 2; layer++) for (let y = -0.2; y * size * 0.80 < h + size * 0.4; y++) for (let x = -0.2; x * size * 1.02 < w + size * 0.5; x++, i++) {
      const wide = size * (0.80 + roll(i) * 0.34) * (layer ? 0.92 : 1.06);
      list.push([[(x + ((y + 0.2) % 2) * 0.5 + layer * 0.45 + (roll(i + 0.3) - 0.5) * 0.7) * size * 1.02, (y + layer * 0.5 + (roll(i + 0.6) - 0.5) * 0.7) * size * 0.80, wide, layer * 6 + roll(i + 0.8) * 5], [roll(i + 0.1), roll(i + 0.2), roll(i + 0.4), roll(i + 0.5)]]);
    }
    return swarm(list);
  }

  // ---------- L'image ----------
  const TOGETHER = /* glsl */ `
uniform sampler2D uPosed, uCrowd; uniform float uFull, uFar, uPhoto; uniform vec2 uLook;
float shadow(sampler2D t, vec2 u, vec2 way, float wide) { float sum = 0., a = hash(gl_FragCoord.xy) * TAU; for (int i = 0; i < 10; i++) { float r = sqrt((float(i) + .5) / 10.) * wide; vec2 d = vec2(cos(a), sin(a)) * r; a += 2.39996; sum += texture(t, u + (way + d) * uSpot.z / uRes).a; } return sum * .1; }
vec4 render(vec2 p) {
  vec2 u = gl_FragCoord.xy / uRes, way = vec2(-.55 + uLook.x, .62 + uLook.y); vec4 b = texture(uPosed, u); float far = length(p);
  // La photo : un fil de lumière bleue la sertit, et les papillons y font une ombre douce.
  float dark = shadow(uPosed, u, way * .10, .10) * .62; float ring = exp(-pow((far - 1.012) / .012, 2.)) * uPhoto; vec3 hue = mix(vec3(.05, .30, 1.), uTint.rgb, uTint.a);
  vec4 c = vec4(hue * ring * (.45 + .25 * sin(atan(p.y, p.x) * 2. + uT * .7)) * (1. - dark), max(dark, ring * .85)); c = b + c * (1. - b.a);
  if (uFull > .5) {
    // Sous la nuée, la nuit : elle se retire juste derrière ceux qui s'envolent.
    vec4 f = texture(uCrowd, u); float rim = far * uSpot.z / uFar, front = (uP - .215) / .33 + (noise(p * .9) - .5) * .10, night = smoothstep(-.02, .05, rim - front);
    float shade = max(night, shadow(uCrowd, u, way * .30, .34) * .5); vec4 under = vec4(hue * .012 * night, shade); under = c + under * (1. - c.a); c = f + under * (1. - f.a);
  }
  return c;
}`;

  I42.signature.add("papillons", {
    time: 1900, colour: "#1f7bff", span: 1.95, fine: 1.3, ground: "#02040b", cover: "#1f7bff",
    make(G, kind) {
      const wing = G.picture(art());
      if (kind === "cover") return I42.signature.morpho.banner(G, wing);
      const full = kind === "arrive", draw = G.shader(TOGETHER);
      const posed = G.mesh(POSED, FRAGMENT, () => swarm(perched), { solid: true, cut: true }), flock = full ? G.mesh(SWARM, FRAGMENT, () => crowd(G.plan), { solid: true, cut: true }) : null;
      let near = null, all = null, key = "";
      return (s) => {
        const now = `${s.w} ${s.h}`;
        if (now !== key) { key = now; G.free(near); G.free(all); near = G.target(s.w, s.h); all = full ? G.target(s.w, s.h) : null; }
        const uLook = [s.look.x, s.look.y], land = full ? seg(s.p, 0.32, 0.90) : 1, more = { uSize: [s.w, s.h], uArt: wing, uLook, uDim: 1 };
        posed({ ...s.base(more), uLand: land, uForce: s.force }, near);
        const on = full && s.p < 0.88, far = full ? s.far : 1;
        if (on) { const { w, h, spot } = G.plan; flock({ ...s.base(more), uSize: [w, h], uSpot: [spot.x, h - spot.y, spot.r], uLong: s.length, uFar: far * (w / s.w) }, all); }
        draw(s.base({ uPosed: near, uCrowd: all ?? near, uFull: on ? 1 : 0, uFar: far, uPhoto: full ? seg(s.p, 0.5, 0.8) : 1, uLook }));
        G.finish({ bloom: 0.10, gain: 1.1, spread: 0.5 });
      };
    },
  });
})();
