// Sakura : l'arrivée. Une nuit calme, l'arbre en pleine fleur, elle dessous ; puis un seul grand souffle, de droite à gauche. Une vague passe dans les fleurs, l'herbe et l'eau ;
// des pétales s'en détachent et suivent quatre longs courants, où glissent des voiles. La nuit s'en va comme un voile de soie, la silhouette s'envole sous son ombrelle,
// un dernier ruban fait le tour de la photo et se pose : le cadre était déjà là, en fleurs.
(() => {
  const I42 = globalThis.I42, S = I42.signature.sakura, { mix, clamp, spline } = S, { ease, seg } = I42.signature.tools;
  // La nuit, tirée par le vent : à droite du bord, la page. Au-delà du bord, deux épaisseurs de soie de plus en plus fines ; un ourlet clair, plein puis délié.
  const NIGHT = /* glsl */ `uniform sampler2D uTex; uniform float uFront; out vec4 o; ${S.EDGE} ${S.DYE}
float side(vec2 q, float more) { float H = uRes.y, y = q.y / H, s = (edge(y + .01, uP) - edge(y - .01, uP)) / .02; return (uFront + H * (edge(y, uP) + more) - q.x) / sqrt(1. + s * s); }
void main() { vec2 q = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y); float H = uRes.y, y = q.y / H, b = side(q, 0.), px = H / 900.;
  if (b < -H * .30) { o = vec4(0.); return; }
  float near = smoothstep(H * .42, 0., b), fold = sin(b / H * 34. + y * 5. - uP * 20.) * near * near; vec4 c = texture(uTex, (gl_FragCoord.xy - vec2(near * near * H * .045 + fold * H * .006, 0.)) / uRes); c.rgb *= 1. + .16 * fold; c.rgb = mix(c.rgb, vec3(.20, .24, .50), .30 * near * near * near);
  float a = smoothstep(-.7, .7, b); vec4 r = vec4(0., 0., 0., .34 * smoothstep(-H * .16, 0., b) * smoothstep(-H * .30, -H * .10, b));
  for (int i = 1; i >= 0; i--) { float f = float(i), m = .030 + .045 * f + (.022 + .02 * f) * sin(y * (4.6 + 2. * f) - uP * (15. + 5. * f) + 1.7 * f), e = side(q, m), k = smoothstep(-.7, .7, e), t = clamp(e / (H * m), 0., 1.); vec3 silk = mix(vec3(.52, .50, .74), vec3(.13, .16, .38), t); float al = k * mix(.30, .62 - .22 * f, t), w = px * (.7 + 1.1 * pow(.5 + .5 * sin(y * 5. + f * 2. - uP * 9.), 2.)); r = vec4(silk, 1.) * al + r * (1. - al); float l = smoothstep(w, w * .3, abs(e - w)) * (.55 - .2 * f); r = vec4(dye(vec3(1., .86, .91), 1.), 1.) * l + r * (1. - l); }
  r = vec4(c.rgb, 1.) * a + r * (1. - a); float w = px * (1.1 + 1.5 * pow(.5 + .5 * sin(y * 4.2 - uP * 7.), 2.)), l = smoothstep(w, w * .35, abs(b)) * .85; o = vec4(dye(vec3(1., .90, .93), 1.), 1.) * l + r * (1. - l); }`;
  // Le front du vent, en unités du monde : il entre à droite, prend de la vitesse, passe sur elle vers 35 %.
  const FROM = 0.150, LONG = 0.23, front = (p) => 1620 - 1120 * Math.max(0, (p - FROM) / LONG) ** 1.2, hit = (x) => FROM + LONG * Math.max(0, (1620 - x) / 1120) ** (1 / 1.2);
  const LIFT = 0.50, LAND = 0.885;
  // Quatre courants dans la scène, en unités du monde : de longs S, deux volutes. Le cinquième mène à la photo.
  const WIND = [
    [[1540, 70], [1400, 22], [1250, 6], [1110, 34], [980, 8], [850, -28], [760, -6], [700, 46], [640, 62], [590, 34], [586, -20], [630, -46], [676, -16], [668, 46], [606, 92], [520, 96], [400, 40], [180, 20], [-120, 70], [-500, 20]],
    [[1540, 210], [1420, 176], [1310, 204], [1200, 256], [1090, 236], [990, 172], [890, 150], [800, 188], [736, 240], [664, 262], [598, 230], [588, 166], [640, 132], [690, 164], [688, 232], [630, 288], [540, 304], [420, 270], [200, 196], [-120, 230], [-500, 180]],
    [[1540, 262], [1420, 250], [1300, 292], [1190, 330], [1080, 318], [980, 300], [900, 330], [800, 392], [690, 396], [580, 350], [440, 340], [200, 380], [-120, 330], [-500, 360]],
    [[1540, 130], [1400, 104], [1270, 122], [1140, 90], [1010, 108], [890, 82], [780, 116], [690, 118], [580, 150], [440, 150], [200, 100], [-120, 130], [-500, 90]],
  ];
  const HOME = [[1500, 150], [1380, 170], [1260, 236], [1130, 262], [1010, 214]], ROUND = [[4.6, 2.3], [3.2, 2.35], [2.0, 1.95], [0.9, 1.62], [-0.15, 1.58], [-1.02, 1.16], [-1.42, 0.28], [-1.22, -0.72], [-0.52, -1.32], [0.38, -1.42], [1.08, -0.98], [1.38, -0.20], [1.20, 0.72]];
  // Un courant en cent vingt-huit points à distance égale.
  function even(pts, out, row) { const N = 320, all = Array.from({ length: N + 1 }, (_, i) => spline(pts, i / N)), far = [0]; for (let i = 1; i <= N; i++) far.push(far[i - 1] + Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1])); for (let i = 0, j = 0; i < 128; i++) { const d = far[N] * i / 127; while (j < N - 1 && far[j + 1] < d) j++; const k = clamp((d - far[j]) / (far[j + 1] - far[j] || 1)); out[(row * 128 + i) * 4] = mix(all[j][0], all[j + 1][0], k); out[(row * 128 + i) * 4 + 1] = mix(all[j][1], all[j + 1][1], k); } }
  S.arrival = (G) => {
    const Q = S.quill(G, ["drift", "stream", "hem", "veil"]), sky = G.raw(S.SKY), night = G.raw(NIGHT), F = S.frame(G, Q); let P = null, cut = null; const flow = new Float32Array(5 * 512), lanes = flow;
    const viewOf = (w, h) => { const wide = w / h, tall = wide > 1.1 ? 500 : 560, k = h / tall, x0 = Math.min(1440 - w / k, 965 - w / k * 0.50 - (wide < 1 ? 85 : 0)); return [x0, 440 - tall, k]; };
    const sideOf = (w, h) => Math.max(h * 0.06, (h * 1.1 - w) / 2); // le décor dépasse un peu de l'écran : la caméra et les branches bougent
    // Les courants du moment, en pixels : ils ondulent à peine.
    function currents(view, p, spot, lanes = flow) {
      const px = ([x, y], i) => [(x - view[0]) * view[2], (y + 7 * Math.sin(p * 9 + i * 0.9) - view[1]) * view[2]];
      WIND.forEach((pts, n) => even(pts.map((q, i) => px(q, i + n * 2)), lanes, n)); even([...HOME.map(px), ...ROUND.map(([x, y]) => [spot.x + x * spot.r, spot.y + y * spot.r])], lanes, 4); return lanes;
    }
    function* build({ w, h, r: size, x: X, y: Y }) {
      while (!G.ready()) yield; const old = P, view = viewOf(w, h), fine = Math.min(1, 1500 / h), side = sideOf(w, h), [fw, fh] = [Math.round((w + 2 * side) * fine), Math.round(h * fine)]; // un très grand écran : le décor un peu plus petit
      const torn = [], seats = [], scene = yield* S.scenery(G, Q, sky, { w: fw, h: fh, view: [view[0] - side / view[2], view[1], view[2] * fine], tall: true, torn }); yield;
      yield* F.build(size, scene.girl, seats);
      // Chaque pétale part d'une vraie fleur, et rejoint le courant qui passe le plus près.
      const r = S.dice(41), list = [], lane = new Float32Array(5 * 512); WIND.forEach((pts, n) => even(pts, lane, n)); { const now = new Float32Array(lanes.length); lane.set(currents(view, 0.45, { x: X, y: Y, r: size }, now).subarray(4 * 512), 4 * 512); for (let i = 0; i < 128; i++) for (const e of [0, 1]) lane[(4 * 128 + i) * 4 + e] = lane[(4 * 128 + i) * 4 + e] / view[2] + view[e]; }
      const near = (n, x, y) => { let best = 1e9, at = 0; for (let i = 0; i < 88; i++) { const d = Math.hypot(lane[(n * 128 + i) * 4] - x, lane[(n * 128 + i) * 4 + 1] - y); if (d < best) [best, at] = [d, i]; } return [best, at / 127]; };
      const bell = () => (r() + r() + r()) / 1.5 - 1, landing = (x, y) => { let best = 1e9, at = 0; for (let i = 70; i < 128; i++) { const d = Math.hypot((lane[(512 + i) * 4] - view[0]) * view[2] - X - x * size / 100, (lane[(512 + i) * 4 + 1] - view[1]) * view[2] - Y - y * size / 100); if (d < best) [best, at] = [d, i]; } return at / 127; }; // où, sur le tour, un pétale passe devant sa fleur
      for (let i = 0, made = 0; made < 2700 && i < 30000; i++) {
        if (i % 1200 === 1199) yield; const [x, y, tone] = torn[Math.floor(r() * torn.length)], n = [0, 1, 1, 1, 2, 2, 3][Math.floor(r() * 7)], [d, u] = near(n, x, y); if (d > 70 || x > 1470) continue;
        const b = Math.min(hit(x) + 0.03 + 0.25 * r() ** 1.5, 0.44 + 0.03 * r()); list.push(x, y, n, u, b, r(), bell() * 1.25, r(), 0, 0, 0, clamp(tone + 1, 4.3, 6.9)); made++;
      }
      for (let i = 0, made = 0; made < 330 && i < 9000; i++) { // le dernier ruban : il se pose sur les fleurs du cadre, de gauche à droite
        const [x, y, tone] = torn[Math.floor(r() * torn.length)], [d, u] = near(4, x, y); if (d > 75) continue; const seat = seats[Math.floor(r() * seats.length)], land = landing(...seat);
        list.push(x, y, 4, u, 0.385 + 0.10 * r(), r(), bell() * 1.1, r(), seat[0], seat[1], land - 0.055, clamp(tone + 1.4, 4.6, 7)); made++;
      }
      for (let i = 0; i < 16; i++) { const x = mix(720, 1300, r()), y = mix(70, 180, r()), n = 1 + Math.floor(r() * 3); list.push(x, y, n, near(n, x, y)[1], hit(x) + 0.03, 0.6 + 0.3 * r(), bell(), r(), 1, 0, 0, 5.6 + r()); } // ils tombaient déjà
      for (const [x, y, n, b, g] of [[1290, 200, 1, 0.33, 1.3], [1180, 40, 0, 0.36, -1.2], [1330, 262, 2, 0.39, 1.1], [1230, 110, 3, 0.40, 1.4], [1350, 190, 1, 0.41, -1.3]]) list.push(x, y, n, near(n, x, y)[1], b, 1.02, g, r(), 0, 0, 0, 6);
      yield; const hem = []; for (let i = 0; i < 620; i++) { const y = r(); hem.push(y + 0.035 * Math.sin(y * 31), bell() * 1.2, r(), r(), mix(4.6, 6.8, r()), 0, 0, 0); }
      // Les voiles : larges, à peine là ; puis trois traits fins, rares.
      const veil = []; [[0, 0.19, 0.34, 34, -6, 0.9, 0, 0.26], [0, 0.32, 0.40, 26, 14, 2.8, 1, 0.22], [1, 0.17, 0.38, 50, 6, 0.2, 1, 0.30], [1, 0.27, 0.42, 62, -14, 2.2, 0, 0.26], [1, 0.37, 0.36, 40, 10, 4.1, 1, 0.26], [2, 0.21, 0.36, 40, 0, 1.4, 0, 0.28], [2, 0.34, 0.42, 48, -10, 3.4, 1, 0.24], [3, 0.24, 0.36, 36, 8, 5.0, 0, 0.22], [3, 0.38, 0.34, 30, -8, 1.1, 1, 0.22], [4, 0.36, 0.30, 24, 0, 0.6, 1, 0.34],
        [0, 0.21, 0.26, 1.5, 22, 0, 0, 1.75], [1, 0.24, 0.30, 1.9, -30, 0, 1, 1.80], [2, 0.30, 0.26, 1.5, 24, 0, 0, 1.70], [1, 0.36, 0.24, 1.4, 34, 0, 0, 1.65]].forEach((v) => veil.push(...v));
      const next = { ...scene, stream: Q.store(list), hem: Q.swarm(hem), veil: Q.swarm(veil), grass: Q.store(S.grass(420)) };
      if (old) Q.drop(...Object.values(old)); else { Q.paths(lanes); yield* Q.warm({ flowers: next.near, drift: next.hem, stream: next.stream, hem: next.hem, veil: next.veil }, next.girl); const tiny = G.target(16, 16), other = G.target(16, 16); night({ uTex: other, uFront: 9, uSpot: [0, 0, 1], uT: 0, uP: 0, uTint: [0, 0, 0, 0], uMouse: [0, 0] }, tiny); yield "pause"; G.free(tiny); G.free(other); }
      P = next;
    }
    const shop = S.workshop(build, (a, b) => Math.abs(a.w / a.h - b.w / b.h) < 0.01 && a.r < b.r * 1.3); // une image plus petite garde le même décor
    const draw = (s) => {
      const { w, h, p, t } = s, spot = s.spot, r = spot.r; shop.want({ w, h, r, x: spot.x, y: spot.y }); Q.dye(s.base({}).uTint);
      if (cut?.w !== w || cut.h !== h) { G.free(cut); cut = G.target(w, h); }
      const V = viewOf(w, h), { GIRL, MOON } = S;
      // La caméra s'approche à peine, puis le vent l'entraîne.
      const push = 1.06 - 0.06 * ease.both(seg(p, 0, 0.42)), k = V[2] * push, dragged = w * 0.05 * seg(p, 0.30, 0.78) ** 2, mid = [V[0] + w / V[2] / 2, V[1] + h / V[2] / 2], view = [mid[0] - w / 2 / k + dragged / k, mid[1] - h / 2 / k, k];
      // Le frémissement d'abord ; puis le souffle, qui passe sur elle ; à la fin le vent du cadre, exactement.
      const stir = ease.both(seg(p, 0.05, 0.18)), on = ease.both(seg(p, hit(GIRL[0]) - 0.05, hit(GIRL[0]) + 0.08)), calm = ease.both(seg(p, 0.74, 0.91)), gust = [front(p), 210, 0.95];
      const q = seg(p, 0.475, 0.775), edge = mix(w + h * 0.62, -h * 0.66, mix(q ** 1.6, ease.both(q), 0.45)), dark = p < 0.775, cam = { uP: p, uUnit: h / 900, uWind: 0 };
      const f = ease.both(seg(p, LIFT, LAND)), from = [(GIRL[0] - view[0]) * k, (GIRL[1] - view[1]) * k], to = [spot.x + S.FEET[0] * r / 100, spot.y + S.FEET[1] * r / 100], tall = Math.exp(mix(Math.log(GIRL[2] * k), Math.log(S.TALL * r / 100), f)), air = ease.both(seg(p, LIFT, LIFT + 0.07)) * (1 - seg(p, 0.83, LAND));
      // Elle passe sous la photo, remonte à sa gauche et redescend sur la racine.
      const way = [from, [spot.x + r * 1.5, Math.max(from[1] - h * 0.10, spot.y + r * 1.9)], [to[0] - r * 0.12, to[1] + r * 0.8], to], c3 = [(1 - f) ** 3, 3 * f * (1 - f) ** 2, 3 * f * f * (1 - f), f ** 3], at = [0, 1].map((e) => way.reduce((sum, q, i) => sum + q[e] * c3[i], 0)); at[1] += air * h * 0.008 * Math.sin(p * 40) - 0.20 * r * Math.sin(Math.PI * seg(p, 0.76, LAND)) ** 2; const tug = on * (1 - calm);
      if (dark) {
        const side = sideOf(w, h), full = [V[0] - side / V[2], V[1], (w + 2 * side) / V[2], h / V[2]]; Q.begin(w, h, { uView: view, uT: t, uWind: 0.7 + 0.5 * stir, uGust: gust });
        // Au-delà du décor peint, la même nuit, prolongée par le bord de l'image.
        Q.picture({ tex: P.back.tex }, [full[0] - 2 * full[2], full[1] - 2 * full[3], 5 * full[2], 5 * full[3]], { uWind: 0, uCase: [-2, -2, 5, 5], uGust: [0, 1, 0] });
        Q.flowers(P.glints, { uWind: 0 }); Q.flowers(P.far); Q.picture(P.front, full, { uGrid: [64, 40] }); Q.flowers(P.grass); Q.flowers(P.near);
        Q.end(0, cut);
      }
      { const { gl } = G; gl.bindFramebuffer(gl.FRAMEBUFFER, G.scene.fbo); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
      // Tout se compose en couleurs d'écran, puis passe à la lumière. Le cadre attend sous la nuit, entier et fleuri.
      const lines = p > FROM ? Q.paths(currents(view, p, spot)) : null; Q.begin(w, h, { uT: t });
      if (edge < spot.x + r * 2.6 + h * 0.6) F.draw(spot, h, { t, girl: false, wind: mix(2.0, 1, calm) });
      if (dark) Q.over(night, s.base({ uTex: cut, uFront: edge, uDye: Q.colour })); Q.set({ uView: [0, 0, 1], uHole: [0, 0, 0, 0], ...cam });
      if (lines && p < 0.95) Q.veils(P.veil, { uPaths: lines });
      if (dark && p > 0.47) Q.petals("hem", P.hem, { uFront: edge, uPlain: 1 });
      if (p < 0.95) Q.petals("stream", P.stream, { uPaths: lines ?? Q.paths(currents(view, p, spot)), uCam: view, uSpot: [spot.x, spot.y, r], uGust: gust, uPlain: 1, uHole: [spot.x, h - spot.y, r * 0.985 * seg(p, 0.72, 0.76), 0], uMoon: [(MOON[0] - view[0]) * k, (MOON[1] - view[1]) * k, dark && edge > (MOON[0] - view[0]) * k ? MOON[2] * k : 0, 0], uGirl: [at[0] - tall * 0.05, at[1] - tall * 0.66, tall * 0.62, tall * 0.86] });
      // Elle : le vent la soulève sous son ombrelle, l'emporte et la pose au pied de la branche.
      Q.girl(P.girl, at, tall, { uView: [0, 0, 1], uHole: [0, 0, 0, 0], lift: mix(0.12 + 0.38 * stir, 1, on), uWind: mix(mix(0.25 + 0.55 * stir, 1, calm), 1.55, tug), lean: tug * 0.04 * (1 - air) + 0.12 * air * Math.sin(p * 15), turn: mix(0.02 * Math.sin(t * 0.7) + 0.11 * tug + 0.02 * Math.sin(p * 40) * tug, 0.04 * Math.sin(t * 0.7), calm) });
      Q.end(); G.finish({ ...S.FINISH, bloom: mix(0.10, S.FINISH.bloom, seg(p, 0.62, 0.86)) });
    };
    return Object.assign(draw, { ready: (ms) => !G.plan || shop.ready(ms, () => ({ w: G.plan.w, h: G.plan.h, r: G.plan.spot.r, x: G.plan.spot.x, y: G.plan.spot.y })) });
  };
})();
