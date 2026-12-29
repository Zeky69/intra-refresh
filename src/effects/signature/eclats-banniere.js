// Signature « Frozen time » : la bannière. Une sphère de verre noir saisie en pleine explosion : un côté tient encore, l'autre s'est ouvert et
// montre la lumière du cœur. Rien ne bouge, sauf la caméra qui glisse autour.
(() => {
  const I42 = globalThis.I42;
  const E = I42.signature.eclats, TURN = Math.PI * 2;
  const SIZE = 0.30, OUT = E.unit([-0.55, 0.30, 0.78]); // rayon ; vers où elle s'est ouverte

  function* ball() {
    const roll = E.dice(61), seeds = [], body = E.build();
    for (let i = 0; i < 210; i++) { // plus petits du côté qui éclate
      const up = roll() * 2 - 1, a = roll() * TURN, flat = Math.sqrt(1 - up * up), way = [Math.cos(a) * flat, Math.sin(a) * flat, up], open = E.dot(way, OUT);
      if (roll() > 0.22 + 0.78 * E.smooth(-0.5, 0.7, open)) continue;
      seeds.push(way.map((v) => v * SIZE * (0.30 + 0.66 * Math.cbrt(roll()))));
    }
    const skin = (s) => {
      const z = E.unit(s), x = E.unit([z[1] - z[2], z[2] - z[0], z[0] - z[1] + 1e-3]), y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
      return [[z, SIZE], ...[[6, 0.24], [10, 0.5], [12, 0.8], [12, 1.15]].flatMap(([many, wide]) => Array.from({ length: many }, (_, k) => { const a = (k / many) * TURN + wide, c = Math.cos(wide), d = Math.sin(wide); return [E.unit([0, 1, 2].map((n) => z[n] * c + (x[n] * Math.cos(a) + y[n] * Math.sin(a)) * d)), SIZE]; }))];
    };
    const warp = (p) => { const l = E.long(p); return l > SIZE ? p.map((v) => (v * SIZE) / l) : p; };
    for (const cell of yield* E.cells(seeds, 0.5, skin))
      body.piece(cell, (c, wide) => {
        const way = E.unit(c), open = E.smooth(-0.30, 0.95, E.dot(way, OUT)), w = [roll(), roll(), roll()], push = 0.010 + open ** 1.5 * (0.24 + 0.66 * w[0] ** 1.5) * (1.3 - wide * 2);
        const go = E.add(way, E.unit([w[1] - 0.5, w[2] - 0.5, w[0] - 0.5]), 0.35 * open).map((v, n) => v * push * (n === 2 && v > 0 ? 0.42 : 1));
        // Rien devant le cœur : on doit y voir la lumière.
        const x = c[0] + go[0], y = c[1] + go[1], far = Math.hypot(x, y); if (c[2] + go[2] > -0.02 && far < 0.26) { const out = (0.20 + far * 0.25 - far) / Math.max(far, 1e-3); go[0] += x * out; go[1] += y * out; }
        return [[...go, 0], [...E.unit([w[1] - 0.5, w[2] - 0.5, w[0] - 0.5]), open * (0.3 + 1.6 * w[2])]];
      }, { step: 0.05, wave: 0.006, size: 0.12, bowl: 0.45, warp, polish: (p) => E.unit(p), hold: (p) => Math.min(1, Math.max(0, SIZE - E.long(p)) / 0.03) }), yield;
    E.rubble(body, 700);
    return body;
  }
  // Tout près de l'objectif, hors du point.
  function close() {
    const roll = E.dice(31), out = E.build();
    [[-0.86, 0.34, 0.62, 0.085], [0.86, -0.36, 0.66, 0.12], [0.50, 0.52, 0.78, 0.045], [-0.40, -0.52, 0.70, 0.05]].forEach(([x, y, z, size], i) =>
      out.piece(E.splinter(roll, [0.001, 0, 0], size, [1.3, 0.85, 0.5], i + 60), () => [[x, y, z, 0], [...E.unit([roll() - 0.5, roll() - 0.5, roll() - 0.5]), 2 + roll() * 4]], { step: size * 0.3, rings: [1, 0.8, 0.4], bowl: 0.5, size }));
    return out;
  }

  const TOGETHER = /* glsl */ `uniform sampler2D uCloud, uSoft, uDust, uSmoke; uniform vec2 uCore; uniform float uUnit; ${E.LIGHT}
vec4 render(vec2 _) { vec2 u = gl_FragCoord.xy / uRes; vec4 b = texture(uCloud, u), n = texture(uSoft, u); float off = length((u - uCore) * uRes / uUnit); vec3 c = texture(uSmoke, u).rgb * mix(1.3, .30, smoothstep(.25, 1.1, off)) + texture(uDust, u).rgb;
  vec3 sun = through(.12 + off * 1.5) * (exp(-off * 10.) * 1.5 + exp(-off * 3.6) * .10); c += sun; c = b.rgb + c * (1. - b.a) + sun * b.a * .10; c = n.rgb + c * (1. - n.a); float left = (uCore.x - u.x) * uRes.x / uUnit; // sous le texte, à gauche, presque la nuit
  return vec4(c * mix(1., .16, smoothstep(.62, 1.7, left)) + vec3(.0022, .0024, .0034), 1.); }`;

  E.banner = (G) => {
    let body = null, parts = null, sheets = null;
    const near = close(), ready = I42.signature.tools.work((function* () { body = yield* ball(); parts = body.arrays(); })());
    const pieces = G.mesh(E.THROW, E.WALL.replace("0.);\n  // Avant", "free ? 0. : 1.);\n  // Avant").replace(".25 + vInfo.w * .5", `free ? .25 + vInfo.w * .5 : .10 + length(vHome) * ${(2.8 / SIZE).toFixed(3)}`), () => parts, { solid: true }), big = G.mesh(E.THROW, E.WALL, near.arrays, { solid: true }), dust = G.mesh(E.DUST, E.SPECK, () => E.motes(1100));
    const smoke = G.shader(E.SMOKE), blur = G.shader(E.LENS), draw = G.shader(TOGETHER);
    let at = null, key = "";
    return Object.assign((s) => {
      ready(); sheets ??= [E.sheet(G, body.table), E.sheet(G, near.table)];
      const now = `${s.w} ${s.h}`, { w, h } = s;
      if (now !== key) { key = now; for (const one of Object.values(at ?? {})) G.free(one); at = { cloud: G.target(w, h), near: G.target(w >> 1, h >> 1), soft: G.target(w >> 1, h >> 1), dust: G.target(w, h), smoke: G.target(w >> 2, h >> 2) }; }
      const yaw = Math.sin(s.t * 0.17) * 0.34 + s.look.x * 0.22, pitch = Math.sin(s.t * 0.12 + 1) * 0.14 - s.look.y * 0.14, focal = 1.7, x = s.room.x * w, y = (1 - s.room.y) * h, high = s.unit * 1.12;
      const cam = (one) => ({ uP: 0, uFront: 0, uTime: 1 + 0.012 * Math.sin(s.t * 0.4), uCam: [yaw, pitch, focal, focal], uShift: [(x * one.w) / w, (y * one.h) / h], uHigh: (high * one.h) / h, uLook: [yaw * 0.8, pitch * 0.8], uHeart: [0, 0, 0], uPower: 1.9 + 0.08 * Math.sin(s.t * 1.3), uCrack: 0 });
      const core = [x / w, y / h];
      pieces(s.base({ ...cam(at.cloud), uTable: sheets[0] }), at.cloud); big(s.base({ ...cam(at.near), uTable: sheets[1] }), at.near); dust(s.base(cam(at.dust)), at.dust);
      blur(s.base({ uNear: at.near, uBlur: 0.012 * (h / w) * 1.6 }), at.soft);
      smoke(s.base({ uCloud: at.cloud, uCore: core, uCam: [yaw, pitch, 1, 1], uPower: 0.8 }), at.smoke);
      draw(s.base({ uCloud: at.cloud, uSoft: at.soft, uDust: at.dust, uSmoke: at.smoke, uCore: core, uUnit: s.unit }));
      G.finish({ bloom: 0.13, gain: 1.1, spread: 0.5 });
    }, { ready });
  };
})();
