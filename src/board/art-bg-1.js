// Vignettes des fonds : la nature (effects/bg-nature-*.js). Les couleurs naturelles sont celles du vrai fond, adoucies par le style.
(() => {
  const B = globalThis.I42?.board;
  if (!B) return;
  const { P, R, C, G, times, dice, fade } = B.art.tools;
  const own = (color) => ({ style: `fill: ${color}` });
  const PINK = ["#f28ab2", "#f7b3cc", "#e0639a"], RUST = ["#d9692c", "#c04330", "#dfa336", "#a86a3c"];
  const PETAL = "M0 3.200C-3.200 1-3-2.500-.9-3.300L0-2.300 .9-3.300C3-2.500 3.200 1 0 3.200z";
  const MAPLE = "M0-7.500 1-4.600 2.600-5.500 2.200-3.100 4.600-4.100 4.500-2.800 7.300-2.200 5.800-.9 6.400.4 3.100 1.600 3.400 2.800.4 2.500V6H-.4V2.500L-3.400 2.800-3.100 1.600-6.400.4-5.800-.9-7.300-2.200-4.500-2.800-4.600-4.100-2.200-3.100-2.600-5.500-1-4.600z";
  const LEAF = "M0-6C4-3 3.500 2 .4 4V6.500H-.4V4C-3.500 2-4-3 0-6z";
  const at = (x, y, turn = 0, size = 1) => ({ transform: `translate(${x} ${y}) rotate(${turn}) scale(${size})` });
  const flower = (x, y, size, color) => G(at(x, y, x * 7, size), [...times(5, (i) => P(PETAL, "", { ...own(color), transform: `rotate(${i * 72}) translate(0 -2.600) scale(.9)` })), C(0, 0, 1.1, "", own("#8f2f56"))]);
  const fir = (x, y, size, color, more) => P("M0-10 3-6H1.800L4.300-2.600H2.700L5.600 1H-5.600L-2.700-2.600H-4.300L-1.800-6H-3z", "", { ...own(color), ...at(x, y, 0, size), ...more });
  const koi = (x, y, turn, size, skin, spot) => G(at(x, y, turn, size), [
    P("M9 0C6-5-1-4.500-8-1-11-5-15-6-17-5-14-2-14 1-16 5-12 5-10 3-8 1-1 4 6 4.500 9 0z", "", own(skin)), P("M4-3C6-8 2-8-1-7L1-3zM4 3C6 8 2 8-1 7L1 3z", "", { ...own(skin), opacity: .7 }),
    C(3.500, -.5, 2.300, "", own(spot)), P("M-1-3C-5-3-6 0-4 2-1 2 1-1-1-3z", "", own(spot)), C(7, -1.500, .55, "", own("#222")), C(7, 1.500, .55, "", own("#222"))]);
  const pad = (x, y, r, turn) => G(at(x, y, turn), [P(`M0 0L${r} -${r * .3}A${r * 1.04} ${r * 1.04} 0 1 0 ${r} ${r * .3}z`, "", own("#4f9c62")), P(`M0 0L${-r * .8} 0M0 0L${-r * .3} ${r * .75}M0 0L${-r * .3} ${-r * .75}`, "B", { "stroke-width": .7, opacity: .5 })]);

  B.addArt("bg", {
    // Les quatre saisons côte à côte.
    saisons: () => [
      R(0, 0, 24, 60, "", own("#3c5a86")), R(24, 0, 24, 60, "", own("#9a6178")), R(48, 0, 24, 60, "", own("#a87a34")), R(72, 0, 24, 60, "", own("#87492f")),
      ...times(9, (i) => C(3 + (i * 7) % 19, 4 + (i * 11) % 27, i % 3 ? .9 : 1.500, "", own("#eef4ff"))), ...[[29, 9, 20], [41, 17, 70], [33, 25, 130], [43, 5, 200]].map(([x, y, a], i) => P(PETAL, "", { ...own(PINK[i % 3]), ...at(x, y, a) })),
      ...times(8, (i) => P("M0-7V-10", "", { style: "stroke: #ffe39a; stroke-width: 1.4; stroke-linecap: round", transform: `translate(60 13) rotate(${i * 45})` })), C(60, 13, 5, "", own("#ffd873")),
      ...[[78, 9, 20, MAPLE], [90, 17, -50, LEAF], [80, 25, 100, LEAF]].map(([x, y, a, d], i) => P(d, "", { ...own(RUST[(i * 2 + 2) % 4]), ...at(x, y, a, .72) })),
      P("M0 32Q12 26 24 31V60H0z", "", own("#dfe9f8")), P("M24 31Q36 27 48 30V60H24z", "", own("#6fa264")), P("M48 30Q60 26 72 31V60H48z", "", own("#d6a63f")), P("M72 31Q84 27 96 30V60H72z", "", own("#b0602f"))],
    averse: () => { const r = dice(6); return [...times(30, (i) => { const [x, y, long] = [r() * 100, r() * 40 - 4, 4 + (i % 3) * 3]; return P(`M${x.toFixed(1)} ${y.toFixed(1)}l${(-long * .18).toFixed(1)} ${long}`, i % 3 ? "A" : "I", { "stroke-width": .8 + (i % 3) * .3, ...fade(.45 + (i % 3) * .25) }); }), ...[[48, 24, 5], [6, 50, 4], [91, 52, 4]].flatMap(([x, y, n]) => [P(`M${x - n} ${y}a${n} ${n * .35} 0 1 0 ${n * 2} 0a${n} ${n * .35} 0 1 0 ${-n * 2} 0`, "A", { "stroke-width": 1.1 }), C(x - 3, y - 4, .9, "a"), C(x, y - 6, 1, "i"), C(x + 3.500, y - 3.500, .8, "a")])]; },
    orage: () => [...times(11, (i) => P(`M${6 + i * 9} ${17 + (i * 7) % 9}l-3 7`, "S", { "stroke-width": 1 })), P("M63 11 55 22h6l-5 11 14-15h-7l5-7z", "a"), ...[[8, 6, 11], [26, 3, 13], [45, 6, 11], [63, 3, 12], [83, 6, 13]].map(([x, y, r]) => C(x, y, r, "s")), ...[[17, 0, 10], [36, 0, 10], [54, -1, 10], [73, -1, 11], [94, 0, 9]].map(([x, y, r]) => C(x, y, r, "p"))],
    brume: () => [C(74, 10, 5.500, "i", fade(.7)), ...times(11, (i) => fir(3 + i * 9, 25 + (i * 5) % 4, .95, "var(--art)", fade(.55))), P("M-4 25q14-5 28 0t28 0t28 0t28 0v6H-4z", "b", fade(.75)), ...times(7, (i) => fir(6 + i * 15, 36 + (i * 7) % 5, 1.350, "var(--i-accent)", fade(.75))), P("M-4 17h44M52 21h50M20 29h34", "I", { "stroke-width": 2.200, opacity: .35 })],
    aurore: () => [...times(12, (i) => C((i * 37) % 95, (i * 23) % 31, .7, "i", fade(.7))), ...times(24, (i) => { const x = i * 4 + 2, base = 23 + Math.sin(i * .42) * 7, tall = 15 + Math.sin(i * 1.900) * 4; return G({}, [P(`M${x} ${base.toFixed(1)}V${(base - tall).toFixed(1)}`, "", { style: `stroke: oklch(from var(--i-accent) l max(c, min(.1, c * 8)) calc(h + ${40 + i * 3}))`, "stroke-width": 4.200, opacity: .3 }), P(`M${x} ${base.toFixed(1)}V${(base - tall * .5).toFixed(1)}`, "", { style: "stroke: var(--i-accent)", "stroke-width": 4.200, opacity: .75 })]); })],
    lucioles: () => [...times(33, (i) => P(`M${i * 3} 60Q${i * 3} ${52 - (i * 7) % 9} ${i * 3 + ((i * 5) % 7) - 3} ${43 - (i * 11) % 17}`, "S", { "stroke-width": 1.2 })), ...[[14, 14, 1], [35, 22, .7], [50, 9, 1.100], [68, 20, .8], [84, 9, .7], [48, 45, .9]].flatMap(([x, y, k]) => [C(x, y, 7 * k, "a", fade(.2)), C(x, y, 4 * k, "a", fade(.45)), C(x, y, 1.700 * k, "i")])],
    petales: () => [P("M-2 7Q18 6 33 15M12 7Q20 14 21 23M98 2Q82 4 72 12", "", { style: "stroke: #8d6257; stroke-width: 1.8" }), ...[[6, 6, 1], [16, 11, 1.2], [26, 8, .9], [33, 16, 1.1], [21, 23, .95], [89, 4, 1.1], [79, 7, .9], [71, 13, 1]].map(([x, y, k], i) => flower(x, y, k, PINK[i % 3])), ...[[46, 10, 30], [56, 22, 100], [43, 28, 200], [88, 24, 60], [48, 44, 20], [4, 45, 150], [92, 46, 250]].map(([x, y, a], i) => P(PETAL, "", { ...own(PINK[i % 3]), ...at(x, y, a, 1.1) }))],
    feuilles: () => [[14, 13, 25, MAPLE, 1.25], [36, 22, -40, LEAF, 1.2], [53, 10, 70, LEAF, 1], [74, 17, -20, MAPLE, 1.35], [91, 7, 120, LEAF, 1], [48, 44, 10, MAPLE, .8], [4, 40, 60, LEAF, 1], [4, 57, 200, MAPLE, 1], [20, 59, 20, MAPLE, .8], [48, 59, 100, LEAF, 1], [92, 56, -30, MAPLE, 1.1], [74, 59, 40, LEAF, .9]].map(([x, y, a, d, k], i) => P(d, "", { ...own(RUST[i % 4]), ...at(x, y, a, k) })),
    poissons: () => [R(0, 0, 96, 60, "a", fade(.18)), pad(8, 7, 9, 200), pad(90, 26, 8, 100), pad(48, 56, 7, 30), koi(38, 15, 18, 1, "#f1ece4", "#e2662b"), koi(70, 14, 155, .95, "#e2752b", "#f1ece4"), koi(49, 40, 80, .72, "var(--i-accent)", "#f1ece4")],
  });
})();
