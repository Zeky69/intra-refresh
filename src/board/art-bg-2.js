// Vignettes des fonds : espace, formes et code, derrière deux cartes comme les autres fonds (art-scenes.js).
(() => {
  const B = globalThis.I42?.board;
  if (!B) return;
  const { P, R, C, G, times, dice, fade } = B.art.tools;
  const { sin, cos, PI, hypot } = Math;

  const cards = () => [R(9, 33, 36, 22, "c L", { rx: 4 }), R(51, 33, 36, 22, "c L", { rx: 4 }), R(15, 39, 16, 3, "r", { rx: 1.5 }), R(57, 39, 16, 3, "r", { rx: 1.5 }), R(15, 46, 24, 3, "r", { rx: 1.5 }), R(57, 46, 20, 3, "r", { rx: 1.5 })];
  // Une couleur cousine de l'accent, tournée du même côté que sur la page (bg-shapes-math.js).
  const { fx, bgMath } = globalThis.I42;
  const near = (turn) => `oklch(from var(--i-accent) l c calc(h + ${turn * bgMath.side(fx.paint().accent.match(/[\d.]+/g).slice(0, 3).map(Number))}))`;
  const hue = (turn) => `fill: ${near(turn)}`;
  const n1 = (v) => v.toFixed(1);
  const ring = (cx, cy, rx, ry, c, more) => P(`M${n1(cx - rx)} ${n1(cy)}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0`, c, more);
  const hexagon = (x, y, r) => `M${times(6, (i) => `${n1(x + cos((i * PI) / 3 + PI / 6) * r)} ${n1(y + sin((i * PI) / 3 + PI / 6) * r)}`).join("L")}z`;
  const star = (x, y, r) => P(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z`, "i");

  const SCENES = {
    nebuleuse: () => {
      const r = dice(8);
      const puffs = [[14, 12, 20, 50], [34, 20, 22, 0], [52, 8, 18, 25], [70, 20, 22, 0], [88, 8, 18, 55], [6, 34, 16, 20], [92, 40, 18, 25], [48, 46, 20, 45]];
      return [...puffs.map(([x, y, size, turn]) => P(`M${x - size} ${y}a${size} ${n1(size * 0.62)} 0 1 0 ${size * 2} 0a${size} ${n1(size * 0.62)} 0 1 0 ${-size * 2} 0`, "", { style: `${hue(turn)}; filter: blur(5px); opacity: .55` })), ...times(26, () => C(n1(r() * 96), n1(r() * 60), 0.55, "i", fade(0.4 + r() * 0.5))), star(22, 11, 4), star(66, 25, 3), star(82, 9, 3.4)];
    },
    orbites: () => [
      G({ transform: "rotate(-14 24 19)" }, [ring(24, 19, 13, 7, "S", { "stroke-width": 0.8 }), ring(24, 19, 30, 16, "S", { "stroke-width": 0.8 }), ring(24, 19, 52, 28, "S", { "stroke-width": 0.8 }), ring(24, 19, 74, 41, "S", { "stroke-width": 0.8 })]),
      C(24, 19, 9, "a", { opacity: 0.25 }), C(24, 19, 5, "a"), C(36.5, 15, 1.7, "i"), C(6, 33, 2.6, "", { style: hue(60) }), C(54, 9, 3.4, "", { style: hue(35) }),
      G({ transform: "rotate(-18 78 14)" }, [P("M69 14a9 2.8 0 0 1 18 0", "I", { "stroke-width": 1.3 }), C(78, 14, 5.2, "a"), P("M69 14a9 2.8 0 0 0 18 0", "I", { "stroke-width": 1.3 })]),
    ],
    soie: () => [[8, 1, 60], [24, -1, 0], [50, 1, 30]].flatMap(([y, way, turn], v) => times(9, (j) => {
      const at = (x) => n1(y + way * sin(x / 21 + v) * 6 + cos(x / 17 + v * 2 + (j / 8) * 3.3) * 9);
      return P(`M${times(17, (i) => `${i * 6} ${at(i * 6)}`).join("L")}`, "", { style: `fill: none; stroke: ${near(turn)}`, "stroke-width": 0.8, opacity: 0.45 + 0.5 * sin((j / 8) * PI) });
    })),
    bulles: () => [[14, 15, 8], [34, 22, 4.5], [52, 11, 7], [70, 23, 5], [83, 11, 9], [42, 5, 2], [27, 7, 2.4], [48, 28, 1.8], [4, 32, 3.2], [92, 28, 2.2], [48, 48, 2.4]].flatMap(([x, y, r], i) => [
      C(x, y, r, "a", { opacity: 0.18 }), C(x, y, r, "", { style: `fill: none; stroke: ${near((i % 4) * 32)}`, "stroke-width": 1.1 }),
      ...(r > 4 ? [P(`M${n1(x - r * 0.62)} ${n1(y - r * 0.12)}A${n1(r * 0.64)} ${n1(r * 0.64)} 0 0 1 ${n1(x - r * 0.1)} ${n1(y - r * 0.63)}`, "I", { "stroke-width": 1.2 })] : [])]),
    lave: () => [
      P("M0 0H96V4C84 9 78 3 66 5S52 13 46 7 26 3 18 8 6 6 0 9z", "", { style: hue(60) }), P("M0 60V50C10 45 20 54 32 53S56 46 66 52 86 45 96 50V60z", "a"),
      P("M17 14C24 11 30 16 28 22 26 27 32 27 31 32 29 38 18 37 17 31 16 26 9 27 10 20 11 17 13 15 17 14z", "", { style: hue(35) }), C(50, 23, 8, "", { style: hue(25) }), P("M74 12C82 9 90 15 87 22S75 30 70 25 66 15 74 12z", "", { style: hue(45) }), C(49, 41, 3.4, "a"), C(4, 26, 3.6, "", { style: hue(20) }),
      ...[[16, 18.5, 3], [47, 20, 2.6], [75, 16, 3]].map(([x, y, r]) => C(x, y, r, "i", { opacity: 0.35 })),
    ],
    facettes: () => {
      const r = dice(6), at = times(5, (j) => times(8, (i) => [n1((i - 0.5 + (j % 2) * 0.5) * 14.5 + (r() - 0.5) * 7), n1((j - 0.2) * 16 + (r() - 0.5) * 7)]));
      return times(4, (j) => times(7, (i) => {
        const [a, b, c, d] = [at[j][i], at[j][i + 1], at[j + 1][i], at[j + 1][i + 1]];
        return (j % 2 ? [[a, b, d], [a, d, c]] : [[a, b, c], [b, d, c]]).map((tip) => P(`M${tip.map((p) => p.join(" ")).join("L")}z`, "B", { style: hue(r() < 0.35 ? 45 : r() < 0.3 ? 80 : 0), "stroke-width": 0.5, opacity: Math.max(0.16, 1.05 - hypot(tip[0][0] - 60, tip[0][1] - 14) / 52 - r() * 0.3).toFixed(2) }));
      })).flat(2);
    },
    hexagones: () => times(9, (j) => times(11, (i) => {
      const [x, y] = [i * 9.6 + (j % 2) * 4.8 - 2, j * 8.3 - 2], off = Math.abs(hypot(x - 16, y - 58) - 52);
      return [P(hexagon(x, y, 4.9), "S", { "stroke-width": 0.6, opacity: 0.55 }), ...(off < 14 ? [P(hexagon(x, y, 1.6 + (1 - off / 14) * 2.8), "", { style: hue((i * 7) % 40), ...fade(1 - off / 18) })] : [])];
    })).flat(2),
    circuit: () => [
      ...["M0 6H22L30 14H40", "M0 11H20L30 21H40", "M56 13H66L74 5H96", "M56 18H70L78 10H96", "M56 23H72L80 28H96", "M44 0V8", "M48 0V8", "M52 0V4", "M44 28V60", "M48 28V60", "M3 60V30L10 23H26", "M92 60V36"].map((d, i) => P(d, i % 4 === 2 ? "A" : "S", { "stroke-width": 1, "stroke-linejoin": "round" })),
      R(39, 8, 18, 20, "c A", { rx: 2, "stroke-width": 1.4 }), R(42.5, 11.5, 11, 13, "S", { rx: 1, "stroke-width": 0.7 }), ...[[26, 23], [52, 5], [92, 35]].map(([x, y]) => C(x, y, 1.8, "b S", { "stroke-width": 1 })),
      P("M8 11H20L25 16", "A", { "stroke-width": 2.2 }), C(25, 16, 2.2, "i"), P("M74 14 78 10H88", "A", { "stroke-width": 2.2 }), C(88, 10, 2.2, "i"), P("M48 50V58", "A", { "stroke-width": 2.2 }),
    ],
    grille: () => [
      ...[[6, 6], [18, 14], [30, 5], [76, 7], [88, 15], [66, 4]].map(([x, y]) => C(x, y, 0.7, "i", { opacity: 0.7 })),
      P("M0 29V22L10 16 18 22 26 18 34 29zM62 29 72 19 80 23 90 14 96 19V29z", "S", { "stroke-width": 0.9, "stroke-linejoin": "round" }),
      P("M32 29a16 16 0 0 1 32 0z", "a"), ...[[20.5, 1], [23.5, 1.5], [26.5, 1.9]].map(([y, size]) => R(30, y, 36, size, "b")),
      ...times(13, (i) => P(`M${48 + (i - 6) * 5} 29L${48 + (i - 6) * 22} 60`, "A", { "stroke-width": 0.9, opacity: 0.8 })), P("M0 29H96M0 31.5H96M0 35.5H96M0 42H96M0 53H96", "A", { "stroke-width": 0.9 }),
    ],
    briques: () => {
      const piece = (x, y, cells, turn, more) => G({ transform: `translate(${x} ${y})`, ...more }, cells.map(([i, j]) => R(i * 6 + 0.3, j * 6 + 0.3, 5.4, 5.4, "", { rx: 1.2, style: hue(turn) })));
      return [
        ...[[12, 4], [18, 4], [54, 0], [78, 3]].map(([x, y]) => R(x, y - 6, 6, 12, "a", { opacity: 0.2 })),
        piece(12, 5, [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2]], 0), piece(48, 4, [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], 50), piece(72, 9, [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]], 25), piece(34, 18, [[0, 0], [0, 1], [1, 1]], 80),
        piece(0, 30, [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], 35), piece(90, 24, [[0, 0], [0, 1], [0, 2], [0, 3]], 0), piece(90, 48, [[0, 0], [0, 1]], 60),
        ...times(14, (i) => piece(6 + i * 6, 54, [[0, 0]], (Math.floor(i / 3) * 37) % 90)), piece(42, 42, [[0, 0], [1, 1], [0, 1]], 50),
      ];
    },
  };
  B.addArt("bg", Object.fromEntries(Object.entries(SCENES).map(([name, draw]) => [name, () => [...draw(), ...cards()]])));
})();
