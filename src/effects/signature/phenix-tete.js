// Phénix : ce qui est peint au trait, une seule fois. La tête de profil (œil ouvert, œil clos), toute en longs fils de soie, et une serre fermée sur son perchoir.
(() => {
  const P = globalThis.I42.signature.phenix, { roll } = P;
  const mix = (a, b, k) => a + (b - a) * k, INK = "#14060a";
  const RAMP = [[44, 6, 14], [124, 22, 28], [198, 128, 62], [240, 196, 124], [253, 240, 214]], shade = (z, a = 1) => { const x = Math.max(0, Math.min(3.999, z * 4)), i = Math.floor(x); return `rgba(${RAMP[i].map((v, n) => Math.round(mix(v, RAMP[i + 1][n], x - i))).join(",")},${a})`; };
  const curve = (c, p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 6) c.bezierCurveTo(...p.slice(i, i + 6)); };
  // Un fil : une ligne qui s'affine aux deux bouts.
  function strand(c, pts, wide, style) { const m = 14, at = (k) => { const j = 1 - k; return [0, 1].map((e) => pts[e] * j ** 3 + 3 * pts[2 + e] * j * j * k + 3 * pts[4 + e] * j * k * k + pts[6 + e] * k ** 3); }, a = [], b = [];
    for (let i = 0; i <= m; i++) { const k = i / m, [x, y] = at(k), [x2, y2] = at(k + 0.01), l = Math.hypot(x2 - x, y2 - y) || 1, w = wide * Math.sin(Math.PI * Math.min(1, 0.08 + k * 0.92)) ** 0.8; a.push([x - (y2 - y) / l * w, y + (x2 - x) / l * w]); b.unshift([x + (y2 - y) / l * w, y - (x2 - x) / l * w]); }
    c.fillStyle = style; c.beginPath(); [...a, ...b].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.fill(); }

  // La tête, tournée vers la droite, dans une case de 1000 × 1000 : un front lisse qui coule dans le bec, une nuque qui coule dans le cou.
  const TOP = [640, 470, 560, 372, 420, 352, 300, 420], LOW = [628, 536, 560, 590, 470, 640, 380, 720]; // du bec vers la nuque : le dessus, le dessous
  const on = (p, k) => { const j = 1 - k; return [0, 1].map((e) => p[e] * j ** 3 + 3 * p[2 + e] * j * j * k + 3 * p[4 + e] * j * k * k + p[6 + e] * k ** 3); };
  function* head(c, closed) {
    const between = (v, k) => { const a = on(TOP, k), b = on(LOW, k); return [mix(a[0], b[0], v), mix(a[1], b[1], v)]; };
    let g = c.createLinearGradient(420, 370, 480, 650); g.addColorStop(0, shade(0.72)); g.addColorStop(0.5, shade(0.54)); g.addColorStop(1, shade(0.16));
    c.fillStyle = g; c.beginPath(); for (let i = 0; i <= 20; i++) c.lineTo(...between(0, i / 20 * 0.86)); for (let i = 20; i >= 0; i--) c.lineTo(...between(1, i / 20 * 0.86)); c.fill();
    // Les fils partent du bec et filent vers la nuque ; ils débordent derrière et se posent sur le cou.
    for (let i = 0; i < 190; i++) {
      const v = roll(i * 1.7 + 2), from = Math.max(0, 0.95 * roll(i * 2.3 + 1) ** 1.3 - 0.02), long = mix(0.16, 0.42, roll(i + 0.4)), end = Math.min(1.12, from + long), at = (k) => (k <= 1 ? between(v, k) : between(v, 1).map((e, n) => e + (k - 1) * [-300, 420][n]));
      const [a, b, d, e] = [at(from), at(mix(from, end, 0.33)), at(mix(from, end, 0.66)), at(end)], mask = Math.exp(-(((v - 0.42) / 0.16) ** 2)) * Math.max(0, 1 - Math.abs(from + long * 0.4 - 0.36) / 0.3);
      const z = mix(0.78, 0.08, Math.max(0, v - 0.12) ** 0.95) + 0.10 * (roll(i + 0.8) - 0.5) - 0.02 * mask + (from + long > 0.95 ? -0.06 : 0); strand(c, [...a, ...b, ...d, ...e], mix(5, 13, roll(i + 0.6)) * mix(0.6, 1.2, from), i % 23 === 0 && v > 0.45 ? "rgba(176,30,26,.85)" : shade(z, 0.9)); if (i % 60 === 59) yield;
    }
    // Le bec : court, fin, à peine courbe, pourpre à la base et d'or à la pointe.
    const low = [612, 524, 680, 532, 740, 542, 792, 556, 730, 560, 660, 558, 616, 545, 606, 540, 606, 530, 612, 524]; g = c.createLinearGradient(610, 0, 790, 0); g.addColorStop(0, "#3a0a10"); g.addColorStop(1, "#b9773a"); c.fillStyle = g; curve(c, low); c.fill();
    const up = [606, 452, 668, 456, 738, 488, 812, 566, 770, 548, 700, 534, 604, 526, 590, 500, 592, 470, 606, 452]; g = c.createLinearGradient(600, 0, 812, 0); g.addColorStop(0, "#5a1218"); g.addColorStop(0.35, "#c07a3a"); g.addColorStop(0.8, "#f4d79c"); g.addColorStop(1, "#fff3d6"); c.fillStyle = g; curve(c, up); c.fill();
    c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.moveTo(600, 527); c.bezierCurveTo(690, 533, 760, 546, 808, 566); c.stroke();
    strand(c, [622, 466, 680, 472, 730, 498, 775, 534], 4.5, "rgba(255,248,226,.85)"); c.fillStyle = INK; c.beginPath(); c.ellipse(652, 488, 11, 3.5, 0.3, 0, 7); c.fill();
    for (let i = 0; i < 16; i++) { const q = i / 15, y = mix(450, 538, q); strand(c, [628 - 8 * roll(i), y, 604, y - 4, 580, y - 6 + 8 * q, 540 - 20 * roll(i + 0.3), y - 12 + 26 * q], 4.5, shade(mix(0.76, 0.30, q) + 0.1 * roll(i + 0.5))); }
    yield;
    // L'œil : une amande allongée, un seul trait vermillon qui file vers la nuque.
    strand(c, [574, 478, 500, 440, 420, 440, 318, 474], 8, "#b3201c"); strand(c, [566, 500, 510, 512, 470, 508, 432, 492], 4, "#b3201c");
    if (closed) { c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.moveTo(566, 486); c.quadraticCurveTo(522, 512, 474, 474); c.stroke(); }
    else {
      c.fillStyle = INK; curve(c, [576, 488, 552, 452, 506, 448, 452, 466, 486, 496, 536, 508, 576, 488]); c.fill(); c.save(); curve(c, [562, 484, 545, 462, 512, 458, 478, 470, 502, 490, 536, 496, 562, 484]); c.clip();
      g = c.createRadialGradient(524, 482, 4, 522, 476, 28); g.addColorStop(0, "#ffe9ad"); g.addColorStop(0.7, "#e8a03a"); g.addColorStop(1, "#7a2212"); c.fillStyle = g; c.fillRect(460, 440, 120, 70); c.fillStyle = "#12050a"; c.beginPath(); c.arc(524, 475, 12, 0, 7); c.fill(); c.fillStyle = "#fffdf4"; c.beginPath(); c.arc(531, 468, 4.5, 0, 7); c.fill(); c.restore();
    }
    yield;
  }

  // Une serre fermée sur le bord : trois doigts fins qui passent par-dessus, des griffes courbes. Le perchoir est à mi-hauteur.
  function foot(c) {
    const limb = (p, w) => { c.lineCap = "round"; for (const [k, s] of [[1.5, INK], [1.1, "#6a2016"], [0.75, "#c58440"], [0.22, "#ffe3ac"]]) { c.strokeStyle = s; c.lineWidth = w * 2 * k; c.beginPath(); c.moveTo(p[0] - (k < 0.3 ? w * 0.4 : 0), p[1]); c.bezierCurveTo(p[2], p[3], p[4], p[5], p[6], p[7]); c.stroke(); } };
    limb([505, 70, 500, 180, 516, 300, 505, 450], 22); for (const [p, w, a] of [[[516, 440, 610, 420, 670, 470, 684, 560], 20, 0.2], [[500, 440, 390, 420, 330, 480, 318, 570], 20, -0.1], [[505, 445, 490, 440, 490, 540, 498, 610], 22, 0.05]]) { limb(p, w); strand(c, [p[6], p[7] - 12, p[6] + 14 * a, p[7] + 30, p[6] - 10, p[7] + 70, p[6] - 30, p[7] + 104], 15, INK); strand(c, [p[6] - 4, p[7], p[6] - 4, p[7] + 30, p[6] - 12, p[7] + 55, p[6] - 24, p[7] + 85], 4, "#e8bd7c"); }
  }
  P.paint = function* (canvas) {
    const c = canvas.getContext("2d"), k = canvas.width / 2000; c.scale(k, k); c.lineJoin = "round";
    yield* head(c, false); c.save(); c.translate(1000, 0); yield* head(c, true); c.restore();
    c.save(); c.translate(0, 1000); foot(c); c.restore(); yield;
  };
})();
