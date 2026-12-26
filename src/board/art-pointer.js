// Vignettes de la souris et du survol, suite. Outils et couleurs : art-scenes.js. Les pointeurs se dessinent tout seuls (art-marks.js).
(() => {
  const B = globalThis.I42?.board;
  if (!B) return;
  const { P, R, C, G, times, dice, fade } = B.art.tools;
  const paint = (color) => ({ style: `fill: ${color}` });
  const dark = "color-mix(in oklab, var(--i-accent) 62%, #000)";
  const pale = "color-mix(in oklab, var(--i-accent) 45%, #fff)";
  const at = (x, y, k = 1, turn = 0) => ({ transform: `translate(${x} ${y}) rotate(${turn}) scale(${k})` });
  const arrow = (x, y, k = 1) => P("M0 0v13l3.4-3 2.3 5 2.4-1.1-2.2-4.9H11z", "i E", { ...at(x, y, k), "stroke-width": 1.2 });

  // ---------- Traînées : elles montent vers la flèche, à droite ----------
  const WAY = "M4 47C18 60 27 27 41 36S55 20 62 19";
  const along = [[9, 49], [18, 48], [26, 40], [33, 35], [41, 36], [48, 32], [55, 23]]; // quelques points de ce chemin
  const head = () => arrow(61, 17, 1.4);
  const STAR = "M0-10C1-2.6 2.6-1 10 0 2.6 1 1 2.6 0 10-1 2.6-2.6 1-10 0-2.6-1-1-2.6 0-10z";
  const HEART = "M0 9C-7 3.2-10 .2-10-4a5.2 5.2 0 0 1 10-2.1A5.2 5.2 0 0 1 10-4C10 .2 7 3.2 0 9z";
  const PETAL = "M0 9C-6.5 5-6.8-4.5-2.3-9L0-6.5 2.3-9C6.8-4.5 6.5 5 0 9z";
  const flake = (x, y, k, turn, more) => G({ ...at(x, y, k, turn), ...more }, times(6, (i) => P("M0 0V-10M0-6 2.7-8.7M0-6-2.7-8.7", "I", { transform: `rotate(${i * 60})`, "stroke-width": 1.6 })));
  const blaze = (k, more) => P("M5 50C10 38 13 47 17 34 21 42 25 40 27 25 32 33 37 32 39 17 44 26 48 24 50 9 55 15 59 17 63 21 58 31 50 39 40 42 28 47 16 53 5 50z", "a", { transform: `translate(${(1 - k) * 60} ${(1 - k) * 40}) scale(${k})`, ...more });
  const MICE = {
    ruban: () => [
      P("M5 52C12 57 19 49 25 42 21 41 18 38 17 34 12 42 8 48 5 52z", "a"), P("M17 34C18 38 21 41 25 42 31 36 36 41 42 42 39 38 38 33 39 28 32 27 23 27 17 34z", "", paint(dark)),
      P("M39 28C38 33 39 38 42 42 52 42 56 30 64 20 55 15 48 28 39 28z", "a"), P("M42 33C50 34 53 25 60 20", "", { style: `stroke: ${pale}`, "stroke-width": 2 }), head(),
    ],
    arcenciel: () => [...[22, 55, 92, 150, 238, 305].map((h, i) => P(WAY, "", { transform: `translate(${i * .5} ${i * 2.6 - 6})`, style: `stroke: oklch(.78 .165 ${h})`, "stroke-width": 3 })), head()],
    feu: () => [blaze(1, paint(dark)), blaze(.8), blaze(.52, paint(pale)), C(20, 25, 1.4, "a"), C(33, 14, 1.7, "a"), C(43, 9, 1.1, "a"), head()],
    fumee: () => { const r = dice(6); return [...along.flatMap(([x, y], i) => times(4, () => C((x + r() * 13 - 6.5).toFixed(1), (y - (6 - i) * 2.4 + r() * 11 - 6).toFixed(1), (3 + (7 - i) * 1.3).toFixed(1), i % 3 ? "a" : "s", fade(.08 + i * .024)))), head()]; },
    etoiles: () => [...[[9, 46, .42], [21, 37, .7], [28, 51, .4], [37, 30, .55], [44, 43, .85], [55, 25, 1]].map(([x, y, k], i) => P(STAR, i % 3 === 1 ? "i" : "a", at(x, y, k, i * 9))), ...[[14, 53], [30, 42], [36, 47], [47, 30], [52, 36], [17, 29]].map(([x, y]) => C(x, y, 1.1, "a")), head()],
    flocons: () => [flake(15, 43, .72, 12, { opacity: .7 }), flake(31, 30, .55, 40, { opacity: .8 }), flake(39, 46, .85, 22), flake(54, 26, .62, 5), ...[[8, 30], [24, 53], [27, 41], [46, 33], [50, 45]].map(([x, y]) => C(x, y, 1.2, "i", { opacity: .7 })), head()],
    bulles: () => [[12, 43, 6], [24, 28, 4], [30, 46, 3], [39, 33, 8.5], [51, 20, 4.5], [53, 41, 3.5], [20, 13, 2.5]].flatMap(([x, y, r]) => [C(x, y, r, "a", { opacity: .2 }), C(x, y, r, "A", { "stroke-width": 1.3 }), P(`M${x - r * .62} ${y - r * .1}a${r * .64} ${r * .64} 0 0 1 ${r * .45}-${r * .5}`, "I", { "stroke-width": 1.2 })]).concat(head()),
    petales: () => [[11, 45, .7, 60], [23, 30, .62, -40], [31, 48, .85, 110], [43, 33, 1, 30], [55, 22, .72, -70]].flatMap(([x, y, k, turn], i) => [P(PETAL, "a", { ...at(x, y, k, turn), ...(i % 2 ? paint(pale) : {}) }), P("M0 7.5V-1", "", { ...at(x, y, k, turn), style: `stroke: ${dark}`, "stroke-width": 1.2 })]).concat(head()),
    // ---------- Clics : ils partent de la pointe ----------
    confettis: () => { const r = dice(21); return [...times(24, (i) => { const [a, far] = [i * 2.4, 9 + r() * 25]; const [x, y] = [44 + Math.cos(a) * far * 1.35, 25 + Math.sin(a) * far * .9]; const more = { ...at(x.toFixed(1), y.toFixed(1), 1, Math.round(r() * 180)), style: `fill: oklch(from var(--i-accent) max(l, .68) max(c, min(.14, c * 8)) calc(h + ${[0, -38, 34, 95, 190][i % 5]}))` }; return i % 4 ? R(-2.6, -1.6, 5.2, 3.2, "", more) : C(0, 0, 1.7, "", more); }), arrow(44, 25, 1.3)]; },
    coeurs: () => [P(HEART, "A", { ...at(44, 24, 1.9), "stroke-width": .7, opacity: .5 }), ...[[24, 24, .55, -20], [33, 13, .75, -12], [51, 12, .95, 10], [68, 17, .6, 22], [18, 41, .36, -26], [73, 35, .42, 20]].flatMap(([x, y, k, turn], i) => [P(HEART, "a", { ...at(x, y, k, turn), ...(i % 3 === 1 ? paint(pale) : {}) })]), arrow(44, 25, 1.3)],
    eclairs: () => [C(44, 25, 11, "a", { opacity: .22 }), ...["M44 25 34 20 31 24 17 15 14 18 5 12", "M44 25 41 14 46 11 42 2", "M44 25 56 17 57 21 71 10 74 14 86 6", "M44 25 33 32 35 36 22 42 23 47 12 52", "M31 24 25 31 20 30", "M57 21 66 25 70 23"].flatMap((d) => [P(d, "A", { "stroke-width": 2.6, "stroke-linejoin": "round" }), P(d, "", { style: `stroke: ${pale}`, "stroke-width": 1 })]), arrow(44, 25, 1.3)],
  };

  // ---------- Survol : la carte du milieu est sous la souris ----------
  const card = (x, y) => G({}, [R(x, y, 24, 34, "c L", { rx: 4 }), R(x + 4, y + 6, 12, 2.6, "s", { rx: 1.3 }), R(x + 4, y + 13, 16, 2.6, "r", { rx: 1.3 }), R(x + 4, y + 19, 13, 2.6, "r", { rx: 1.3 })]);
  const sides = () => [card(7, 13), card(65, 13)];
  const pointer = () => arrow(52, 34);
  const HOVERS = {
    rebond: () => [...sides(), R(39, 49, 18, 2.6, "s", { rx: 1.3, opacity: .5 }), card(36, 5), P("M31 41q-3-4 0-8M65 41q3-4 0-8M31 28q-2-3 0-6M65 28q2-3 0-6", "A", { "stroke-width": 1.6, transform: "translate(0 4)" }), pointer()],
    coin: () => [...sides(), card(36, 13), P("M43 47Q55 42 60 30V43a4 4 0 0 1-4 4z", "a"), P("M43 47C48 44 50 39 49 34 54 35 58 33 60 30 57 39 52 44 43 47z", "p"), arrow(41, 19)],
    projecteur: () => [...sides(), card(36, 13), R(36, 13, 24, 34, "", { rx: 4, style: "fill: #000", opacity: .45 }), C(50, 31, 9.5, "a", { opacity: .55 }), C(50, 31, 9.5, "A", { "stroke-width": 1 }), arrow(50, 31)],
    neon: () => [...sides(), ...[[9, .14], [6, .22], [3.5, .5]].map(([w, opacity]) => R(36, 13, 24, 34, "A", { rx: 4, "stroke-width": w, opacity })), card(36, 13), R(36, 13, 24, 34, "", { rx: 4, style: `stroke: ${pale}`, "stroke-width": 1.7 }), pointer()],
    ondes: () => [...sides(), card(36, 13), P("M36 23A9 9 0 0 1 45 33 9 9 0 0 1 36 40M36 18A14 14 0 0 1 50 32 14 14 0 0 1 44 47M37.5 13.7A19 19 0 0 1 55 32 19 19 0 0 1 51 47", "A", { "stroke-width": 1.7 }), C(37, 31.5, 3, "A", { "stroke-width": 1.7 }), arrow(37, 31)],
    scanner: () => [...sides(), card(36, 13), R(36, 21, 24, 12, "a", { opacity: .28 }), P("M36 33.5H60", "A", { "stroke-width": 2 }), P("M39 20v-4h4M57 20v-4h-4M39 40v4h4M57 40v4h-4", "A", { "stroke-width": 1.4 }), arrow(53, 37)],
  };
  B.addArt("mouse", MICE);
  B.addArt("hover", HOVERS);
})();
