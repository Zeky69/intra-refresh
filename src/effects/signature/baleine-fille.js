// Baleine céleste : la fille dans sa barque, de dos, une lanterne levée. Dessinée au trait dans une toile, douze fois par seconde : cheveux, robe et ruban suivent le vent.
(() => {
  const I42 = globalThis.I42, B = I42.signature.baleine;
  // La feuille : x de -0.95 à 0.95, y de -0.30 à 1.30 (1 : la taille de la fille ; 0 : ses pieds).
  const BOX = B.girlBox = { x: -0.95, y: -0.30, w: 1.9, h: 1.6 };
  const INK = "#1a0f3d", C = { hair: "#2c1c63", hair2: "#4a2f8c", dress: "#cdb2e6", fold: "#9a7cc8", lit: "#fff0d8", skin: "#d897a6", skin2: "#a9668e", sash: "#f2506a", sash2: "#b52f63", wood: "#5b2a5c", wood2: "#3b1a4c", edge: "#ffbe86", lamp: "#ffe9a8" };
  B.girlSheet = (size) => { const canvas = document.createElement("canvas"); canvas.width = Math.round(size * BOX.w); canvas.height = Math.round(size * BOX.h); return { canvas, x: canvas.getContext("2d"), size }; };

  // Une forme fermée (ou un trait) qui passe en douceur par des points.
  function through(x, pts, closed = true) {
    const n = pts.length, at = (i) => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
    x.beginPath(); x.moveTo(...pts[0]);
    for (let i = 0; i < (closed ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), k = b[2] ?? 1, l = c[2] ?? 1; x.bezierCurveTo(b[0] + (c[0] - a[0]) / 6 * k, b[1] + (c[1] - a[1]) / 6 * k, c[0] - (d[0] - b[0]) / 6 * l, c[1] - (d[1] - b[1]) / 6 * l, c[0], c[1]); }
    if (closed) x.closePath();
  }
  // Un aplat cerné d'encre, éclairé sur un bord : la lumière dépasse de l'ombre, du côté du soleil.
  function shape(x, pts, color, { rim = C.lit, dx = -0.011, dy = -0.004, line = 0.0105, inside } = {}) {
    x.save(); through(x, pts); x.lineWidth = line * 2; x.strokeStyle = INK; x.lineJoin = "round"; x.stroke(); x.clip(); x.fillStyle = rim; x.fillRect(-2, -2, 4, 4); x.translate(dx, dy); through(x, pts); x.fillStyle = color; x.fill(); x.translate(-dx, -dy); inside?.(x); x.restore();
  }
  // Une mèche : un trait plein qui s'affine, le long de points.
  function lock(x, pts, wide, color) {
    const L = [], R = [], n = pts.length; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = i / (n - 1), w = wide * (k < 0.35 ? 0.6 + k * 1.15 : (1 - k) / 0.65) + 0.0008, nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w; L.push([p[0] + nx, p[1] + ny]); R.unshift([p[0] - nx, p[1] - ny]); });
    through(x, [...L, ...R]); x.fillStyle = color; x.fill();
  }

  // t : le temps ; wind : la force du vent (vers la gauche) ; lift : la lanterne, de 0 (basse) à 1 (levée) ; glow : sa lumière ; look : la tête vers la baleine.
  B.girl = ({ canvas, x, size }, { t = 0, wind = 1, lift = 1, glow = 1, rock = 0 } = {}) => {
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, canvas.width, canvas.height); x.setTransform(size, 0, 0, -size, -BOX.x * size, (BOX.y + BOX.h) * size); x.rotate(rock); x.lineCap = "round";
    const S = (k, f = 1) => Math.sin(t * 5.2 * f - k * 3.4) * wind;
    // La barque : le bordage du fond, puis (plus bas) celui de devant, qui cache les pieds.
    const far = [[-0.80, 0.135], [-0.5, 0.045], [0, 0.015], [0.5, 0.05], [0.82, 0.21], [0.60, 0.02], [0, -0.04], [-0.6, 0.0]];
    shape(x, far, C.wood2, { rim: "#a5527a", dy: -0.012, dx: 0 });

    // Les jambes, nues, un pied en avant.
    shape(x, [[-0.052, 0.40], [0.004, 0.40], [-0.006, 0.22], [-0.012, 0.05], [0.004, -0.03], [-0.056, -0.03], [-0.050, 0.06], [-0.066, 0.23]], C.skin2, { rim: C.skin });
    shape(x, [[0.004, 0.40], [0.068, 0.40], [0.066, 0.23], [0.052, 0.05], [0.066, -0.03], [0.012, -0.03], [0.014, 0.06], [0.010, 0.22]], C.skin2, { rim: "#ffd3b0" });

    // Le bras gauche, le long du corps, un peu écarté.
    shape(x, [[-0.078, 0.785], [-0.108, 0.76], [-0.140, 0.66], [-0.158, 0.565], [-0.176, 0.480], [-0.168, 0.455], [-0.150, 0.462], [-0.142, 0.500], [-0.128, 0.570], [-0.100, 0.660], [-0.060, 0.735]], C.skin2, { rim: C.skin });

    // Le ruban de la ceinture, qui claque derrière.
    for (const [o, w, f] of [[0, 0.026, 1], [1.4, 0.020, 1.25]]) lock(x, Array.from({ length: 9 }, (_, i) => { const k = i / 8; return [-0.045 - k * (0.30 + 0.10 * wind) - 0.02 * o, 0.565 - 0.06 * k - 0.05 * o * k + (0.055 * k) * S(k * 1.4 + o, f) - (1 - wind) * 0.18 * k * k]; }), w, o ? C.sash2 : C.sash);

    // La robe : ajustée en haut, ouverte et gonflée par le vent en bas.
    const hem = Array.from({ length: 8 }, (_, i) => { const k = i / 7; return [0.150 - k * (0.36 + 0.06 * wind), 0.292 + 0.020 * Math.sin(k * 11 + 1) + 0.030 * k * k * wind + 0.022 * S(k * 1.6, 0.9) * (0.3 + k)]; });
    shape(x, [[0.030, 0.822], [0.078, 0.796], [0.082, 0.735], [0.066, 0.655], [0.060, 0.600], [0.082, 0.520], [0.118, 0.400], ...hem, [-0.160, 0.420], [-0.086, 0.540], [-0.058, 0.600], [-0.066, 0.660], [-0.084, 0.740], [-0.078, 0.796], [-0.030, 0.822]], C.dress, {
      dx: -0.014, inside(c) {
        // Les plis partent de la taille et s'ouvrent vers l'ourlet.
        for (let i = 0; i < 7; i++) { const k = (i + 0.35) / 7, a = [0.052 - 0.108 * k, 0.590], b = [hem[Math.min(7, Math.round(k * 7))][0] * 0.96, hem[Math.min(7, Math.round(k * 7))][1] - 0.01], m = [(a[0] + b[0]) / 2 + 0.012, (a[1] + b[1]) / 2 + 0.02]; lock(c, [b, [b[0] * 0.75 + m[0] * 0.25, b[1] * 0.75 + m[1] * 0.25], m, a], 0.017 + 0.006 * (i % 3), i % 2 ? C.fold : "#b497da"); }
        through(c, [[-0.10, 0.83], [-0.030, 0.83], [-0.036, 0.72], [-0.020, 0.62], [-0.07, 0.60], [-0.11, 0.72]]); c.fillStyle = C.fold; c.fill();
        c.lineWidth = 0.004; c.strokeStyle = "#7f5fb4"; through(c, [[0.006, 0.80], [0.012, 0.72], [0.004, 0.62]], false); c.stroke();
      } });
    // La ceinture et son nœud.
    shape(x, [[0.066, 0.632], [0.000, 0.618], [-0.064, 0.632], [-0.060, 0.584], [0.000, 0.572], [0.062, 0.584]], C.sash2, { rim: "#ff8f86", line: 0.007 });
    for (const [a, b] of [[-1, 0.02], [1, -0.02]]) shape(x, [[-0.022, 0.603], [-0.022 + a * 0.050, 0.648 + b], [-0.022 + a * 0.078, 0.612 + b], [-0.022 + a * 0.048, 0.572]], C.sash, { rim: "#ffa694", line: 0.007 });

    // Le bras droit lève la lanterne.
    const el = [0.142 + 0.028 * (1 - lift), 0.800 - 0.115 * (1 - lift) + 0.045 * lift], ha = [0.228 + 0.03 * (1 - lift), 0.71 + 0.255 * lift], sw = 0.018 * Math.sin(t * 2.1) + 0.01 * S(0.4, 0.5);
    { const w = 0.021, n = (a, b, q) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l * q, (b[0] - a[0]) / l * q]; }, s0 = [0.062, 0.776], u = n(s0, el, w), v = n(el, ha, w * 0.74);
      shape(x, [[s0[0] + u[0], s0[1] + u[1] + 0.008], [el[0] + (u[0] + v[0]) / 2, el[1] + (u[1] + v[1]) / 2], [ha[0] + v[0] * 0.75, ha[1] + v[1] * 0.75], [ha[0] + 0.012, ha[1] + 0.030], [ha[0] + 0.022, ha[1] + 0.006], [ha[0] - v[0] * 0.75, ha[1] - v[1] * 0.75], [el[0] - (u[0] + v[0]) / 2, el[1] - (u[1] + v[1]) / 2], [s0[0] - u[0], s0[1] - u[1] - 0.012]], C.skin, { rim: "#ffe3bd", dx: -0.006, dy: -0.006 });
      // La manche courte.
      shape(x, [[0.026, 0.822], [0.074, 0.812], [0.112 + u[0] * 0.9, 0.800 + u[1] * 1.6], [0.116 - u[0] * 1.1, 0.780 - u[1] * 1.7], [0.074, 0.728], [0.040, 0.760]], C.dress, { rim: C.lit }); }
    // La lanterne : une tige, un corps de papier, un reflet.
    { const a = [ha[0] + 0.012, ha[1] + 0.012], b = [ha[0] + 0.135, ha[1] + 0.085]; x.lineWidth = 0.013; x.strokeStyle = INK; through(x, [[a[0] - 0.03, a[1] - 0.026], [a[0] + 0.06, a[1] + 0.058], b], false); x.stroke(); x.lineWidth = 0.005; x.strokeStyle = C.edge; x.stroke();
      const c = [b[0] + sw, b[1] - 0.095]; x.lineWidth = 0.004; x.strokeStyle = INK; x.beginPath(); x.moveTo(...b); x.lineTo(c[0], c[1] + 0.05); x.stroke();
      const q = [[c[0] - 0.026, c[1] + 0.050], [c[0] + 0.026, c[1] + 0.050], [c[0] + 0.050, c[1] + 0.008], [c[0] + 0.028, c[1] - 0.046], [c[0] - 0.028, c[1] - 0.046], [c[0] - 0.050, c[1] + 0.008]];
      shape(x, q, glow > 0.3 ? C.lamp : "#d8a57e", { rim: "#fffdf0", dx: -0.008, line: 0.009, inside(g) { g.strokeStyle = "#ff9b5e"; g.lineWidth = 0.004; for (const y of [0.030, 0.008, -0.016]) { g.beginPath(); g.ellipse(c[0], c[1] + y, 0.055, 0.010, 0, Math.PI, 2 * Math.PI); g.stroke(); } } });
      x.fillStyle = INK; x.fillRect(c[0] - 0.026, c[1] + 0.044, 0.052, 0.013); x.fillRect(c[0] - 0.026, c[1] - 0.057, 0.052, 0.013); B.lamp = [c[0] * Math.cos(rock) - c[1] * Math.sin(rock), c[1] * Math.cos(rock) + c[0] * Math.sin(rock)]; }

    // Le cou, la joue tournée vers le ciel, l'oreille.
    shape(x, [[-0.022, 0.88], [0.030, 0.88], [0.034, 0.815], [0, 0.800], [-0.032, 0.815]], C.skin2, { rim: C.skin });
    shape(x, [[0.020, 0.985], [0.060, 0.975], [0.073, 0.945], [0.080, 0.928], [0.070, 0.918], [0.070, 0.900], [0.052, 0.878], [0.018, 0.872], [0, 0.92]], C.skin, { rim: "#ffe3bd", dx: -0.009, dy: 0.002 });
    x.lineWidth = 0.006; x.strokeStyle = INK; through(x, [[0.062, 0.944], [0.052, 0.948], [0.046, 0.944]], false); x.stroke();

    // Les cheveux : une masse, des mèches longues que le vent emporte, des reflets.
    const long = (o, len, f = 1, drop = 0) => Array.from({ length: 10 }, (_, i) => { const k = i / 9, b = wind * 0.92; return [0.004 - 0.052 * o - k * len * (0.16 + 0.60 * b) + 0.018 * k * S(k * 2 + o, f), 0.955 - 0.05 * o - k * len * (0.95 - 0.62 * b) - drop * k + 0.052 * k * S(k * 1.9 + o * 1.3, f)]; });
    const locks = []; for (let i = 0; i < 15; i++) { const o = i / 14; locks.push([long(o, 0.44 + 0.22 * Math.abs(Math.sin(i * 2.7)), 0.8 + 0.05 * (i % 5), 0.05 * Math.sin(i * 1.7)), 0.030 - 0.007 * (i % 3)]); }
    for (const [p, w] of locks) lock(x, p, w + 0.009, INK); // le cerne d'abord, puis la couleur
    const head = [[0.046, 0.990], [0.010, 1.012], [-0.040, 1.004], [-0.078, 0.965], [-0.088, 0.915], [-0.078, 0.850], [-0.044, 0.800], [0.002, 0.800], [0.022, 0.850], [0.032, 0.900], [0.044, 0.935], [0.062, 0.962]];
    shape(x, head, C.hair, { rim: "#ffb98f", dx: -0.010, dy: -0.009 });
    locks.forEach(([p, w], i) => lock(x, p, w, i % 4 === 1 ? C.hair2 : C.hair));
    for (const i of [2, 6, 11]) lock(x, locks[i][0].map(([a, b], j) => [a + 0.004, b + 0.010 - 0.0006 * j]), 0.0065, "#ff9f94"); // le contre-jour accroche quelques mèches
    x.save(); through(x, head); x.clip(); for (const [a, w] of [[-0.052, 0.016], [-0.022, 0.012], [0.008, 0.008]]) lock(x, [[a - 0.010, 0.975], [a - 0.004, 0.945], [a - 0.014, 0.905]], w, "#7a55b8"); x.restore();
    for (const [a, l] of [[0.040, 0.10], [0.058, 0.07]]) lock(x, [[a, 0.984], [a + 0.012, 0.960], [a - 0.01 - l * 0.4 * wind, 0.930 + 0.01 * S(a * 9)], [a - 0.02 - l * wind, 0.905 + 0.02 * S(a * 9 + 1)]], 0.006, C.hair);
    // Le ruban dans les cheveux.
    shape(x, [[-0.050, 0.905], [-0.105, 0.950], [-0.120, 0.905], [-0.062, 0.890]], C.sash, { rim: "#ffa694", line: 0.007 }); shape(x, [[-0.050, 0.898], [-0.100, 0.862], [-0.074, 0.838], [-0.046, 0.882]], C.sash2, { rim: C.sash, line: 0.007 });

    // Le bordage de devant.
    const near = [[-0.86, 0.200], [-0.74, 0.105], [-0.45, 0.035], [0, 0.008], [0.45, 0.040], [0.74, 0.130], [0.90, 0.262], [0.86, 0.150], [0.70, -0.030], [0.42, -0.120], [0, -0.142], [-0.42, -0.120], [-0.70, -0.030], [-0.83, 0.090]];
    shape(x, near, C.wood, { rim: C.edge, dx: 0, dy: -0.016, line: 0.013, inside(c) {
      c.strokeStyle = C.wood2; c.lineWidth = 0.008; for (const d of [0.042, 0.082, 0.120]) { through(c, [[-0.86, 0.17 - d * 0.7], [-0.45, 0.018 - d], [0, -0.010 - d], [0.45, 0.022 - d], [0.88, 0.20 - d * 0.7]], false); c.stroke(); }
      c.fillStyle = "rgba(40,14,70,.42)"; through(c, [[-0.9, 0.05], [-0.45, -0.060], [0, -0.080], [0.45, -0.055], [0.9, 0.09], [0.9, -0.3], [-0.9, -0.3]]); c.fill();
    } });
  };
})();
