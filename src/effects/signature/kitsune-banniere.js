// Kitsune : la bannière. La nuit d'estampe, et à droite le renard couché dans les susuki. Il somnole, lève la tête, regarde, la repose ; ses neuf queues bougent derrière lui.
(() => {
  const I42 = globalThis.I42, K = I42.signature.kitsune, { V, TAIL } = K, { clamp } = I42.signature.tools;
  const PER = 330, MOON = V.unit([-0.42, 0.78, -0.42]);
  const smooth = (x, a, b) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const TOGETHER = () => /* glsl */ `${K.WIND}
uniform sampler2D uSky, uMid, uNear, uFox; uniform vec2 uLook; uniform float uUnit, uLeft;
vec4 render(vec2 _) {
  vec2 u = gl_FragCoord.xy / uRes, g = vec2(.02 + u.x * .96, u.y), q = gl_FragCoord.xy / uUnit; vec4 mid = texture(uMid, g + gust(vec2(q.x, u.y), .02, .55) + uLook * vec2(.002, 0)), near = texture(uNear, g + gust(vec2(q.x + 3., u.y), .0, .75) + uLook * vec2(.005, 0)), fox = gl_FragCoord.x < uLeft ? vec4(0) : texture(uFox, vec2((gl_FragCoord.x - uLeft) / (uRes.x - uLeft), u.y));
  vec3 c = texture(uSky, u).rgb; c = c * (1. - mid.a) + mid.rgb; c = c * (1. - fox.a) + fox.rgb; c = c * (1. - near.a) + near.rgb;
  // Sous le texte, à gauche, la nuit se referme.
  c *= mix(.42, 1., smoothstep(.18, .62, u.x)); return vec4(c, 1.);
}`;
  K.banner = (G) => {
    const B = K.brush(G), rig = K.rig(), sky = G.raw(K.SKY), all = G.shader(TOGETHER());
    const tails = B.pack(Array.from({ length: 9 }, (_, i) => K.brushOf(TAIL + i, PER)).flat(), 12), fur = B.pack(K.coat(7000), 4);
    let fox = null, night = null, key = "", left = 0;
    return (s) => {
      const { w, h, unit, room } = s, x = Math.min(room.x * w, w - unit * 0.80), ground = Math.max(unit * 0.12, h * 0.5 - unit * 0.36), now = JSON.stringify([w, h, unit, room, s.seed, s.base({}).uTint]);
      if (now !== key) {
        key = now; left = Math.max(0, Math.round(x - unit * 0.80)); G.free(fox); fox = G.target(w - left, h); night?.free();
        const W = w / unit, base = ground / unit, clear = (a) => 1 - 0.42 * Math.exp(-((((a - x / w) * W + 0.10) / 0.50) ** 2)), thin = (a) => 0.45 + 0.55 * smooth(a, 0.30, 0.66);
        night = K.night(G, B, sky, s, { unit, moon: [x / unit - 0.36, base + 0.58, 0.175], land: base + 0.10, gate: [x / unit - 0.98, base + 0.125, 0.105], seed: (s.seed % 37) * 0.7 + 1, fields: {
          far: [{ base: ground - unit * 0.02, count: Math.round(W * 260), tall: 0.34, plumes: Math.round(W * 11), depth: 0.15, keep: thin }],
          near: [{ base: ground - unit * 0.17, count: Math.round(W * 230), tall: 0.31, plumes: Math.round(W * 7), depth: 0.65, keep: (a) => thin(a) * clear(a) }, { base: ground - unit * 0.30, count: Math.round(W * 90), tall: 0.40, plumes: Math.round(W * 2.4), depth: 1, seed: 9, keep: (a) => thin(a) * clear(a) }] } });
      }
      // Un cycle de 14 secondes : il dort, dresse les oreilles, lève la tête, regarde vers la personne, la repose.
      const t = s.t, k = ((t - 1.2) % 14) / 14, up = smooth(k, 0.05, 0.16) * (1 - smooth(k, 0.66, 0.80)), gaze = smooth(k, 0.20, 0.28) * (1 - smooth(k, 0.52, 0.62)), blink = Math.max(...[0.12, 0.36, 0.385, 0.58].map((b) => Math.exp(-(((k - b) / 0.004) ** 2)))), breath = Math.sin(t * 1.5) * (1 - 0.4 * up);
      const size = unit * 0.60, yaw = (196 + 8 * gaze) * Math.PI / 180, c = Math.cos(yaw), d = Math.sin(yaw), turn = ([a, b, e]) => [a * c + e * d, b, -a * d + e * c], place = { at: ([a, b, e]) => V.add([x - left + size * 0.02, ground, 0], turn([a, b - 0.34, e]), size), turn, scale: size };
      const twitch = (n) => 14 * Math.max(0, Math.sin(t * 0.8 + n * 2.6)) ** 24 * Math.sin(t * 34);
      const lying = { hip: [-0.36, 0.52 + 0.006 * breath], chest: [0.32, 0.50 + 0.008 * breath], arch: 0.035, rump: -34, neck: 8 + 47 * up, reach: 0.27, head: -16 + 6 * up + 4 * s.look.y * up, yaw: -10 - 44 * gaze + 10 * s.look.x * up, tilt: 7 * gaze * Math.sin(k * 20), ears: -46 + 30 * smooth(k, 0.02, 0.06) * (1 - smooth(k, 0.74, 0.84)), twitch: [twitch(0), twitch(1)],
        legs: [[36, 86, 88, 90], [22, 78, 88, 90], [76, -62, 74, 88], [70, -58, 76, 88]] };
      const body = K.dress(rig, lying, place), from = place.at(V.add(body.tail, body.back, -0.10));
      for (let j = 0; j < 9; j++) { // les queues s'élèvent derrière lui en éventail, puis retombent
        const f = j / 8, line = [], long = size * (1.24 + 0.20 * Math.sin(j * 1.9)), step = long / (K.POINTS - 1); const curl = [1.25, 0.9, -0.7, 1.0, -0.9, 0.8, -1.1, 0.7, -1.2][j]; let a = (-4 + 142 * f) * Math.PI / 180 - curl * 0.35, p = [from[0], from[1], from[2] - size * 0.02 * j];
        for (let i = 0; i < K.POINTS; i++) { const u = i / (K.POINTS - 1), r = 0.172 * size * Math.max(K.brushShape(u), 0.3 * (1 - u * 3)); line.push([...p, r, r, r]);
          const turn_ = a + curl * (1.5 * u ** 1.7 - 0.55 * Math.sin(u * 2.4) * (1 - u)) + (0.05 + 0.26 * u) * Math.sin(t * 0.75 - u * 3.4 + j * 1.25) + 0.10 * u * Math.sin(t * 1.4 - u * 6 + j * 2.3) + 0.12 * up * u; p = [p[0] + Math.cos(turn_) * step, p[1] + Math.sin(turn_) * step, p[2]]; }
        rig.tube(TAIL + j, line);
      }
      B.load(rig); B.open(fox);
      const u = { ...s.base({}), uEye: [x - left, h * 0.5, unit * 5], uMoon: MOON, uLeast: 1, uLid: Math.max(blink, 1 - 0.95 * smooth(k, 0.03, 0.08) * (1 - smooth(k, 0.72, 0.84))) };
      for (const j of [8, 0, 7, 1, 6, 2, 5, 3, 4]) { B.skin({ ...u, uThin: 1.4, uShade: 0.55 }, TAIL + j); B.skin({ ...u, uThin: 0.8 }, TAIL + j); B.hair(tails, { ...u, uWide: size / 108, uOut: 0.8 }, j * PER, PER); }
      B.skin(u, 0, 8, true); B.hair(fur, { ...u, uWide: size / 195 }, 0, fur.count, true); B.close(fox);
      all(s.base({ uSky: night.sky, uMid: night.mid, uNear: night.near, uFox: fox, uLook: [s.look.x, s.look.y], uUnit: unit, uLeft: left }));
      G.finish({ bloom: 0.10, gain: 1.15, spread: 0.5 });
    };
  };
})();
