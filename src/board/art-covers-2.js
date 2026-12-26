// Vignettes des bannières : lumières et machines.
(() => {
  const B = globalThis.I42?.board;
  if (!B) return;
  const { P, R, C, T, G, times, dice, fade } = B.art.tools;
  const n1 = (n) => n.toFixed(1);
  const dye = (turn, light = "l") => ({ style: `fill: oklch(from var(--i-accent) ${light} max(c, min(.1, c * 8)) calc(h + ${turn}))` });
  const ray = (x, y, r, from, a) => `M${n1(x + Math.cos(a) * r * from)} ${n1(y + Math.sin(a) * r * from)}L${n1(x + Math.cos(a) * r)} ${n1(y + Math.sin(a) * r)}`;
  const spin = (n, fn) => times(n, (i) => fn((i / n) * 6.283));
  // Un petit dessin en pixels : des lignes de lettres, une classe par lettre.
  const pixels = (x, y, size, rows) => rows.flatMap((row, j) => [...row].flatMap((c, i) => (c === "." ? [] : [R(x + i * size, y + j * size, size, size, c, { "shape-rendering": "crispEdges" })])));

  // La photo, dans le coin, comme sur les autres vignettes de bannière.
  const owner = () => [C(14, 45, 8.5, "i"), C(14, 42.5, 2.8, "b"), P("M9 50.500a5 4.500 0 0 1 10 0z", "b")];
  const ART = {
    nebuleuse: () => {
      const r = dice(21);
      const puffs = [[20, 16, 17, 40], [38, 24, 15, 10], [56, 20, 19, -20], [72, 30, 17, 30], [86, 42, 18, 60], [60, 44, 14, 0]];
      return [
        G({ style: "filter: blur(4px)" }, puffs.map(([x, y, size, turn]) => C(x, y, size, "", { ...dye(turn), opacity: 0.55 }))),
        G({ style: "filter: blur(2px)" }, [P("M24 6q14 14 30 9t40 6l2 7q-22-5-40 2T22 14z", "b", { opacity: 0.6 })]),
        ...times(26, () => C(n1(r() * 96), n1(r() * 60), n1(0.4 + r() * 0.5), "i", fade(0.4 + r() * 0.6))),
        P("M64 14Q65 25 76 26Q65 27 64 38Q63 27 52 26Q63 25 64 14z", "i"),
      ];
    },
    feux: () => [
      P(spin(20, (a) => ray(62, 21, 17, 0.25, a)).join(""), "A", { "stroke-width": 1.3, "stroke-linecap": "round" }), ...spin(20, (a) => C(n1(62 + Math.cos(a) * 19.5), n1(21 + Math.sin(a) * 19.5), 0.8, "i")),
      ...spin(12, (a) => C(n1(31 + Math.cos(a) * 9), n1(14 + Math.sin(a) * 9), 1.1, "i")), ...spin(8, (a) => C(n1(31 + Math.cos(a) * 5), n1(14 + Math.sin(a) * 5), 0.9, "a")),
      P(spin(9, (a) => ray(87, 37, 8, 0.3, a)).join(""), "I", { "stroke-width": 1, opacity: 0.7 }),
      P("M24 60V51h7v-4h6v7h8v-5h7v6h9v-9h7v5h8v4h7v-7h6v4h7v8z", "s", { opacity: 0.55 }),
    ],
    lave: () => [
      R(0, 0, 96, 60, "a", { opacity: 0.16 }), P("M0 0H96V5q-14 5-28 1T40 7 14 5 0 8z", "a", { opacity: 0.6 }), P("M22 60v-6q12-7 24-2t24-1 26 0v9z", "a"),
      P("M62 14c8-1 11 6 9 12s-1 7 1 12-2 11-8 11-10-5-8-11 1-7-1-12 1-11 7-12z", "a"), C(84, 24, 7.5, "a"), C(41, 28, 6, "a", { opacity: 0.8 }), C(33, 13, 3.5, "a", { opacity: 0.6 }), C(47, 44, 3, "a"),
      ...[[61, 19, 2.6], [82, 21, 2.2], [39, 26, 1.7]].map(([x, y, r]) => C(x, y, r, "i", { opacity: 0.7 })),
    ],
    encre: () => [
      ...times(6, (i) => P(`M${54 + i * 2.4} -2C${50 + i * 3} 14 ${74 - i * 2} 18 ${66 + i * 1.5} 30S${40 + i * 5} 40 ${50 + i * 7} 58`, "A", { "stroke-width": 3.4, "stroke-linecap": "round", ...fade(0.22 + (i % 3) * 0.14) })),
      ...times(5, (i) => P(`M${24 + i * 2} -2C${20 + i * 2} 10 ${40 - i * 2} 14 ${33 + i} 25s-8 4-6 ${6 + i * 2}`, "I", { "stroke-width": 2, "stroke-linecap": "round", ...fade(0.14 + i * 0.05) })),
      C(84, 11, 2.6, "a"), C(88, 22, 1.4, "a", { opacity: 0.7 }),
    ],
    rubans: () => [[-4, 60, 0.75], [14, 20, 0.95], [30, -30, 0.85]].flatMap(([y, turn, opacity]) => [
      P(`M-2 ${y + 12}C16 ${y - 2} 28 ${y + 2} 44 ${y + 14}C28 ${y + 13} 16 ${y + 12} -2 ${y + 24}z`, "", { ...dye(turn), opacity }),
      P(`M44 ${y + 14}C60 ${y + 26} 78 ${y + 24} 98 ${y + 6}V${y + 17}C80 ${y + 31} 62 ${y + 32} 44 ${y + 14}z`, "", { ...dye(turn, "calc(l - .16)"), opacity }),
      P(`M-2 ${y + 12}C16 ${y - 2} 28 ${y + 2} 44 ${y + 14}C60 ${y + 26} 78 ${y + 24} 98 ${y + 6}`, "I", { "stroke-width": 0.7, opacity: 0.6 }),
    ]),
    circuit: () => [
      P("M50 22H38l-6-6H20M50 27H30M50 32H40l-7 7H26M74 22h8l6-6h10M74 27h24M74 32h6l7 7h11M57 15V8l-5-5M62 15V-2M67 15V8l6-6M57 39v8l-6 6v8M62 39v23M67 39v6l8 8v8", "A", { "stroke-width": 1.3 }),
      ...[[20, 16], [30, 27], [26, 39], [52, 3]].map(([x, y]) => C(x, y, 1.8, "a")), P("M80 27h9M62 46v8M44 32H40l-4 4", "I", { "stroke-width": 1.8, "stroke-linecap": "round" }),
      R(50, 15, 24, 24, "f", { rx: 3 }), R(50, 15, 24, 24, "A", { rx: 3, "stroke-width": 1.4 }), ...times(9, (i) => R(56 + (i % 3) * 4.4, 21 + Math.floor(i / 3) * 4.4, 3.2, 3.2, i % 4 ? "a" : "i")),
    ],
    matrice: () => ["malloc", "42;", "while(", "NULL", "free", "fork()", "int*", "0x2a", "pipe", "}"].flatMap((word, i) => [...word].map((char, j) => { const node = T(6 + i * 9.4, 7 + ((i * 17) % 23) + j * 7, char, j === word.length - 1 ? "i mono bold" : "a mono", 7.5); node.setAttribute("opacity", n1(0.35 + (0.65 * (j + 1)) / word.length)); return node; })),
    egaliseur: () => times(13, (i) => { const lit = [3, 5, 4, 7, 6, 4, 8, 10, 9, 7, 5, 8, 6][i]; return times(lit, (j) => R(2 + i * 7.3, 47 - j * 4.4, 5.4, 3, j === lit - 1 ? "i" : "a", fade(j === lit - 1 ? 0.95 : 0.55 + j * 0.05))).concat(times(2, (j) => R(2 + i * 7.3, 52 + j * 4.4, 5.4, 3, "a", fade(0.25 - j * 0.12)))); }).flat(),
    mosaique: () => times(15, (n) => {
      const [x, y, thin] = [10 + (n % 5) * 19.2, 10 + Math.floor(n / 5) * 20, n % 5 === 2 ? 0.35 : 1];
      const back = n % 5 > 2;
      return G({ transform: `translate(${n1(x)} ${y}) scale(${thin} 1)` }, [
        R(-9, -9, 18, 18, back ? "a" : "r", { rx: 1.5 }),
        ...(back ? [P("M-9-9Q0-8 0 0Q-8 0-9-9zM9-9Q8 0 0 0Q0-8 9-9zM9 9Q0 8 0 0Q8 0 9 9zM-9 9Q-8 0 0 0Q0 8-9 9z", "i")] : [P("M-9-3A6 6 0 0 0-3-9H-9zM9-3A6 6 0 0 1 3-9H9zM9 3A6 6 0 0 0 3 9H9zM-9 3A6 6 0 0 1-3 9H-9z", "s"), P("M0-7L7 0L0 7L-7 0z", "a"), C(0, 0, 1.8, "i")]),
      ]);
    }),
    arcade: () => {
      const r = dice(8);
      return [
        ...times(16, () => R(Math.floor(r() * 47) * 2, Math.floor(r() * 22) * 2, 1.2, 1.2, "i", fade(0.5))),
        ...pixels(28, 17, 2, ["aa......", "aaaa....", "aaaaiiaa", "aaaa....", "aa......"]), R(50, 21, 8, 2, "i"),
        ...pixels(68, 13, 2, [".sss..", "ssssss", "siisss", "ssssss", ".ssss."]), ...pixels(82, 30, 2, [".ii.", "iaai", "iaai", ".ii."]),
        P("M24 60V52h8v-4h8v4h10v-6h8v-4h8v4h8v6h8v-4h14v14z", "a", { opacity: 0.55 }),
      ];
    },
    drapeau: () => [
      P("M30 9C44 1 56 15 70 9s18-5 26-2V43c-8-3-14-4-26 2S44 37 30 45z", "a"), P("M44 5.500C50 6 56 11 63 11V46.500C56 46 50 41.500 44 41z", "b", { opacity: 0.22 }), R(26.5, 3, 3.5, 57, "i", { rx: 1.7 }),
      P("M64 17l3 6.500 7-.5-5 5 3 6.500-7-3-5.500 5 .5-7.500-6-3.500 7-1.500z", "i"),
    ],
  };
  B.addArt("cover", Object.fromEntries(Object.entries(ART).map(([name, drawing]) => [name, () => [...drawing(), ...owner()]])));
})();
