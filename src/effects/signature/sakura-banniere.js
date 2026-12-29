// Sakura : la bannière. Un cerisier géant au bord du lac, la lune derrière lui ; à son pied, une silhouette à l'ombrelle rouge regarde partir la rivière de pétales.
// Le monde a 430 unités de haut dans la bannière ; l'arrivée montre le même, avec plus de ciel.
(() => {
  const I42 = globalThis.I42, S = I42.signature.sakura, { mix, clamp, roll, bunch, spline, brush, wood } = S;
  const MOON = S.MOON = [836, 196, 160], GIRL = S.GIRL = [868, 373, 96], RIGHT = 1440;
  // Le ciel, en couleurs d'écran, sous le dessin des montagnes et du lac.
  S.SKY = /* glsl */ `uniform sampler2D uPaint; uniform vec3 uMoon, uView; uniform float uHaze; out vec4 o;
void main() { vec2 u = gl_FragCoord.xy / uRes, p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uView.z + uView.xy, q = (p - uMoon.xy) / uMoon.z; float r = length(q), px = 1.2 / uMoon.z / uView.z, y = p.y / 330.;
  vec3 c = mix(vec3(.020, .032, .095), vec3(.062, .098, .262), smoothstep(-.1, 1.1, y)); c = mix(c, vec3(.215, .285, .53), smoothstep(.35, 1.05, y) * smoothstep(1500., 100., abs(p.x - uMoon.x) * 2.2) * .75);
  c += vec3(.19, .235, .38) * exp(-max(r - 1., 0.) * 2.1) * .72;
  vec2 g = p / 17., i = floor(g), f = fract(g) - .5 - (hash2(i) - .5) * .8; float n = hash(i + 7.), star = smoothstep(.075 * (.5 + n), .0, length(f)) * step(.66, n); c += vec3(.78, .84, 1.) * star * (.25 + .75 * hash(i + 3.)) * smoothstep(1.2, 2.6, r) * smoothstep(1., .35, y);
  // La lune : pâle, ses mers en deux aplats adoucis, un bord un peu plus chaud.
  float m = fbm(q * 1.7 + 4.2) + .35 * fbm(q * 4.5 + 9.), sea = smoothstep(.62, .70, m) * .55 + smoothstep(.76, .82, m) * .45; vec3 disc = mix(vec3(.985, .965, .935), vec3(.80, .815, .875), sea * .62); disc = mix(disc, vec3(.84, .84, .91), smoothstep(.2, 1., q.y) * .55); disc *= 1. - .07 * smoothstep(.7, 1., r);
  c = mix(c, disc, smoothstep(px, -px, r - 1.));
  for (int k = 0; k < 3; k++) { float a = float(k), h = fbm(vec2(p.x * .0042 + a * 5.3, p.y * .034 + a * 3.)); float band = smoothstep(26., 0., abs(p.y - (118. + 74. * a) - 16. * sin(p.x * .006 + a * 2.))); float v = smoothstep(.50, .56, h * .75 + band * .32) * band; c = mix(c, mix(vec3(.115, .165, .36), vec3(.55, .61, .78), exp(-r * r * .55)), v * .58 * uHaze); }
  vec4 t = texture(uPaint, u); o = vec4(t.rgb + clamp(c, 0., 1.) * (1. - t.a), 1.); }`;
  const CROWN = {
    back: [[1010, 40, 110, 36, 0.2], [1130, 70, 110, 58, 0.2], [1250, 66, 130, 62, 0.3], [1380, 96, 100, 66, 0.3], [900, 50, 76, 24, 0.2], [1300, 168, 96, 34, 0.4], [1402, 46, 60, 34, 0.25]],
    front: [[748, 116, 46, 17, 0.5], [826, 72, 66, 26, 0.6], [928, 52, 86, 34, 0.5], [1034, 44, 84, 40, 0.6], [1016, 96, 46, 18, 0.8], [1040, 124, 28, 14, 0.85], [1024, 146, 14, 10, 0.9], [1180, 22, 118, 50, 0.5], [1226, 112, 66, 30, 0.7], [1330, 122, 84, 40, 0.8], [1340, 26, 110, 46, 0.6], [1404, 186, 60, 26, 0.8],
      // L'intérieur, à droite : des bouquets plus près de nous, que la lune touche encore.
      [1290, 66, 42, 20, 0.75, -0.04], [1382, 72, 46, 22, 0.75, -0.04], [1246, 158, 34, 14, 0.8, -0.03], [1318, 182, 40, 15, 0.85, -0.03], [1424, 128, 34, 18, 0.85, -0.03]],
    // Le haut de la couronne : seule l'arrivée le montre.
    top: [[1000, -22, 96, 38, 0.3], [1120, -58, 120, 46, 0.35], [1250, -44, 120, 48, 0.4], [1370, -30, 110, 46, 0.45], [1180, -18, 70, 28, 0.7], [1310, 4, 60, 26, 0.7]],
  };
  const FORK = [1090, 150];
  // La rivière : trois courants qui se tressent, de la couronne vers la gauche.
  const FLOW = [[[1400, 196], [1290, 226], [1180, 272], [1040, 290], [900, 262], [700, 190], [430, 218], [-60, 130]], [[1010, 120], [930, 196], [800, 244], [640, 222], [480, 190], [300, 226], [130, 246], [-60, 214]], [[1240, 150], [1170, 250], [1090, 316], [980, 322], [820, 290], [620, 236], [330, 250], [-60, 158]]];
  S.FLOW = new Float32Array(FLOW.flat().flatMap(([x, y]) => [x, y, 0, 0]));

  // Tout ce qui ne bouge pas, et les listes de ce qui bouge. view : [x0, y0, pixels par unité] ; tall : l'arbre entier.
  S.scenery = function* (G, Q, sky, { w, h, view, tall = false, torn = null }) {
    const [x0, y0, k] = view, x1 = x0 + w / k, low = y0 + h / k, layer = () => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.scale(k, k); x.translate(-x0, -y0); return [c, x]; };
    yield* Q.stock(); yield; let [c, x] = layer(); S.far(x, Math.min(-5, x0 - 5), x1 + 5); yield; S.lake(x, x0 - 5, x1 + 5, low); yield;
    const paint = Q.paint(c), back = G.target(w, h); yield; sky({ uPaint: paint, uMoon: MOON, uView: view, uHaze: 1, uT: 0, uP: 0, uSpot: [0, 0, 1], uTint: [0, 0, 0, 0], uMouse: [0, 0] }, back); Q.drop(paint); yield;
    [c, x] = layer(); S.cliff(x); if (low > 470) { x.fillStyle = "#070b1c"; x.fillRect(892, 468, 600, low - 466); } yield; const ends = yield* S.tree(x);
    x.beginPath(); x.ellipse(GIRL[0] + 10, GIRL[1] + 3, 26, 3.4, 0.1, 0, 7); x.fillStyle = "rgba(6,9,28,.55)"; x.fill(); yield;
    const front = Q.paint(c); yield;
    const born = (X, Y) => clamp(Math.hypot(X - FORK[0], (Y - FORK[1]) * 1.3) / 400), stiff = (X, Y) => mix(0.35, 1.5, clamp((Math.hypot(X - 1100, Y - 200) - 60) / 330)), far = [], near = [], tips = ends.filter(([, y, d], i) => (tall || y > 60) && d < 3 && i % 5 !== 2);
    yield* S.cloud(far, tall ? [...CROWN.top.slice(0, 4), ...CROWN.back] : CROWN.back, { moon: MOON, seed: 4, dim: 0.13, born, stiff });
    yield* S.cloud(near, [...tips.map(([X, Y], i) => [X, Y, 4 + 5 * roll(i), 4 + 3.5 * roll(i + 9), 0.1, X > 1100 ? 0.08 : 0.04]), [1079, 246, 5, 5, 0.9], [1099, 292, 4, 4, 0.9], ...(tall ? CROWN.top.slice(4) : []), ...CROWN.front], { moon: MOON, seed: 9, born, stiff });
    // Quelques vraies fleurs dans les masses, là où la lune donne.
    const r = S.dice(14); for (const [X, Y, n, s] of [[846, 60, 3, 6.5], [932, 38, 4, 7], [1016, 60, 3, 6.5], [1210, 96, 3, 7], [1330, 104, 4, 7.5], [1390, 172, 3, 7], [1172, 30, 3, 7], [752, 112, 2, 6]]) bunch(near, r, X, Y, n, s, { born: born(X, Y), stiff: stiff(X, Y) });
    if (torn) for (let i = 0; i < near.length; i += S.SIZE) if (near[i + 5] < 8) torn.push([near[i], near[i + 1], near[i + 5]]); // d'où les pétales s'arrachent
    const girl = yield* S.girl(Math.min(560, GIRL[2] * k * 1.5)); yield;
    return { back, front, far: Q.store(far), near: Q.store(near), glints: Q.store(S.glints(MOON, x0)), girl: Q.paint(girl) };
  };
  // Le rameau du premier plan : un bois clair qu'on suit de bout en bout, les fleurs en bouquets espacés.
  const BOUGH = [[1452, 330, 11], [1400, 358, 9], [1344, 362, 7], [1290, 382, 5.4], [1238, 380, 3.6], [1196, 392, 1]];
  function* spray(Q, k) {
    const c = document.createElement("canvas"); c.width = Math.ceil(280 * k); c.height = Math.ceil(140 * k); const x = c.getContext("2d"); x.scale(k, k); x.translate(-1180, -300);
    for (const p of [[[1384, 360, 4], [1370, 336, 2.4], [1352, 326, 0.6]], [[1312, 374, 3.6], [1300, 398, 2.4], [1306, 420, 0.8]], [[1262, 381, 2.6], [1250, 362, 1.6], [1234, 354, 0.5]]]) wood(x, p, { veins: 4, twist: 0.4, seed: p[0][0], rim: 0.8 });
    wood(x, BOUGH, { veins: 11, twist: 0.8, seed: 6, rim: 1.6, gnarl: 1.3 }); yield;
    const list = [], r = S.dice(6), stalk = (X, Y, a, b) => brush(x, [[a, b], [(X + a) / 2 + 2, (Y + b) / 2 + 2], [X, Y]], () => 0.8, "#7a4a66");
    for (const [X, Y, n, s, lit = 1] of [[1346, 338, 6, 15], [1300, 406, 7, 17], [1238, 364, 4, 13.5], [1200, 396, 6, 16], [1394, 384, 7, 18], [1428, 326, 5, 15, 0.85], [1254, 402, 4, 13, 0.85]]) { bunch(list, r, X, Y, n, s, { lit, stiff: 0.8, wide: 1.6 }); }
    for (const [X, Y, a, p, q] of [[1366, 402, 2.7, 1352, 366], [1330, 344, -0.5, 1338, 360], [1276, 418, 3.4, 1284, 386], [1214, 368, -0.7, 1226, 380]]) { stalk(X, Y, p, q); list.push(X, Y, 8, a, 1, 14, 0, 0, 0.8, 0.4, 0, 0); }
    return { wood: Q.paint(c), flowers: Q.store(list) };
  }
  S.rivers = (count) => { const r = S.dice(77), out = []; for (let i = 0; i < count; i++) { const n = r() < 0.55 ? 0 : r() < 0.55 ? 1 : 2, u = r(), g = ((r() + r() + r()) / 1.5 - 1) * (r() < 0.14 ? 2.6 : 1); if (S.noise(u * 26 + n * 9, g * 2.2 + 5) < 0.37) continue; out.push(n, u, g, r() ** 4, r(), r(), r(), 0); } return out; }; // des paquets et des vides, comme une rafale

  S.banner = (G) => {
    const Q = S.quill(G, ["river"]), sky = G.raw(S.SKY); let P = null;
    const viewOf = (w, h, room) => { const tall = w / h < 1.6 ? 0.80 : 1, k = h / 430 * tall, wide = w / k, x0 = Math.min(RIGHT - wide, wide < 700 ? 900 - wide * 0.55 : 1010 - (room?.x ?? 0.74) * wide + 20); return [x0, 430 - h / k, k]; }; // sur un téléphone : la lune et la silhouette, plus de ciel
    function* build({ w, h, view }) {
      const old = P, scene = yield* S.scenery(G, Q, sky, { w, h, view, tall: view[1] < -4 }), bough = yield* spray(Q, view[2]); yield;
      const next = { ...scene, full: [view[0], view[1], w / view[2], h / view[2]], wood: bough.wood, blooms: bough.flowers, river: Q.swarm(S.rivers(Math.round(7400 * clamp((RIGHT - view[0]) / 1440, 0.8, 1.7)))) }; if (!old) yield* Q.warm({ flowers: next.blooms, river: next.river }, next.girl); P = next; if (old) { delete old.full; Q.drop(...Object.values(old)); }
    }
    const specOf = (w, h, room) => ({ w, h, view: viewOf(w, h, room) }), shop = S.workshop(build, (a, b) => Math.abs(a.view[0] - b.view[0]) < 0.5 && Math.abs(a.view[1] - b.view[1]) < 0.5 && Math.abs(a.w / a.view[2] - b.w / b.view[2]) < 1.5 && a.view[2] < b.view[2] * 1.05 && a.view[2] > b.view[2] * 0.5);
    const guess = () => { const box = G.canvas.parentElement, [w, h] = [box?.clientWidth || 1200, box?.clientHeight || 340], k = Math.min(1.5, Math.sqrt(1.5e6 / (w * h))); return specOf(Math.round(w * k), Math.round(h * k)); };
    return Object.assign((s) => {
      const { w, h, t } = s, spec = specOf(w, h, s.room); shop.want(spec, I42.fx?.still?.("cover")); Q.dye(s.base({}).uTint); const { view } = spec, { full } = P, gust = 1 + 0.35 * Math.sin(t * 0.43) + 0.15 * Math.sin(t * 0.97);
      Q.begin(w, h, { uView: view, uT: t, uWind: 1.25 * gust, uSpot: [0, 0, 1] });
      Q.picture({ tex: P.back.tex }, full, { uWind: 0 }); Q.flowers(P.glints, { uWind: 0 });
      Q.flowers(P.far); Q.picture(P.front, full); Q.flowers(P.near);
      Q.girl(P.girl, GIRL, GIRL[2], { turn: 0.03 * Math.sin(t * 0.6), uWind: gust });
      Q.petals("river", P.river, { uFlow: S.FLOW, uMoon: [...MOON, 0], uGirl: [GIRL[0], 316, 26, 74], uLeft: Math.min(-60, view[0] - 40) });
      Q.picture(P.wood, [1180, 300, 280, 140]); Q.flowers(P.blooms);
      Q.end(w / h < 1.6 ? 2 : 1); // sur un téléphone, le texte est devant tout : la scène s'éteint
      G.finish({ bloom: 0.10, spread: 0.6 });
    }, { ready: (ms) => shop.ready(ms, guess) });
  };
})();
