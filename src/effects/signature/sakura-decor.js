// Sakura : le décor. Montagnes, lac, falaise, la silhouette à l'ombrelle, la rivière de pétales.
(() => {
  const S = globalThis.I42.signature.sakura, { mix, clamp, roll, noise, spline, brush, through, dot } = S;
  const HORIZON = 322;
  const ridge = (x, n, f = 1) => { let v = 0, a = 0.55, k = 0.0042 * f; for (let i = 0; i < 6; i++) { const q = noise(x * k + n * 9.7, n * 3.1 + i); v += a * (1 - Math.abs(q * 2 - 1)); a *= 0.5; k *= 2.1; } return v; };
  // Le fond de from à to (en largeur) : la bannière est parfois bien plus longue que le dessin d'origine.
  S.far = (x, from, to) => {
    // Trois chaînes en aplats, la brume à leur pied.
    [[70, 0.8, "#24366f", "#41549a", 1], [48, 1.3, "#182656", "#304384", 2], [27, 2.2, "#0f1a3e", "#213065", 3]].forEach(([high, f, a, b, n]) => {
      const top = (X) => HORIZON - 6 + n * 2 - high * (ridge(X, n, f) - 0.28) * mix(1.25, 0.8, clamp(X / 1420)); x.beginPath(); x.moveTo(from, HORIZON + 8); for (let X = from; X <= to; X += 1.5) x.lineTo(X, top(X)); x.lineTo(to, HORIZON + 8); const g = x.createLinearGradient(0, HORIZON - high, 0, HORIZON + 6); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fill();
    });
    // La rive : une frise de petits arbres, quelques cerisiers.
    const r = S.dice(5), wood = (X) => Math.max(0, noise(X * 0.011, 4) - 0.30) * 20;
    x.beginPath(); x.moveTo(from, HORIZON + 2); for (let X = from; X < to; X += 0.8) { const b = Math.abs(Math.sin(X * 0.31 + noise(X * 0.05, 8) * 9)); x.lineTo(X, HORIZON - wood(X) * (0.62 + 0.38 * b) - noise(X * 0.9, 3) * 1.2); } x.lineTo(to, HORIZON + 2); x.fillStyle = "#0d1636"; x.fill();
    for (let k = Math.floor(from / 200); k * 200 < to; k++) for (let i = 0; i < 100; i++) { const X = 200 * k + 60 + (r() + r() - 1) * 46, h = wood(X); if (h < 3) continue; dot(x, X, HORIZON - 1 - r() * h * 0.9, r.in(0.9, 1.9), r() * 6, 0.8, r() < 0.35 ? "#a87a9a" : "#5f4a78"); }
    const m = x.createLinearGradient(0, HORIZON - 34, 0, HORIZON + 6); m.addColorStop(0, "rgba(104,130,200,0)"); m.addColorStop(0.8, "rgba(104,130,200,.28)"); m.addColorStop(1, "rgba(104,130,200,.10)"); x.fillStyle = m; x.fillRect(from, HORIZON - 34, to - from, 40);
  };
  S.lake = (x, from, to, low = 430) => {
    const g = x.createLinearGradient(0, HORIZON, 0, 430); g.addColorStop(0, "#36508f"); g.addColorStop(0.12, "#1f3470"); g.addColorStop(0.55, "#111f48"); g.addColorStop(1, "#080f28"); x.fillStyle = g; x.fillRect(from, HORIZON, to - from, low - HORIZON + 2);
    const r = S.dice(8), n = Math.round((to - from) * 0.17); // des touches plates, plus longues en s'approchant
    for (let i = 0; i < n; i++) { const v = r() ** 1.4, y = HORIZON + 3 + v * 104, X = from + r() * (to - from), l = mix(14, 90, v) * r.in(0.4, 1); brush(x, [[X - l, y], [X, y + 0.4], [X + l, y]], (u) => Math.sin(Math.PI * u) * mix(0.4, 1.7, v), r() < 0.55 ? "rgba(5,10,32,.55)" : "rgba(82,108,176,.28)"); }
  };
  // Les reflets qui scintillent : le chemin de lune, et quelques éclats sur le reste du lac. Tons 20 à 23.
  S.glints = (moon, from) => {
    const r = S.dice(9), out = [], put = (X, y, l, h, tone) => out.push(X, y, l, 0, h / l, tone, 0, 0, 0, r(), 0, 0);
    for (let i = 0; i < 360; i++) { const v = r() ** 1.2, y = HORIZON + 2 + v * 106, spread = mix(110, 62, Math.sqrt(v)) + 40 * v * v, e = (r() + r() + r()) / 1.5 - 1; put(moon[0] + e * spread, y, mix(5, 24, v) * r.in(0.4, 1.1) * (1 - 0.5 * Math.abs(e)), mix(0.6, 2.2, v), r() < 0.5 ? 20 : r() < 0.6 ? 21 : 22); }
    for (let i = 0; i < 150; i++) { const v = r(), X = mix(from, 790, r()); put(X, HORIZON + 3 + v * 100, mix(6, 34, v) * r.in(0.5, 1), mix(0.5, 1.3, v), 23); }
    return out;
  };
  // La falaise : un éperon ; le dessus éclairé par la lune, la paroi en facettes.
  const back = [[792, 368], [806, 360], [838, 357], [900, 358], [980, 352], [1080, 350], [1200, 346], [1310, 338], [1450, 330]], front = [[1450, 424], [1300, 408], [1180, 412], [1060, 408], [960, 398], [890, 388], [836, 382], [800, 376]];
  // Des brins d'herbe qui bougent, par-dessus ceux du dessin : l'arrivée les couche sous le vent. Tons 24 et 25.
  S.grass = (n) => { const r = S.dice(52), out = []; for (let i = 0; i < n; i++) { const p = spline(r() < 0.45 ? back : front, r()); if (p[0] < 1440) out.push(p[0] + r.in(-2, 2), p[1] + r.in(0, 2), r.in(6, 13), 0, 1, r() < 0.3 ? 25 : 24, 0, 0, 1, r(), 0, 0); } return out; };
  S.cliff = (x) => {
    const face = [[790, 369], [800, 380], [822, 392], [838, 408], [872, 418], [890, 470], [1450, 470], [1450, 360], [900, 362]];
    x.beginPath(); face.forEach((p, i) => x[i ? "lineTo" : "moveTo"](...p)); x.closePath(); x.fillStyle = "#0b1230"; x.fill(); x.save(); x.clip();
    const r = S.dice(31), lip = (X) => { let best = front[0]; for (let k = 0; k < front.length - 1; k++) if (X <= front[k][0] && X >= front[k + 1][0]) { const u = (X - front[k + 1][0]) / (front[k][0] - front[k + 1][0]); return mix(front[k + 1][1], front[k][1], u); } return best[1]; };
    // La paroi : des coulées de roche, de grands pans puis des arêtes ; la lune n'accroche que la pointe.
    for (let i = 0; i < 210; i++) { const X = 802 + i / 210 * 620 + r.in(-4, 4), y = lip(X) + r() ** 2 * 34 - 4, l = r.in(12, 46), near = clamp(1 - (X - 800) / 330), t = r() + near * 0.35, lean = r.in(4, 13); brush(x, [[X, y], [X + lean * 0.3, y + l * 0.4], [X + lean, y + l]], (u) => r.in(1.2, 1.5) * (1 - u) ** 0.6 * (i % 3 ? 1.3 : 3.4) + 0.2, t > 1.12 ? "#7f92cf" : t > 0.92 ? "#3b4a86" : t > 0.62 ? "#1f2a58" : t > 0.35 ? "#131b3e" : "#070b1c"); }
    x.restore();
    through(x, [...back, ...front]); const g = x.createLinearGradient(800, 0, 1420, 0); g.addColorStop(0, "#46548f"); g.addColorStop(0.35, "#2f3a70"); g.addColorStop(1, "#1a2148"); x.fillStyle = g; x.fill();
    // L'herbe rase, puis les pétales tombés, serrés sous l'arbre.
    x.save(); x.clip(); for (let i = 0; i < 260; i++) { const X = 790 + r() * 640, y = 350 + r() * 70, l = r.in(10, 46); brush(x, [[X - l, y], [X, y - 0.6], [X + l, y]], (u) => Math.sin(Math.PI * u) * r.in(0.8, 2.2), r() < 0.5 ? "rgba(12,18,46,.40)" : "rgba(120,136,196,.20)"); }
    for (let i = 0; i < 2100; i++) { const X = 800 + r() * 630, y = 346 + r() * 76, d = noise(X * 0.02, y * 0.09); if (d < 0.40 + 0.25 * Math.abs(X - 1120) / 320) continue; x.beginPath(); x.ellipse(X, y, r.in(1, 2.5), r.in(0.5, 1), r.in(-0.4, 0.4), 0, 7); x.fillStyle = X < 1090 ? (r() < 0.5 ? "#f8c9d6" : "#bd86a8") : r() < 0.4 ? "#c98fb0" : "#77557f"; x.fill(); } x.restore();
    for (let i = 0; i < 420; i++) { const u = r(), p = spline(r() < 0.55 ? back : front, u); if (p[0] > 1425) continue; const h = r.in(3, 9) * mix(0.7, 1.2, noise(p[0] * 0.06, 2)); const near = p[1] > 372; brush(x, [[p[0], p[1] + 1], [p[0] - h * 0.18, p[1] - h * 0.55], [p[0] - h * 0.62, p[1] - h]], (k) => 0.75 * (1 - k) + 0.1, r() < 0.3 ? "#8a9acc" : near ? "#0e1530" : "#1a2450"); }
  };

  // La silhouette : de dos, un long manteau, les cheveux au vent, l'ombrelle rouge. Repère : pieds en (0, 0), taille 1, y vers le haut.
  // Une planche de quinze cases : jambes, manteau, cheveux, puis douze ouvertures de l'ombrelle. Les cases bougent ensuite dans la carte graphique.
  const BOX = S.box = { x: -0.75, y: -0.08, w: 1.5, h: 1.55, cols: 5, rows: 3, wide: 12 };
  const INK = "#0a0d26", COAT = "#1a2050", FOLD = "#34407e", RIM = "#eef2ff";
  function shape(x, pts, color, { rim = RIM, dx = 0.013, dy = -0.003, inside } = {}) { x.save(); through(x, pts); x.clip(); x.fillStyle = rim; x.fillRect(-2, -2, 4, 4); x.translate(dx, dy); through(x, pts); x.fillStyle = color; x.fill(); inside?.(); x.restore(); }
  const legs = (x) => { for (const [a, b] of [[-0.045, -0.055], [0.04, 0.05]]) shape(x, [[a - 0.028, 0.24, 0], [a + 0.028, 0.24, 0], [b + 0.024, 0.03], [b + 0.024, 0, 0], [b - 0.040, 0, 0], [b - 0.026, 0.03]], INK, { dx: 0.008 }); };
  function coat(x) { // serré à la taille, il s'ouvre et part à gauche
    shape(x, [[-0.085, 0.80], [0.0, 0.825], [0.085, 0.80], [0.105, 0.68], [0.072, 0.56], [0.10, 0.40], [0.125, 0.20], [0.115, 0.055, 0.2], [0.03, 0.045], [-0.05, 0.075, 0.4], [-0.14, 0.065], [-0.29, 0.15, 0.1], [-0.17, 0.30], [-0.105, 0.44], [-0.078, 0.57], [-0.105, 0.69]], COAT, { inside: () => {
      for (const [a, b, d, w] of [[-0.03, -0.17, 0.10, 0.013], [0.0, -0.08, 0.09, 0.010], [0.03, 0.03, 0.07, 0.012], [0.055, 0.09, 0.07, 0.008]]) brush(x, [[a, 0.55], [mix(a, b, 0.35), 0.36], [b, d]], (u) => w * u + 0.001, INK);
      brush(x, [[-0.05, 0.53], [-0.10, 0.38], [-0.22, 0.15]], (u) => 0.014 * u + 0.002, FOLD); brush(x, [[0.02, 0.54], [0.0, 0.34], [-0.02, 0.09]], (u) => 0.010 * u + 0.001, "#28336c"); brush(x, [[0.0, 0.79], [0.006, 0.70], [0.0, 0.59]], () => 0.003, INK); } });
    brush(x, [[-0.080, 0.575], [0, 0.562], [0.078, 0.575]], () => 0.022, "#4c5a9a"); brush(x, [[0.0, 0.565], [-0.05, 0.50], [-0.13, 0.46]], (u) => 0.013 * (1 - u * 0.5), FOLD); // la ceinture, son nœud
    shape(x, [[-0.085, 0.795], [-0.125, 0.70], [-0.138, 0.57], [-0.168, 0.40, 0.2], [-0.085, 0.41, 0.2], [-0.074, 0.56], [-0.060, 0.70]], COAT); shape(x, [[0.045, 0.785], [0.105, 0.78], [0.150, 0.70], [0.120, 0.635], [0.072, 0.640], [0.060, 0.70]], COAT); x.beginPath(); x.arc(0.075, 0.665, 0.018, 0, 7); x.fillStyle = "#ead3d6"; x.fill();
    shape(x, [[-0.045, 0.80], [0.045, 0.80], [0.038, 0.845], [-0.038, 0.845]], "#28336c"); shape(x, [[-0.062, 0.905], [-0.045, 0.965], [0.005, 0.985], [0.052, 0.96], [0.066, 0.90], [0.045, 0.845], [0, 0.83], [-0.045, 0.85]], INK);
  }
  const LOCKS = [[0.05, 0.80, -0.20, 0.72, -0.38, 0.79, 0.034], [0.02, 0.86, -0.18, 0.80, -0.42, 0.87, 0.030], [0.05, 0.86, -0.12, 0.66, -0.30, 0.64, 0.034], [0.0, 0.90, -0.17, 0.87, -0.33, 0.93, 0.020], [0.04, 0.84, -0.05, 0.62, -0.19, 0.55, 0.024]];
  const hair = (x) => LOCKS.forEach(([a, b, d, e, f, g, w], i) => { const pts = Array.from({ length: 9 }, (_, k) => { const u = k / 8, v = 1 - u; return [v * v * a + 2 * u * v * d + u * u * f, v * v * b + 2 * u * v * e + u * u * g + 0.018 * Math.sin(u * 7 + i) * u]; }); brush(x, pts, (u) => w * (0.6 + u) * (1 - u) ** 0.7 + 0.001, INK); if (i < 4) brush(x, pts.slice(1, 7).map(([p, q]) => [p, q + w * 0.45]), (u) => 0.0045 * Math.sin(Math.PI * u), "#a3b0e0"); });
  // L'ombrelle, de fermée (0) à ouverte (1) : les baleines s'écartent de la hampe, la toile se tend entre elles.
  const REDS = ["#ff7468", "#f54a4c", "#e53545", "#d02a40", "#bb213a", "#a51b36", "#8f1631", "#7c112d", "#690e29"];
  function parasol(x, o) {
    const at = [0.10, 1.10], tilt = -0.20, turn = (a, b) => [at[0] + a * Math.cos(tilt) - b * Math.sin(tilt), at[1] + a * Math.sin(tilt) + b * Math.cos(tilt)], tip = turn(0.02, 0.215), R = mix(0.034, 0.44, o), drop = mix(-0.21, 0, Math.sin(clamp(o) * Math.PI / 2)), n = REDS.length, pow = mix(1.05, 1.75, clamp(o));
    const rimAt = (a) => turn(Math.cos(a) * R, Math.sin(a) * mix(0.012, 0.075, clamp(o)) + drop), bow = (a, q) => { const e = rimAt(a); return [mix(tip[0], e[0], q ** mix(1, 0.88, clamp(o))), mix(tip[1], e[1], q ** pow)]; };
    brush(x, [turn(0, 0.15), [0.075, 0.665], [0.066, 0.60]], () => 0.008, INK);
    x.beginPath(); for (let i = 0; i <= 40; i++) x[i ? "lineTo" : "moveTo"](...rimAt(i / 40 * 6.283)); x.fillStyle = "#4e0c26"; x.fill();
    for (let i = 0; i < n; i++) {
      const a = Math.PI + Math.PI * i / n, b = Math.PI + Math.PI * (i + 1) / n, A = Array.from({ length: 13 }, (_, k) => bow(a, k / 12)), B = Array.from({ length: 13 }, (_, k) => bow(b, k / 12)), m = rimAt((a + b) / 2); m[1] += 0.022;
      x.beginPath(); A.forEach((p, k) => x[k ? "lineTo" : "moveTo"](...p)); x.quadraticCurveTo(m[0], m[1], ...B[12]); B.slice().reverse().forEach((p) => x.lineTo(...p)); x.closePath(); x.fillStyle = REDS[i]; x.fill();
      x.beginPath(); x.moveTo(...bow(a, 0.86)); x.lineTo(...bow(b, 0.86)); x.strokeStyle = i < 3 ? "#ffe0d6" : "#dc9296"; x.lineWidth = 0.012; x.stroke();
      if (i) { x.beginPath(); A.forEach((p, k) => x[k ? "lineTo" : "moveTo"](...p)); x.strokeStyle = "#5b0a22"; x.lineWidth = mix(0.003, 0.007, clamp(o)); x.stroke(); }
    }
    brush(x, Array.from({ length: 13 }, (_, k) => bow(Math.PI, k / 12)), (u) => 0.004 + 0.007 * Math.sin(Math.PI * u), "#fff0ea"); brush(x, [tip, [tip[0] + 0.012, tip[1] + 0.045]], () => 0.009, INK);
  }
  S.OPEN = (o) => 3 + Math.round(clamp(o / 1.08) * (BOX.wide - 1)); // la case d'une ouverture
  S.girl = function* (size) {
    const c = document.createElement("canvas"), W = Math.ceil(size * BOX.w), H = Math.ceil(size * BOX.h); c.width = W * BOX.cols; c.height = H * BOX.rows; const x = c.getContext("2d");
    for (let i = 0; i < 15; i++) { x.save(); x.beginPath(); x.rect((i % 5) * W, Math.floor(i / 5) * H, W, H); x.clip(); x.translate((i % 5 + 0.5) * W, Math.floor(i / 5) * H + H * (BOX.h + BOX.y) / BOX.h); x.scale(W / BOX.w, -H / BOX.h); x.lineJoin = x.lineCap = "round"; [legs, coat, hair][i]?.(x); if (i > 2) parasol(x, (i - 3) / (BOX.wide - 1) * 1.08); x.restore(); if (i % 5 === 4) yield; }
    return c;
  };

  S.HORIZON = HORIZON;
})();
