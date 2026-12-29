// Anime : ce qui est dessiné au trait et à l'aplat (la ville, les fils, la silhouette). Chaque couleur est un masque, éclairé plus tard par paper() :
// rouge, la demi-teinte ; vert, la lumière du couchant ; bleu, les faces que la comète éclaire.
(() => {
  const I42 = globalThis.I42, A = I42.signature.anime, { clamp, mix } = I42.signature.tools;
  const tone = (r, g = 0, b = 0, a = 1) => `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`;
  function board(w, h) { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return c.getContext("2d", { willReadFrequently: false }); }
  // Une forme « cel » : un aplat, puis un croissant net du côté de chaque lumière (warm et cold : [force, dx, dy]).
  function cel(x, path, base, warm, cold) {
    x.save(); x.clip(path); x.fillStyle = tone(base); x.fill(path); x.globalCompositeOperation = "lighter";
    for (const [k, light] of [[1, warm], [2, cold]]) if (light?.[0]) { const q = new Path2D(path); q.addPath(path, new DOMMatrix([1, 0, 0, 1, light[1], light[2]])); x.fillStyle = k === 1 ? tone(0, light[0]) : tone(0, 0, light[0]); x.fill(q, "evenodd"); }
    x.restore();
  }
  const smooth = (points, closed = true) => { // une courbe souple par tous les points
    const p = new Path2D(), n = points.length, at = (i) => (closed ? points[(i + n) % n] : points[clamp(i, 0, n - 1)]);
    p.moveTo(...points[0]);
    for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); }
    if (closed) p.closePath(); return p;
  };
  // Un ruban effilé le long d'une ligne ; wide(k) : demi-largeur, de la racine (0) à la pointe (1).
  function blade(line, wide) {
    const a = [], b = [], n = line.length - 1;
    line.forEach(([x, y], i) => { const p = line[Math.max(0, i - 1)], q = line[Math.min(n, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, w = wide(i / n); a.push([x - (q[1] - p[1]) / l * w, y + (q[0] - p[0]) / l * w]); b.unshift([x + (q[1] - p[1]) / l * w, y - (q[0] - p[0]) / l * w]); });
    return smooth([...a, ...b]);
  }

  // ---------- La silhouette ----------
  // Unité : sa taille. Pieds en (0, 0), y vers le haut. Vue de dos, appuyée sur la jambe droite, le vent vient de la gauche.
  const FIG = A.figure = { x: -0.62, y: -0.07, w: 1.62, h: 1.44 };
  A.draw = (x, u, { t, wind = 1, reach = 0, lean = 0 }) => {
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, x.canvas.width, x.canvas.height); x.setTransform(u, 0, 0, -u, -FIG.x * u, (FIG.y + FIG.h) * u);
    const RIM = 0.0058, warm = (k = 1) => [k, -RIM * 1.0, RIM * 0.35], cold = (k = 1) => [k, RIM * 0.95, -RIM * 0.85], rad = Math.PI / 180;
    const wave = (k, n) => Math.sin(t * (5.2 + wind) - k * 5.4 + n) * 0.6 + Math.sin(t * 8.7 - k * 9 + n * 2.3) * 0.28;
    const bend = lean + 0.012 * wind; // le corps résiste au vent
    const B = ([a, b]) => [a - bend * Math.max(0, b - 0.45) * 1.1, b];

    // Les jambes : droite tendue, gauche un peu écartée et fléchie.
    const leg = (hip, knee, ankle, k) => blade([hip, [mix(hip[0], knee[0], 0.5) + 0.006 * k, mix(hip[1], knee[1], 0.5)], knee, [mix(knee[0], ankle[0], 0.42) + 0.010 * k, mix(knee[1], ankle[1], 0.42)], ankle], (q) => [0.056, 0.047, 0.034, 0.035, 0.021][Math.round(q * 4)]);
    const boot = (a, b, side) => smooth([[a - 0.026, b + 0.115], [a + 0.027, b + 0.115], [a + 0.026, b + 0.05], [a + 0.030 + 0.012 * side, b + 0.012], [a + 0.030 + 0.020 * side, b - 0.022], [a + 0.012, b - 0.030], [a - 0.024, b - 0.028], [a - 0.032 + 0.010 * side, b - 0.018], [a - 0.027, b + 0.03]]);
    cel(x, leg([-0.044, 0.50], [-0.075, 0.275], [-0.100, 0.075], -1), 0.10, warm(0.35), cold(0.8)); cel(x, boot(-0.101, 0.034, -1), 0.05, warm(0.5), cold(0.8));
    cel(x, leg([0.043, 0.50], [0.050, 0.27], [0.046, 0.07], 1), 0.08, warm(0.9), cold(0.3)); cel(x, boot(0.046, 0.028, 1), 0.04, warm(1), cold(0.35));

    // Les deux pans du manteau, fendu dans le dos : des lignes de fil parties de la taille, que le vent couche l'une après l'autre.
    const LONG = 11;
    function tail(from, to, n, low, high, long, seed) {
      const lines = [];
      for (let i = 0; i < n; i++) {
        const s = i / (n - 1), g = mix(from, to, s), out = mix(low, high, s ** 1.2), line = []; let p = B([g * 0.074, 0.640 - 0.008 * (1 - g * g)]);
        for (let j = 0; j <= LONG; j++) { line.push(p); const k = j / LONG, hip = j < 3 ? g * 13 : g * 2, a = -90 + hip + 74 * out * wind * k ** 0.85 * (1 - 0.22 * k) + (5 + 26 * out) * k * wave(k * 0.9 + s * 0.35, seed + s * 1.6) * Math.min(1.3, 0.35 + wind * 0.75), step = long * (1 + 0.16 * s) / LONG; p = [p[0] + Math.cos(a * rad) * step, p[1] + Math.sin(a * rad) * step]; }
        lines.push(line);
      }
      const last = lines.at(-1), hem = lines.map((l) => l.at(-1)), skirt = smooth([...lines[0], ...hem.slice(1, -1).map(([a, b], i) => [a, b + (i % 2 ? 0.004 : -0.005)]), ...[...last].reverse()]);
      cel(x, smooth([...hem.map(([a, b]) => [a - 0.004, b + 0.030]), ...[...hem].reverse().map(([a, b], i) => [a + 0.010, b - 0.012 - 0.010 * Math.sin(i * 1.9 + t * 5)])]), 0.02, warm(0.45), null); // la doublure, sous l'ourlet
      cel(x, skirt, 0.13, warm(1), cold(0.95));
      x.save(); x.clip(skirt);
      for (let i = 0; i < n - 1; i++) { // les plis : une ombre nette, et la face claire à côté
        const l = lines[i], r = lines[i + 1], start = 2 + (i * 5 + seed) % 4, deep = (i + seed) % 3 !== 1, at = (q, j) => [mix(l[j][0], r[j][0], q), mix(l[j][1], r[j][1], q)], ids = (n) => Array.from({ length: LONG + 1 - n }, (_, j) => j + n);
        x.fillStyle = tone(deep ? 0.015 : 0.07); x.fill(blade(ids(start).map((j) => at(0.4, j)), (q) => 0.001 + 0.0100 * Math.sin(Math.min(1, q * 1.1) * 2.3) * (deep ? 1 : 0.5)));
        if (i % 2 === 0) { x.fillStyle = tone(0.26, g_(i) ? 0.30 : 0, g_(i) ? 0 : 0.45); x.fill(blade(ids(start + 1).map((j) => at(0.98, j)), (q) => 0.0006 + 0.0038 * q)); }
      }
      x.restore();
      function g_(i) { return mix(from, to, i / (n - 1)) > 0; }
    }
    tail(-0.05, 1, 8, 0.36, 1, 0.41, 3);
    tail(-1, 0.12, 6, 0.02, 0.26, 0.43, 1);

    // Le bras droit pend, à peine écarté ; la main est à demi fermée.
    const limb = (s, a1, l1, a2, l2, w) => { const e = [s[0] + Math.cos(a1 * rad) * l1, s[1] + Math.sin(a1 * rad) * l1], h = [e[0] + Math.cos(a2 * rad) * l2, e[1] + Math.sin(a2 * rad) * l2]; return { e, h, path: blade([s, [mix(s[0], e[0], 0.5), mix(s[1], e[1], 0.5)], e, [mix(e[0], h[0], 0.5), mix(e[1], h[1], 0.5)], h], (q) => w[Math.round(q * 4)]) }; };
    const sr = B([0.084, 0.792]), right = limb(sr, -74 + 3 * wind, 0.158, -80 + 5 * wind + 2 * wave(0.4, 1), 0.128, [0.030, 0.030, 0.025, 0.024, 0.024]);
    const [hx, hy] = right.h; cel(x, smooth([[hx - 0.014, hy + 0.012], [hx + 0.016, hy + 0.012], [hx + 0.021, hy - 0.018], [hx + 0.016, hy - 0.046], [hx + 0.006, hy - 0.062], [hx - 0.006, hy - 0.058], [hx - 0.013, hy - 0.030]]), 0.30, warm(1), null);
    cel(x, right.path, 0.10, warm(1), cold(0.3));

    // Le bras gauche : il se lève vers la comète, la main s'ouvre.
    const Z = 1.22, e = reach * reach * (3 - 2 * reach), sl = B([-0.084, 0.794]), left = limb(sl, mix(-108, -222, e), 0.158, mix(-100 - 3 * wind, -219, clamp(e * 1.12)), 0.138, [0.030, 0.031, 0.026, 0.026, 0.025]);
    const d = mix(-98, -217, clamp(e * 1.15)) * rad, F = (a, b) => [left.h[0] + (Math.cos(d) * a - Math.sin(d) * b) * Z, left.h[1] + (Math.sin(d) * a + Math.cos(d) * b) * Z], open = mix(0.12, 1, e);
    const hand = []; for (let i = 0; i < 4; i++) { const s = i - 1.5, w = s * 0.0088, ang = s * 0.155 * open, l = [0.034, 0.041, 0.039, 0.030][i], root = F(0.040, w), mid = F(0.040 + l * 0.5, w + ang * l * 0.55), tip = F(0.040 + l * Math.cos(ang), w + ang * l * 1.15); hand.push(blade([root, mid, tip], (q) => 0.0056 - 0.0018 * q)); }
    hand.push(blade([F(0.012, 0.012), F(0.030, 0.012 + 0.018 * open), F(0.046, 0.013 + 0.028 * open)], (q) => 0.0072 - 0.0026 * q), smooth([F(-0.010, -0.013), F(0.018, -0.0175), F(0.045, -0.0170), F(0.046, 0.0165), F(0.020, 0.0165), F(-0.010, 0.012)]));
    for (const p of hand) cel(x, p, 0.34, warm(0.4), [1, RIM * 0.55, -RIM * 0.5]);
    cel(x, left.path, 0.12, warm(0.5), cold(1));
    x.save(); x.clip(left.path); x.fillStyle = tone(0.03); for (const q of [0.28, 0.5, 0.62, 0.82]) { const c = q < 0.55 ? [mix(sl[0], left.e[0], q / 0.55), mix(sl[1], left.e[1], q / 0.55)] : [mix(left.e[0], left.h[0], (q - 0.55) / 0.45), mix(left.e[1], left.h[1], (q - 0.55) / 0.45)]; x.fill(blade([[c[0] + 0.03, c[1] - 0.036], [c[0] + 0.004, c[1] - 0.006], [c[0] - 0.012, c[1] + 0.008]], (k) => 0.006 * (1 - k) + 0.0005)); } x.restore();
    // Le buste : épaules, dos en V, taille cintrée.
    const T = ([a, b]) => B([a * 0.84, b]), body = smooth([[-0.034, 0.866], [-0.066, 0.842], [-0.106, 0.824], [-0.126, 0.796], [-0.122, 0.750], [-0.106, 0.705], [-0.090, 0.655], [-0.092, 0.612], [0, 0.600], [0.094, 0.612], [0.092, 0.655], [0.108, 0.705], [0.124, 0.750], [0.128, 0.796], [0.108, 0.824], [0.068, 0.842], [0.034, 0.866]].map(T));
    cel(x, body, 0.13, warm(1), cold(1));
    x.fillStyle = tone(0.13); x.fill(smooth([[-0.128, 0.790], [-0.104, 0.812], [-0.080, 0.790], [-0.096, 0.742], [-0.118, 0.742]].map(T))); x.fill(smooth([[0.130, 0.790], [0.106, 0.812], [0.080, 0.790], [0.096, 0.742], [0.120, 0.742]].map(T))); // l'épaule fait corps avec la manche
    x.save(); x.clip(body);
    x.fillStyle = tone(0.05); // l'ombre du dos, en deux paliers à bord net
    x.fill(smooth([[0.010, 0.835], [0.052, 0.800], [0.070, 0.745], [0.060, 0.690], [0.085, 0.60], [0.0, 0.59], [-0.012, 0.66], [0.018, 0.72], [-0.004, 0.78]].map(B)));
    x.fillStyle = tone(0.02); x.fill(blade([[0.0, 0.84], [0.004, 0.76], [-0.002, 0.68], [0, 0.61]].map(B), (q) => 0.0022)); // la couture
    x.fillStyle = tone(0.03); for (const [a, b, c, d] of [[-0.10, 0.76, -0.045, 0.715], [-0.088, 0.70, -0.035, 0.672], [0.112, 0.75, 0.070, 0.705], [-0.082, 0.655, -0.02, 0.648]]) x.fill(blade([B([a, b]), B([(a + c) / 2, (b + d) / 2 - 0.010]), B([c, d])], (q) => 0.0065 * (1 - q) + 0.0005));
    x.fillStyle = tone(0.02); x.fill(smooth([[-0.045, 0.638], [0, 0.634], [0.045, 0.638], [0.045, 0.612], [0, 0.608], [-0.045, 0.612]].map(B)));
    x.fillStyle = tone(0.25, 0.7); for (const a of [-0.034, 0.034]) { const [p, q] = B([a, 0.6245]); x.beginPath(); x.arc(p, q, 0.0052, 0, 7); x.fill(); } x.restore();

    // Le cou, le col relevé, la tête un peu levée vers le ciel.
    const up = 0.010 + 0.010 * reach, H = ([a, b]) => { const q = B([a, b]); return [q[0] - up * 0.8, q[1]]; };
    cel(x, smooth([[-0.030, 0.84], [-0.026, 0.895], [0.028, 0.895], [0.032, 0.84]].map(H)), 0.22, warm(1), cold(0.6));
    cel(x, smooth([[-0.056, 0.846], [-0.050, 0.885], [-0.020, 0.876], [0.004, 0.872], [0.030, 0.878], [0.055, 0.890], [0.060, 0.846], [0, 0.832]].map(B)), 0.09, warm(1), cold(1));
    const skull = [[-0.050, 0.940], [-0.053, 0.965], [-0.040, 0.998], [-0.008, 1.014], [0.026, 1.006], [0.049, 0.978], [0.053, 0.945], [0.044, 0.908], [0.022, 0.884], [-0.010, 0.880], [-0.036, 0.898]].map(H);
    cel(x, smooth([[-0.058, 0.948], [-0.063, 0.932], [-0.056, 0.914], [-0.047, 0.925]].map(H)), 0.42, null, cold(1)); // l'oreille
    const locks = []; // les mèches : longues sous le vent, courtes face à lui
    for (let i = 0; i < 26; i++) {
      const s = i / 25, a = mix(205, -62, s) * rad, root = H([Math.cos(a) * 0.043, 0.948 + Math.sin(a) * 0.052]), lee = clamp((Math.cos(a) + 0.75) / 1.6), long = (0.040 + 0.085 * lee + 0.022 * ((i * 7) % 5) / 4) * (0.8 + 0.25 * wind), line = []; let p = root, b = mix(a / rad, 14, 0.35 + 0.4 * lee);
      for (let j = 0; j <= 5; j++) { line.push(p); const k = j / 5; b = mix(mix(a / rad, mix(-70, 12, clamp(wind)), 0.30 + 0.35 * lee), mix(-66, 10, clamp(wind)), k ** 0.6) + (10 + 16 * k) * wave(k * 0.7, i * 0.55) * wind; p = [p[0] + Math.cos(b * rad) * long / 5, p[1] + Math.sin(b * rad) * long / 5]; }
      locks.push([line, 0.0125 + 0.006 * ((i * 3) % 4) / 3, i]);
    }
    const lock = ([line, w, i], base) => cel(x, blade(line, (q) => w * (1 - q) ** 0.8 * (0.75 + 0.5 * Math.sin(q * 3)) + 0.0004), base, i > 9 ? [1, -RIM * 0.5, RIM * 0.3] : null, i < 17 ? [1, RIM * 0.4, -RIM * 0.5] : null);
    for (const l of locks) if (l[2] % 2) lock(l, 0.03);
    cel(x, smooth(skull), 0.05, null, cold(0.6)); for (const l of locks) if (!(l[2] % 2)) lock(l, 0.08);
    x.fillStyle = tone(0.02); for (let i = 0; i < 6; i++) x.fill(blade([H([-0.030 + i * 0.012, 0.985 - i * 0.002]), H([-0.018 + i * 0.014, 0.945]), H([-0.002 + i * 0.013, 0.905])], (q) => 0.0035 * Math.sin(q * 3.1)));

  };
  A.sheet = (u) => board(FIG.w * u, FIG.h * u);
  A.tone = tone; A.board = board; A.cel = cel; A.blade = blade; A.smooth = smooth;
})();
