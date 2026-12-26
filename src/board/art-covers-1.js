// Vignettes des bannières : paysages. Outils et couleurs : art-scenes.js. Le rond en bas à gauche : la photo, comme sur les voisines.
(() => {
  const B = globalThis.I42?.board;
  if (!B) return;
  const { P, R, C, T, G, times, dice, fade } = B.art.tools;
  const tint = (color) => ({ style: `fill: ${color}` });
  // Une teinte naturelle tirée vers la couleur de la personne, comme dans la vraie bannière (effects/cover/lands-tools.js).
  const mixed = (l, c, h) => `color-mix(in oklch, oklch(${l} ${c} ${h}), oklch(from var(--i-accent) ${l} min(c, ${c}) calc(h * min(1, c * 25) + ${h} * (1 - min(1, c * 25)))) 38%)`;
  const own = (...color) => tint(mixed(...color));
  const white = (width, more) => ({ style: "fill: none; stroke: #fff; stroke-linecap: round", "stroke-width": width, ...more });
  const E = (cx, cy, rx, ry, more) => G({ transform: `translate(${cx} ${cy}) scale(1 ${(ry / rx).toFixed(2)})` }, [C(0, 0, rx, "", more)]);
  const pine = (x, y, s) => `M${x} ${y - s}l${s * 0.24} ${s * 0.4}h${-s * 0.12}l${s * 0.2} ${s * 0.6}h${-s * 0.64}l${s * 0.2} ${-s * 0.6}h${-s * 0.12}z`;
  const owner = () => [C(14, 45, 8.5, "i"), C(14, 42.5, 2.8, "b"), P("M9 50.500a5 4.500 0 0 1 10 0z", "b")];
  const scenes = {
    // Le même lac, coupé en quatre : aube, midi, soir, nuit.
    heure: () => [
      ...[["#e6a58a", "#7f6f9c", "#5a5a80"], ["#7cc3e0", "#5a9c6a", "#4a93b8"], ["#ef8a4b", "#6d3f63", "#b8553f"], ["#1c2748", "#141b33", "#22335c"]].flatMap(([sky, hill, lake], i) => [
        R(i * 24, 0, 24.5, 38, "", tint(sky)), P(`M${i * 24} 38V${[31, 27, 30, 26][i]}q12 ${[-9, 4, -8, 6][i]} 24.500 ${[-4, 3, -4, 3][i]}V38z`, "", tint(hill)), R(i * 24, 38, 24.5, 22, "", tint(lake)),
      ]),
      C(12, 25, 4.5, "", tint("#ffe9b8")), C(36, 11, 5.5, "", tint("#fff6c9")), C(61, 20, 5, "", tint("#ffd27a")), P("M84 6a5.500 5.500 0 1 0 5.500 8 4.600 4.600 0 0 1-5.500-8z", "", tint("#f2edd8")),
      ...[[76, 7], [92, 4], [78, 19], [91, 22]].map(([x, y]) => C(x, y, 0.8, "", tint("#fff"))),
      P("M46 45h15l-3 4H49z", "b"), P("M53 43V27q9 9 8 16z", "", tint("#fff")), P("M51.500 43V31q-5 6-6 12z", "a"),
    ],
    saisons: () => {
      const r = dice(8);
      const half = (from, shades) => times(26, (i) => { const [a, d] = [r() * 6.28, Math.sqrt(r()) * 17]; const x = 56 + Math.cos(a) * d * 1.35; return [x, 22 + Math.sin(a) * d * 0.85, i]; }).filter(([x]) => (from ? x >= 56 : x < 56)).map(([x, y, i]) => C(x.toFixed(1), y.toFixed(1), 5.4, "", tint(shades[i % 3])));
      return [
        R(0, 0, 56, 60, "", tint("#a9cfe0")), R(56, 0, 40, 60, "", tint("#e0a878")), P("M0 48q28-7 56-3V60H0z", "", tint("#6fae62")), P("M56 45q22 0 40 4V60H56z", "", tint("#8a5532")),
        P("M53.500 56q1.500-12 0-20l-9-10 11 7 1-10 2 10 10-8-8 12q-1.500 9 1 19z", "", tint("#4a3026")),
        ...half(false, ["#e58fae", "#f4b6cb", "#fbdbe5"]), ...half(true, ["#b8431f", "#df7a26", "#f0b041"]),
        ...[[30, 36], [38, 46], [22, 24]].map(([x, y]) => P(`M${x} ${y}q2-2 4 0-2 2-4 0z`, "", tint("#f4b6cb"))), ...[[80, 40], [88, 30], [74, 51], [90, 52]].map(([x, y]) => P(`M${x} ${y}q2.500-2.500 5 0-2.500 2.500-5 0z`, "", tint("#f0b041"))),
      ];
    },
    montagnes: () => [
      R(0, 0, 96, 60, "", own(0.62, 0.09, 290)), C(75, 17, 6, "", tint("#fff3d4")),
      P("M0 44 14 24l12 14 14-20 16 20 14-16 12 12 14-10V60H0z", "", own(0.52, 0.08, 290)),
      P("M22 60 54 8l34 52z", "", own(0.36, 0.07, 290)), P("M54 8 88 60H58l-6-20z", "", own(0.5, 0.08, 290)),
      P("M54 8 40.500 30l5 4 3-4 4 6 3-5 5 5 3-5 5 1z", "", tint("#f6f4f0")), P("M54 8V2l8 2.500-8 2.500", "a"),
      ...[[4, 50, 15], [30, 53, 13], [62, 50, 17], [84, 52, 16]].map(([x, y, w]) => E(x + 6, y, w, 6, { ...tint("#eef0f6"), opacity: 0.85 })),
      P("M0 56q48-5 96 0v4H0z", "", own(0.2, 0.04, 290)), P([28, 35, 70, 78, 85, 92].map((x, i) => pine(x, 58, 9 + (i % 3) * 3)).join(""), "", own(0.2, 0.04, 290)),
    ],
    ocean: () => [
      R(0, 0, 96, 60, "", own(0.42, 0.07, 230)), ...[[44, 8], [58, 10], [74, 9]].map(([x, w], i) => P(`M${x} 0h${w}l${10 + i * 5} 50h${-w * 2}z`, "", { ...tint("#fff"), opacity: 0.16 })),
      P("M83 16c-1-6-13-9-23-7-8 1-13 5-18 5-2-3-4-5-7-5 1 2 2 4 3.500 6-1.500 1.500-3 3-3.500 5.500 3-.5 6-2 8-4 6 3 13 5 22 5 9 0 17-1 18-5.500z", "", own(0.27, 0.07, 230)), C(76, 14.5, 0.9, "", tint("#fff")),
      P("M52 36q8-7 15 0l5-4v8l-5-4q-7 7-15 0z", "", tint("#f39a3d")), C(56, 35.4, 0.9, "", tint("#14181f")), P("M61 32.600v6.800", "", { style: "fill: none; stroke: #fff", "stroke-width": 1.6 }),
      P("M0 53q24-5 48-1t48-2V60H0z", "", tint("#c9b98a")),
      G({ style: "fill: none; stroke-linecap: round" }, [P("M83 55V42M83 49l-7-7M83 46l7-7M76 42v-5M90 39v-4", "", { style: "fill: none; stroke: #ec6a88", "stroke-width": 3 }), P("M34 55q-4-6 0-11t0-11 2-8", "A", { "stroke-width": 2.6 }), P("M41 56q4-5 0-9t1-10", "A", { "stroke-width": 2, opacity: .7 })]),
      ...[[46, 24, 2], [49, 17, 1.3], [90, 26, 1.6]].map(([x, y, s]) => C(x, y, s, "", white(0.9))),
    ],
    foret: () => [
      R(0, 0, 96, 60, "", own(0.36, 0.07, 222)), C(60, 25, 14, "", tint("#eef3e4")), C(55, 20, 2.4, "", tint("#cfd9cc")), C(65, 29, 3.4, "", tint("#cfd9cc")),
      ...[4, 24, 41, 78, 90].map((x, i) => R(x, 0, 3 + (i % 2), 60, "", own(0.26, 0.05, 222))), R(0, 50, 96, 10, "", own(0.15, 0.03, 222)),
      P("M29-1h7l1 46 3 7H25l3-7zM84-1h8l1 46 3 7H79l4-7zM36 16l9-6M84 22l-11-7", "", own(0.15, 0.03, 222)), P("M35 17l10-7M85 23l-12-8", "", { style: "fill: none; stroke: oklch(.15 .03 222)", "stroke-width": 1.8 }),
      P("M52 50l1-9q-3-3-3.500-7l-5 .5.5-2 5-3.500q3 1 3.500 4l3 4q6-1.500 10 .5l1 4-.5 8h-1.500l-1-6-7-.5-1 6.500h-1.500l-1-6-.5 6.500z", "", own(0.13, 0.03, 222)), P("M50 29q-3-4 0-7M50 26l-4-2M52 29q3-3 5-6M54 27l4 .5", "", { style: "fill: none; stroke: oklch(.13 .03 222)", "stroke-width": 1.1 }),
      ...[[22, 34], [47, 14], [74, 40], [80, 12], [42, 44], [70, 8]].flatMap(([x, y]) => [C(x, y, 3, "", { ...tint("#e3f36a"), opacity: 0.28 }), C(x, y, 1.2, "", tint("#f4ffb0"))]), P("M72 52q4-6 8 0zM75.300 52h1.400v4h-1.400z", "a"),
    ],
    desert: () => [
      R(0, 0, 96, 60, "", tint("#e8955c")), R(0, 0, 96, 14, "", { ...own(0.5, 0.12, 300), opacity: 0.75 }), R(0, 14, 96, 8, "", { ...own(0.6, 0.12, 300), opacity: 0.35 }), C(62, 28, 13, "", tint("#ffe19a")),
      P("M0 38q20-10 42-1t54-4V60H0z", "", tint("#d98a45")), P("M42 37q10 6 4 12t10 11H0V38q20-10 42-1z", "", tint("#b56434")),
      ...[[44, 41, 0.23], [60, 39.6, 0.23], [76, 38.4, 0.23]].map(([x, y, k], i) => G({ transform: `translate(${x} ${y}) scale(${k})` }, [P("M-27-35C-31-46-23-51-15-50-11-63 2-65 7-52 14-50 20-49 24-45 30-43 33-50 35-58 36-65 40-69 46-69L55-67C58-65 57-61 53-60L45-59C43-48 39-36 28-31L29 0H24L21-30-10-29-13 0H-18L-22-31z", "", tint("#33160f")), P("M-13-51C-8-64 1-64 5-53L10-37H-15z", i === 1 ? "" : "a", i === 1 ? tint("#f0b041") : {})])),
      P("M0 52q40-8 96-1v9H0z", "", tint("#7d3a24")),
    ],
    volcan: () => [
      R(0, 0, 96, 60, "", own(0.27, 0.08, 300)), C(56, 17, 24, "", { ...tint("#e2502a"), opacity: 0.35 }), C(56, 16, 13, "", { ...tint("#ff8a3a"), opacity: 0.4 }),
      ...[[63, 9, 7], [71, 5, 8], [58, 3, 6]].map(([x, y, s]) => C(x, y, s, "", { ...tint("#4a3c4c"), opacity: 0.85 })),
      ...[[50, 9], [55, 5], [47, 14], [60, 12], [64, 17], [44, 7], [53, 12]].map(([x, y], i) => C(x, y, 1 + (i % 3) * 0.4, "", tint(i % 2 ? "#ffd25a" : "#ff8a2b"))),
      P("M14 56Q42 46 49 19l3 2 4-1 4 1 3-2q7 27 33 37z", "", tint("#2a2029")), ...[["#d63c1c", 4.6], ["#ff9a2b", 2.6], ["#ffe27a", 1]].map(([color, width]) => P("M54 21q-1 12-6 20t-8 14M58 21q1 12 6 19t10 15", "", { style: `fill: none; stroke: ${color}; stroke-linecap: round`, "stroke-width": width })),
      P("M0 54q12-3 24 0t24 0 24 0 24 0V60H0z", "", tint("#ff8a2b")), P("M27 57l7-1.500 7 2-6 1.500zM62 57.500l8-1 5 1.500-8 1z", "", tint("#4a1c14")),
    ],
    pluie: () => {
      const r = dice(21);
      const blocks = [[0, 24, 15], [16, 14, 13], [30, 22, 12], [43, 9, 15], [59, 20, 12], [72, 13, 12], [85, 25, 12]];
      return [
        R(0, 0, 96, 60, "", own(0.32, 0.07, 262)), ...blocks.map(([x, y, w]) => R(x, y, w, 40, "", own(0.18, 0.04, 262))),
        ...blocks.flatMap(([x, y, w]) => times(3, (i) => times(6, (j) => (r() < 0.5 || y + 4 + j * 5 > 42 ? [] : [R(x + 2 + i * (w / 3.4), y + 3 + j * 5, 2, 3, r() < 0.7 ? "" : "a", tint("#ffcf7a"))])).flat()).flat()).map((node) => { if (node.classList.contains("a")) node.removeAttribute("style"); return node; }),
        R(0, 46, 96, 14, "", own(0.14, 0.03, 262)), ...[[34, "#ffcf7a"], [52, null], [79, "#ef5f8f"], [90, "#ffcf7a"]].map(([x, color]) => R(x, 47, 4, 12, color ? "" : "a", { ...(color ? tint(color) : {}), opacity: 0.4, rx: 1.5 })),
        P("M46 38a9 8 0 0 1 18 0q-1.500-1.500-3 0-1.500-1.500-3 0-1.500-1.500-3 0-1.500-1.500-3 0-1.500-1.500-3 0-1.500-1.500-3 0z", "a"), P("M52 52l-.5-7q0-4 3.500-4t3.500 4l-.5 7z", "", tint("#0d1016")), C(55, 39.5, 2, "", tint("#0d1016")),
        ...times(20, () => { const [x, y] = [r() * 100, r() * 52]; return P(`M${x.toFixed(1)} ${y.toFixed(1)}l-1.600 6`, "", white(0.9, fade(0.4 + r() * 0.4))); }),
      ];
    },
    planetes: () => {
      const r = dice(4);
      return [
        R(0, 0, 96, 60, "", own(0.2, 0.06, 285)), ...times(30, (i) => C((r() * 96).toFixed(1), (r() * 48).toFixed(1), i % 7 ? 0.6 : 1.1, "", { ...tint("#fff"), ...fade(0.4 + r() * 0.6) })),
        G({ transform: "rotate(-16 56 26)" }, [
          P("M28 26a28 7.500 0 0 1 56 0", "A", { "stroke-width": 3 }), C(56, 26, 15, "", tint("#e9b58c")), P("M41.700 21.500h28.600a15 15 0 0 1 .7 4H41z", "", tint("#c9765c")), P("M43 33.500h26a15 15 0 0 1-3.500 4h-19a15 15 0 0 1-3.500-4z", "", tint("#c9765c")), P("M46 15h20l2 2.500H44z", "", tint("#f7dcb8")),
          P("M28 26a28 7.500 0 0 0 56 0", "A", { "stroke-width": 3 }),
        ]),
        P("M56 11a15 15 0 0 1 12 24A15 15 0 0 1 48 38.700 17 17 0 0 0 56 11z", "", { ...tint("#120d1c"), opacity: 0.35 }), C(87, 10, 5, "a"), P("M84 7q4 3 7.500 1M82.300 11q5 2 9.300 0", "", white(0.9, { opacity: 0.7 })), C(28, 10, 3, "", tint("#e2714a")), P("M22 2 8 8", "", white(1.2)),
        P("M0 60V55q48-12 96 0v5z", "", own(0.32, 0.07, 285)), P("M0 55q48-12 96 0", "A", { "stroke-width": 1.4 }),
      ];
    },
  };
  B.addArt("cover", Object.fromEntries(Object.entries(scenes).map(([name, draw]) => [name, () => [...draw(), ...owner()]])));
})();
