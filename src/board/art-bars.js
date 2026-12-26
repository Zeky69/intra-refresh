// Vignettes des barres, suite, puis des anneaux et de la forme des jours. Outils et couleurs : voir art-scenes.js.
(() => {
  const B = globalThis.I42?.board;
  if (!B) return;
  const { P, R, C, G, times, fade } = B.art.tools;
  const paint = (color) => ({ style: `fill: ${color}` });
  const hue = (turn, light = .74) => ({ style: `fill: oklch(from var(--i-accent) ${light} max(c, min(.13, c * 8)) calc(h + ${turn}))` });
  const point = (x, y, r, deg) => `${(x + r * Math.sin(deg * Math.PI / 180)).toFixed(1)} ${(y - r * Math.cos(deg * Math.PI / 180)).toFixed(1)}`;

  // ---------- Barres : de 10 à 86, remplies jusqu'à 60 ----------
  const HEART = "M10 17.3C4.5 13.2 1.2 10.2 1.2 6.5 1.2 3.7 3.2 1.8 5.7 1.8 7.5 1.8 9.1 2.8 10 4.5 10.9 2.8 12.5 1.8 14.3 1.8 16.8 1.8 18.8 3.7 18.8 6.5 18.8 10.2 15.5 13.2 10 17.3z";
  const SPARK = (x, y, r) => P(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y} ${x} ${y} ${x} ${y + r} ${x} ${y} ${x - r} ${y} ${x} ${y} ${x} ${y - r}z`, "", paint("#fff"));
  const star = (x, y, r) => P(`M${times(10, (i) => point(x, y, i % 2 ? r * .5 : r, i * 36)).join("L")}z`, "", { style: "fill: #ffd04a; stroke: #9a5a10; stroke-width: 1.6; stroke-linejoin: round" });
  const tube = (c = "t") => R(10, 23, 76, 14, c, { rx: 7 });
  const BARS = {
    pixels: () => [
      P("M12 20h72v2h2v16h-2v2H12v-2h-2V22h2zM12 22v16h72V22z", "p", { "fill-rule": "evenodd" }), R(12, 22, 42, 16, "a"), R(12, 22, 42, 3, "", { style: "fill: #fff", opacity: .5 }), R(12, 35, 42, 3, "", { style: "fill: #000", opacity: .25 }),
      ...[[54, 22], [54, 28], [54, 34], [57, 25], [57, 31]].map(([x, y]) => R(x, y, 3, 3, "a")),
    ],
    sucre: () => [tube(), R(10, 23, 50, 14, "a", { rx: 7 }), ...times(3, (i) => P(`M${20 + i * 14} 23h6c-1 6-7 7-8 14h-6c1-7 7-8 8-14z`, "", paint("#fff"))), R(15, 25.5, 40, 2.5, "", { rx: 1.2, style: "fill: #fff", opacity: .55 })],
    feu: () => [R(10, 29, 76, 11, "t", { rx: 5.5 }), R(10, 29, 46, 11, "a", { rx: 5.5, opacity: .75 }), P("M34 40c2-2 3-5 4-8 1 1 3 1 3-1 1-5 0-8 5-14 0 5 3 7 5 6 3-3 1-8 5-14 0 7 6 11 6 21 0 6-1 10-4 10z", "a"), P("M44 40c0-5 4-6 5-10 1 2 3 2 4 0 1-2 1-4 2-6 1 5 4 6 4 11 0 3-1 5-3 5z", "", { style: "fill: #fff", opacity: .75 })],
    arcenciel: () => [tube(), ...times(9, (i) => (i && i < 8 ? R(10 + i * 5.5, 23, 6.2, 14, "", hue(i * 40)) : R(i ? 48 : 10, 23, 12, 14, "", { rx: 6, ...hue(i * 40) }))).sort((a, b) => b.getAttribute("rx") - a.getAttribute("rx")), R(15, 25.5, 40, 2.5, "", { rx: 1.2, style: "fill: #fff", opacity: .55 })],
    neon: () => [R(10, 22, 76, 16, "", { rx: 8, style: "fill: #101015; stroke: rgb(255 255 255 / .25)" }), R(12, 23, 52, 14, "a", { rx: 7, opacity: .28 }), R(14, 26, 47, 8, "a", { rx: 4, opacity: .6 }), R(16, 28.5, 43, 3, "", { rx: 1.5, ...paint("#fff") })],
    eclair: () => [P("M10 30h76", "S", { "stroke-width": 1.6 }), P("M10 31 17 34 23 20 29 38 35 26 40 41 46 18 51 33 56 30", "A", { "stroke-width": 2.6, "stroke-linejoin": "round" }), P("M10 28 19 22 26 33 33 22 43 37 50 24 56 30", "A", { "stroke-width": 1.2, opacity: .5 }), C(56, 30, 6.5, "a", { opacity: .5 }), C(56, 30, 3.6, "", paint("#fff"))],
    etoiles: () => [tube(), R(10, 23, 48, 14, "", { rx: 7, ...hue(18, .42) }), SPARK(18, 28, 3.5), SPARK(31, 32, 3), SPARK(41, 27, 2.6), C(25, 27, .8, "i"), C(37, 34, .8, "i"), star(56, 30.5, 11.5)],
    serpent: () => [...times(3, (i) => C(69 + i * 8, 30, 1.7, "s")), P("M11 32q5-8 10 0t10 0 10 0 8-2", "A", { "stroke-width": 6.5 }), P("M64 30h5m0 0 2.5-2m-2.5 2 2.5 2", "", { style: "stroke: #e8394b; stroke-width: 1.4" }), P("M45 27c3-3 6-4 10-4 6 0 10 4 10 7s-4 7-10 7c-4 0-7-1-10-4z", "a"), ...[26.5, 33.5].flatMap((y) => [C(57, y, 2.6, "", paint("#fff")), C(57.8, y, 1.4, "", paint("#14141a"))])],
    fusee: () => [...[[70, 24], [78, 35], [84, 27], [66, 38]].map(([x, y]) => C(x, y, .9, "i", fade(.6))), P("M10 30h30", "A", { "stroke-width": 7, opacity: .4 }), P("M22 30h18", "A", { "stroke-width": 5 }), P("M62 30c-4-6-10-8-17-8l-9-4 3 8v8l-3 8 9-4c7 0 13-2 17-8z", "a"), P("M54 24.3c-3-1.5-6-2.3-9-2.3h-4v16h4c3 0 6-.8 9-2.3 1.5-3.7 1.5-7.7 0-11.4z", "", paint("#f3f5f8")), C(48, 30, 3.2, "", paint("#59616f")), C(48, 30, 2, "", paint("#bfe9ff"))],
    coeurs: () => times(5, (i) => G({ transform: `translate(${9 + i * 15.7} 22) scale(.78)` }, [P(HEART, i < 3 ? "a" : "t"), ...(i === 3 ? [P("M10 17.3C4.5 13.2 1.2 10.2 1.2 6.5 1.2 3.7 3.2 1.8 5.7 1.8 7.5 1.8 9.1 2.8 10 4.5z", "a")] : []), ...(i < 4 ? [C(5.5, 6, 1.5, "", { style: "fill: #fff", opacity: .7 })] : [])])),
  };

  // ---------- Anneaux : centre 48, 30, rayon 21, remplis aux deux tiers ----------
  const PART = 240;
  const arc = (r, c, w, from = 0, to = PART, more) => P(`M${point(48, 30, r, from)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${point(48, 30, r, to)}`, c, { "stroke-width": w, ...more, style: `stroke-linecap: butt; ${more?.style ?? ""}` });
  const ring = (w, on = w) => [C(48, 30, 21, "L", { "stroke-width": w }), P(`M48 9A21 21 0 1 1 ${point(48, 30, 21, PART)}`, "A", { "stroke-width": on })];
  const around = (n, draw) => times(n, (i) => draw(i * 360 / n, i * 360 / n < PART, i));
  const spoke = (from, to, deg, c, w) => P(`M${point(48, 30, from, deg)}L${point(48, 30, to, deg)}`, c, { "stroke-width": w });
  const RINGS = {
    "": () => ring(5),
    thin: () => ring(1.2, 2.4),
    thick: () => ring(9),
    double: () => [18, 23].flatMap((r) => [C(48, 30, r, "L", { "stroke-width": 2.5 }), arc(r, "A", 2.5)]),
    segments: () => around(16, (deg, on) => arc(21, on ? "A" : "L", 6, deg + 2, deg + 18)),
    dots: () => around(20, (deg, on) => C(...point(48, 30, 21, deg).split(" "), 2.2, on ? "a" : "t")),
    lueur: () => [C(48, 30, 21, "L", { "stroke-width": 1.2 }), ...[[13, .14], [8.5, .28], [3, 1]].map(([w, o]) => P(`M48 9A21 21 0 1 1 ${point(48, 30, 21, PART)}`, "A", { "stroke-width": w, opacity: o }))],
    degrade: () => [C(48, 30, 21, "L", { "stroke-width": 7 }), ...times(24, (i) => arc(21, "", 7, i * 10, i * 10 + 10.5, { style: `stroke: oklch(from var(--i-accent) ${(.5 + i * .015).toFixed(3)} c calc(h + ${i * 4.5 - 45}))` }))],
    chaine: () => around(18, (deg, on, i) => { const [x, y] = point(48, 30, 21, deg).split(" "); return R(x - 5, y - (i % 2 ? 1.2 : 3), 10, i % 2 ? 2.4 : 6, i % 2 ? (on ? "a" : "t") : on ? "A" : "L", { rx: i % 2 ? 1.2 : 3, "stroke-width": 1.8, transform: `rotate(${deg} ${x} ${y})` }); }),
    tirets: () => around(40, (deg, on) => spoke(on ? 17.5 : 19.5, on ? 24.5 : 22.5, deg, on ? "A" : "L", 1.2)),
    soleil: () => [C(48, 30, 16.5, "L", { "stroke-width": 2.5 }), arc(16.5, "A", 2.5), ...around(20, (deg, on, i) => P(`M${point(48, 30, 19, deg - 6)}L${point(48, 30, i % 2 ? 23 : 27, deg)}L${point(48, 30, 19, deg + 6)}z`, on ? "a" : "t"))],
    engrenage: () => [...around(12, (deg, on) => arc(24, on ? "A" : "L", 5, deg - 7, deg + 7)), C(48, 30, 19, "L", { "stroke-width": 6 }), arc(19, "A", 6), ...around(12, (deg) => C(...point(48, 30, 19, deg + 15).split(" "), 1, "b"))],
    comete: () => [C(48, 30, 21, "L", { "stroke-width": 1.2 }), ...times(24, (i) => arc(21, "A", 1 + i * .2, i * 10, i * 10 + 10.5, { opacity: (.08 + i * .036).toFixed(2) })), C(...point(48, 30, 21, PART).split(" "), 5.5, "a"), C(...point(48, 30, 21, PART).split(" "), 2.6, "", paint("#fff"))],
    cadran: () => [C(48, 30, 17, "L", { "stroke-width": 1.8 }), arc(17, "A", 1.8), ...around(36, (deg, on, i) => spoke(i % 3 ? 22.5 : 20.5, 25.5, deg, on ? "A" : "L", i % 3 ? .8 : 1.8)), P(`M${point(48, 30, 27, PART)}L${point(48, 30, 13, PART - 7)}L${point(48, 30, 13, PART + 7)}z`, "i")],
  };

  // ---------- Jours : huit cases d'un calendrier, plus ou moins remplies ----------
  const petal = (i) => { const [x, y] = point(50, 50, 26, i * 72).split(" ").map(Number); return `M${x - 23} ${y}a23 23 0 1 0 46 0 23 23 0 1 0-46 0z`; };
  const oval = (x, y, rx, ry) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0 ${rx} ${ry} 0 1 0-${rx * 2} 0z`;
  const SHAPES = {
    "": "M16 4H84Q96 4 96 16V84Q96 96 84 96H16Q4 96 4 84V16Q4 4 16 4z",
    square: "M4 4H96V96H4z",
    soft: "M32 4H68Q96 4 96 32V68Q96 96 68 96H32Q4 96 4 68V32Q4 4 32 4z",
    round: oval(50, 50, 47, 47),
    diamond: "M50 0L100 50L50 100L0 50z",
    hexagon: "M50 0L95 25V75L50 100L5 75V25z",
    star: "M50 0L65 28L99 35L76 61L80 97L50 82L20 97L24 61L1 35L35 28z",
    heart: "M50 96L14 62L2 40L5 20L18 7H34L50 20L66 7H82L95 20L98 40L86 62z",
    fleur: `${times(5, petal).join("")}${oval(50, 50, 12, 12)}`,
    goutte: "M50 1C58 17 87 38 87 63A37 36 0 0 1 13 63C13 38 42 17 50 1z",
    lune: "M61 3A48 48 0 1 0 97 62 38 38 0 0 1 61 3z",
    bouclier: "M50 2C62 10 78 14 93 14 95 52 84 82 50 98 16 82 5 52 7 14 22 14 38 10 50 2z",
    pixel: "M28 4H72V16H84V28H96V72H84V84H72V96H28V84H16V72H4V28H16V16H28z",
    flamme: "M56 1C58 20 82 32 87 58 91 82 74 98 50 98S9 82 13 58C15 47 22 41 25 28 33 33 36 38 37 45 49 36 55 19 56 1z",
    patte: `M50 42C68 42 86 60 86 76 86 90 77 97 66 96 58 95 55 93 50 93S42 95 34 96C23 97 14 90 14 76 14 60 32 42 50 42z${oval(11.5, 41, 10, 13.5)}${oval(34.5, 18.5, 11, 16)}${oval(65.5, 18.5, 11, 16)}${oval(88.5, 41, 10, 13.5)}`,
    nuage: "M23 84A21.5 21.5 0 0 1 21 41 27 27 0 0 1 70 33 25.5 25.5 0 0 1 75 84z",
  };
  const HOURS = [.45, 1, 0, .7, .3, .8, 1, .55];
  const day = (d) => () => HOURS.map((hours, i) => P(d, hours ? "a" : "t", { transform: `translate(${6 + (i % 4) * 21.7} ${9 + Math.floor(i / 4) * 22}) scale(.195)`, ...(hours ? fade(hours) : {}) }));

  B.addArt("bar", BARS);
  B.addArt("ring", RINGS);
  B.addArt("cell", Object.fromEntries(Object.entries(SHAPES).map(([name, d]) => [name, day(d)])));
})();
