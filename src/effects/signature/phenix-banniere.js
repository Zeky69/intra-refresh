// Phénix : la bannière. Il dort sur une branche nue, son feu en veille ; il lève la tête, ouvre une aile, la braise parcourt les plumes une à une, il regarde, puis se rendort.
(() => {
  const I42 = globalThis.I42, P = I42.signature.phenix, { KIND, RAD, mix, soft, blend, roll } = P, { work } = I42.signature.tools;
  // Le pays brûlé : quatre plans de montagnes en aplats, la brume entre eux ; un soleil éteint descend dans la brume derrière l'oiseau.
  const NIGHT = /* glsl */ `uniform vec3 uDisc; uniform float uUnit; out vec4 o;
float crest(float x, float n) { float a = noise(vec2(x, n * 7.3)), b = noise(vec2(x * 2.3 + 5., n * 3.1)), c = noise(vec2(x * 6.1 + 9., n * 5.7)), d = noise(vec2(x * 17., n)); return (1. - abs(a * 2. - 1.)) * .56 + (1. - abs(b * 2. - 1.)) * .27 + (1. - abs(c * 2. - 1.)) * .12 + d * .035; }
void main() {
  vec2 p = gl_FragCoord.xy / uUnit, q = (gl_FragCoord.xy - uDisc.xy) / uDisc.z; float px = 1.3 / uUnit, tall = uRes.y / uUnit, r = length(q), y = p.y / tall;
  vec3 c = mix(vec3(.0150, .0018, .0026), vec3(.0030, .0016, .0024), smoothstep(.25, 1., y)) + vec3(.0170, .0014, .0018) * exp(-r * r * .40);
  for (int i = 0; i < 4; i++) { float n = float(i), base = tall * (.44 - .125 * n), high = tall * (.42 - .075 * n), at = base + high * (crest(p.x * (.75 + .30 * n) + n * 3.7, n + 1.) - .36), d = at - p.y;
    // Chaque plan est un aplat ; il se noie dans la brume vers le bas, et sa crête garde un filet de braise par endroits.
    vec3 tone = mix(vec3(.0190, .0022, .0030), vec3(.0040, .0011, .0016), n / 3.), fog = mix(vec3(.0360, .0046, .0050), vec3(.0125, .0017, .0022), n / 3.);
    tone = mix(tone, fog, smoothstep(.0, .30, d) * .85); float ember = smoothstep(.62, .80, noise(vec2(p.x * 3.1 + n * 9., n))) * smoothstep(5. * px, 0., d);
    c = mix(c, tone + vec3(.085, .013, .004) * ember * (.3 + .23 * n), smoothstep(-px, px, d));
    if (i == 1) { float sun = smoothstep(px / uDisc.z * uUnit, -px / uDisc.z * uUnit, r - 1.) * smoothstep(-.92, -.10, q.y); c = mix(c, mix(vec3(.030, .0020, .0030), vec3(.105, .0085, .0075), smoothstep(-.8, .9, q.y)), sun); } }
  o = vec4(tinted(c, 1.), 1.); }`;
  // La brume glisse à peine ; sous le texte, à gauche, tout reste sourd.
  const ALL = /* glsl */ `uniform sampler2D uNight, uTree; uniform float uWarm; out vec4 o;
void main() { vec2 u = gl_FragCoord.xy / uRes; float w = uT * .448799, x = u.x * uRes.x / uRes.y; vec4 t = texture(uTree, u); vec3 c = texture(uNight, u).rgb * (.82 + uWarm * .26);
  float mist = smoothstep(.13, 0., abs(u.y - .30 - .035 * sin(x * 2.1 + sin(w) * .5))) * (.55 + .45 * sin(x * 1.3 + 1. + sin(w + 1.) * .6)) + smoothstep(.10, 0., abs(u.y - .11 - .025 * sin(x * 2.9 - sin(w + 2.) * .6))) * (.5 + .5 * sin(x * 1.9 + 4. - sin(w) * .7));
  c += tinted(vec3(.0125, .0016, .0019), 1.) * mist; o = vec4((c * (1. - t.a) + t.rgb) * mix(.72, 1., smoothstep(.15, .60, u.x)), 1.); }`;
  // Les deux poses, serres en (0, 0) ; mêmes proportions que dans le cadre.
  const ASLEEP = { axis: [[0.30, 0.085, 0.045], [0.20, 0.155, 0.105], [0.07, 0.235, 0.150], [-0.055, 0.315, 0.155], [-0.125, 0.385, 0.116], [-0.145, 0.430, 0.092], [-0.165, 0.455, 0.076], [-0.190, 0.462, 0.062]], head: [-0.215, 0.475, 212], bone: [-28, 150, -12], fan: [-32, -29, -22], long: 0.80 };
  const AWAKE = { axis: [[0.28, 0.080, 0.045], [0.19, 0.150, 0.105], [0.065, 0.245, 0.150], [-0.050, 0.345, 0.153], [-0.095, 0.460, 0.104], [-0.055, 0.560, 0.078], [-0.040, 0.655, 0.066], [-0.080, 0.755, 0.056]], head: [-0.108, 0.785, 183], bone: [22, 50, 8], fan: [-62, -30, 3], long: 1.0 };

  P.banner = (G) => {
    const Q = P.quill(G), L = P.list(), prepare = work(Q.prepare("cover")), night = G.raw(NIGHT), all = G.raw(ALL);
    let sky = null, tree = null, key = "";
    const draw = (s) => {
      prepare(); const { w, h, room, t } = s, unit = Math.min(s.unit, h / 1.25, w / 3.3), /* tout l'oiseau tient, même sur une bannière basse ou étroite */ u = s.base({}), k = unit * 0.80, foot = [Math.min(room.x * w - unit * 0.10, w - unit * 1.37), h * 0.5 - unit * 0.225], now = JSON.stringify([w, h, unit, room, u.uTint]);
      const branch = (x) => { const e = (x - foot[0]) / unit; return foot[1] + unit * (0.07 * e - 0.03 * e * e + 0.012 * Math.sin(e * 7)); };
      if (now !== key) { // le fond et la branche, une seule fois
        key = now; G.free(sky); G.free(tree); sky = G.target(w, h); tree = G.target(w, h); night(s.base({ uDisc: [foot[0] + unit * 0.06, foot[1] + unit * 0.335, unit * 0.47], uUnit: h / 1.264 }), sky);
        L.clear(); const span = [foot[0] - unit * 0.95, w + unit * 0.1], pts = Array.from({ length: 17 }, (_, i) => { const x = mix(span[1], span[0], i / 16); return [x, branch(x) - unit * 0.022]; });
        const limb = (line, wide, n) => L.path(line, wide, KIND.solid, { tone: 0.13, shade: 0.60, seed: n, taper: (v) => 1 - 0.88 * v });
        const twig = (e, a, long, wide, bend, n) => { const x = foot[0] + e * unit, y = branch(x) - unit * 0.02, at = (v) => { const b = a + bend * v; return [x + Math.cos(b) * long * unit * v, y + Math.sin(b) * long * unit * v]; }; limb(Array.from({ length: 8 }, (_, i) => at(i / 7)), wide * unit, n); const [x2, y2] = at(0.5), c = a + bend * 0.5 - Math.sign(bend) * 0.7; limb(Array.from({ length: 5 }, (_, i) => [x2 + Math.cos(c) * long * 0.4 * unit * i / 4, y2 + Math.sin(c) * long * 0.4 * unit * i / 4]), wide * unit * 0.5, n); };
        // Des arbres calcinés, au premier plan : un tronc, des branches nues.
        const dead = (x, high, lean, n) => { const at = (v) => [x + lean * high * v * v + 0.03 * high * Math.sin(v * 6 + n), -h * 0.02 + high * v], ink = (line, wide) => L.path(line, wide, KIND.solid, { tone: 0.0, shade: 0.45, taper: (v) => 1 - 0.9 * v }); ink(Array.from({ length: 9 }, (_, i) => at(i / 8)), high * 0.022);
          for (let i = 0; i < 7; i++) { const v = 0.34 + 0.085 * i + 0.04 * roll(n + i * 3), e = roll(n * 3 + i) > (i % 2 ? 0.25 : 0.75) ? 1 : -1, [bx, by] = at(v), long = high * (1 - v) * mix(0.35, 0.90, roll(n + i)), arm = (q) => [bx + e * long * (q - 0.30 * q * q), by + long * (0.25 * q + 0.55 * q * q)]; ink(Array.from({ length: 6 }, (_, j) => arm(j / 5)), high * 0.009); const [cx, cy] = arm(0.5); ink([0, 1, 2, 3].map((j) => [cx + e * long * 0.10 * j, cy + long * (0.05 * j + 0.05 * j * j)]), high * 0.005); } };
        dead(w * 0.055, h * 0.62, 0.10, 2); dead(w * 0.115, h * 0.36, -0.08, 5); if (w > h * 2.4) dead(w * 0.345, h * 0.30, 0.12, 9);
        for (const v of [[-0.42, 2.45, 0.34, 0.013, 0.45, 1], [-0.62, 3.75, 0.24, 0.010, -0.5, 2], [0.62, 4.0, 0.30, 0.013, 0.5, 3]]) twig(...v);
        /* l'écorce, puis un filet de lumière dessus */ limb(pts, unit * 0.040, 0); L.path(pts.map(([x, y]) => [x, y + unit * 0.013]), unit * 0.0045, KIND.solid, { tone: 0.50, shade: 0.75, taper: (v) => 1 - 0.8 * v }); Q.draw(L, tree, { tint: u.uTint, light: [-0.3, 0.95], glow: 0 });
      }
      // Quatorze secondes : il dort ; la tête se lève ; l'aile s'ouvre ; il regarde ; tout se referme.
      const c = (t + 4.2) % 14, // figée (t = 3), elle montre l'aile ouverte et le regard
         up = soft(c, 1.6, 3.8) * (1 - soft(c, 10.2, 12.6)), open = soft(c, 3.0, 6.0) * (1 - soft(c, 9.0, 11.8)), eye = soft(c, 1.4, 2.0) * (1 - soft(c, 11.2, 12.2)), blink = Math.max(...[2.9, 7.9].map((b) => Math.exp(-(((c - b) / 0.08) ** 2)))), TURN = 2 * Math.PI / 14, breath = Math.sin(t * TURN * 3), gaze = soft(c, 5.6, 6.8) * (1 - soft(c, 8.8, 10.0)), fire = mix(0.30, 1, Math.max(open, up * 0.6)), beat = 2 * Math.sin(t * TURN * 3) * open;
      const S = blend(ASLEEP, AWAKE, up), B = blend(ASLEEP, AWAKE, open);
      S.axis[2][2] += 0.004 * breath; S.axis[3][1] += 0.003 * breath; S.axis[3][2] += 0.004 * breath;
      const pose = P.moved({ axis: S.axis, head: { at: [S.head[0] - 0.014 * gaze, S.head[1] - 0.012 * gaze + 0.002 * breath], a: S.head[2] + 9 * gaze + 3 * s.look.y * up, size: 0.62, lid: Math.max(blink, 1 - eye), crest: -0.75 * (1 - up) + 0.3 * up + 0.6 * gaze }, right: { at: [mix(0.02, -0.01, open), mix(0.345, 0.41, open)], tuck: 1 - soft(open, 0.0, 0.55), out: 1, bone: B.bone.map((a) => a + beat), fan: B.fan.map((a, i) => a + beat * (1 + i * 0.4)), size: mix(0.78, 0.84, open), long: B.long, flex: 0.04 * Math.sin(t * TURN * 3 - 0.8) * open }, left: { at: [0, 0], bone: [0], fan: [0], size: 0 }, feet: [{ at: [-0.035, 0], size: 0.26 }, { at: [0.085, 0.006], size: 0.26 }], hips: [[0.0, 0.19], [0.10, 0.17]], rump: -38,
        trains: [0, 1, 2, 3, 4, 5, 6].map((i) => { // elle tombe derrière la branche et se courbe d'un seul geste vers la gauche
          const f = i / 6, low = mix(0.42, 0.24, f), end = mix(-0.72, 0.34, f), pts = [[0.28, 0.085], [mix(0.50, 0.40, f), -0.02], [mix(0.52, 0.46, f), -low * 0.62], [mix(0.26, 0.42, f), -low * 0.98], [mix(-0.18, 0.36, f), -low * 1.0], [end, -low * mix(0.72, 1.12, f)]];
          return Array.from({ length: P.KNOTS }, (_, n) => { const v = n / (P.KNOTS - 1), [x, y] = P.spline(pts, v); return [x + 0.018 * v * Math.sin(t * TURN * 2 - v * 3 + i), y + 0.022 * v * Math.sin(t * TURN * 2 - v * 4 + i * 1.7)]; }); }) }, foot, k);
      L.clear(); const lit = mix(0.72, 1, fire);
      for (const i of [6, 4, 2, 0, 5, 3, 1]) P.train(L, pose.trains[i], k * [0.068, 0.076, 0.070, 0.074, 0.066, 0.064, 0.058][i], { seed: i, fire: mix(0.55, 0.9, fire), side: i % 2 ? 1 : -1, shade: lit * mix(0.86, 1, roll(i)) });
      // La braise court le long de l'aile qui s'ouvre, plume après plume.
      const run = (q, r = 0) => 1.1 * Math.exp(-((((c - 4.2) * 0.55 - 0.3 - q - r * 0.05) / 0.14) ** 2)) * open;
      P.rump(L, pose.axis[0], pose.rump * RAD, k * 0.21, { t: t * TURN, soft: 0.42, shade: lit }); P.leg(L, pose.feet[1], pose.hips[1], { shade: 0.7 * lit }); P.body(L, pose.axis, { shade: lit }); P.leg(L, pose.feet[0], pose.hips[0], { shade: lit });
      P.wing(L, pose.right, { heat: run, shade: lit, fire: mix(-1.2, 1, open) }); P.head(L, pose.head, { wave: [t * TURN * 2, t * TURN * 3], shade: lit });
      for (let i = 0; i < 8; i++) { const age = (t / 14 * (i % 2 ? 2 : 1) + roll(i)) % 1, x = foot[0] + unit * (roll(i + 0.2) - 0.45) * 1.5; L.plume(x + unit * 0.05 * Math.sin(age * 9 + i), foot[1] + unit * (-0.30 + 1.1 * age * (0.6 + 0.5 * roll(i + 0.5))), 1.57 + 0.8 * Math.sin(age * 11 + i), unit * 0.020, unit * 0.0040, KIND.spark, { shade: Math.sin(age * Math.PI) ** 2 * mix(0.3, 1, fire) }); }
      for (let i = 0; i < 6; i++) { const age = (t / 14 + roll(i + 40)) % 1, x = w * (0.04 + 0.09 * i + 0.05 * roll(i + 41)); L.plume(x + unit * 0.10 * Math.sin(age * 6.283 + i), h * (0.05 + 0.75 * age * (0.5 + 0.5 * roll(i + 42))), 1.57 + 0.7 * Math.sin(age * 12.566 + i), unit * 0.014, unit * 0.0028, KIND.spark, { shade: 0.45 * Math.sin(age * Math.PI) ** 2 }); } // quelques braises montent au loin
      all(s.base({ uNight: sky, uTree: tree, uWarm: open }));
      Q.draw(L, G.scene, { tint: u.uTint, light: [-0.62, 0.78], t, clear: false, glow: mix(0.30, 1, fire) });
      G.finish({ ...P.FINISH, bloom: 0.08 });
    };
    return Object.assign(draw, { ready: prepare });
  };
})();
