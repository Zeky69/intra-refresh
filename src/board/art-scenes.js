// Petites vignettes des effets : fonds vivants, dessins de bannière, cadres de photo. Le reste est dans art-marks.js.
// Dessin sur 96 × 60. Couleurs par classes (styles/board/editor-effects.css) : a accent, i texte, s discret, c carte, r relief ;
// en majuscule, la même couleur en trait.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { svg } = I42.dom;

  // ---------- Outils ----------
  const P = (d, c, more) => svg("path", { d, class: c, ...more });
  const R = (x, y, width, height, c, more) => svg("rect", { x, y, width, height, class: c, ...more });
  const C = (cx, cy, r, c, more) => svg("circle", { cx, cy, r, class: c, ...more });
  const T = (x, y, text, c, size, more) => { const node = svg("text", { x, y, class: c, "font-size": size, "text-anchor": "middle", ...more }); node.textContent = text; return node; };
  const G = (more, kids) => svg("g", more, kids);
  const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  // Hasard toujours pareil : la vignette ne change pas à chaque affichage.
  function dice(seed) {
    let n = seed * 7919;
    return () => { n = (n * 16807 + 11) % 2147483647; return n / 2147483647; };
  }
  const fade = (opacity) => ({ opacity: opacity.toFixed(2) });

  // ---------- Fonds vivants : derrière deux cartes ----------
  const wave = (y) => `M-8 ${y}q12-9 24 0t24 0t24 0t24 0t24 0`;
  const NIGHT = [[1, 1], [2, 1], [3, 1], [3, 0], [2, -1], [6, 2], [7, 2], [8, 2], [11, 0], [11, 1], [12, 0], [12, 1], [5, 5], [6, 6], [4, 7], [5, 7], [6, 7], [10, 5], [11, 6], [11, 7], [13, 4], [0, 5], [1, 6]];
  const SCENES = {
    "": () => [],
    courants: () => times(9, (i) => P(wave(3 + i * 7), i % 3 === 1 ? "A" : "S", { "stroke-width": i % 3 === 1 ? 1.4 : .9, transform: `translate(${(i * 11) % 17 - 8} 0) rotate(-5 48 30)` })),
    aimant: () => times(12, (i) => times(8, (j) => {
      const [x, y] = [4 + i * 8, 4 + j * 8];
      const [dx, dy] = [x - 62, y - 18];
      const far = Math.hypot(dx, dy) || 1;
      const push = Math.max(0, 1 - far / 26);
      return C((x + (dx / far) * push * 9).toFixed(1), (y + (dy / far) * push * 9).toFixed(1), (1 + push * 1.3).toFixed(1), push ? "a" : "s");
    })).flat(),
    niveaux: () => times(8, (i) => svg("ellipse", { cx: 60 - i * 1.6, cy: 16 + i, rx: 5 + i * 9, ry: 3 + i * 5.6, transform: `rotate(${-24 + i * 4} 60 16)`, class: i % 3 === 1 ? "A" : "S", "stroke-width": i % 3 === 1 ? 1.4 : .9 })),
    ondes: () => [[30, 14, 4], [76, 26, 3]].flatMap(([x, y, n]) => times(n, (i) => svg("ellipse", { cx: x, cy: y, rx: 5 + i * 8, ry: 3 + i * 4.8, class: i ? "S" : "A", "stroke-width": 1.3, ...fade(1 - i * .18) }))),
    ciel: () => [...times(15, (i) => R(0, i * 4, 96, 5, "", { style: `fill: color-mix(in oklab, #e0a98c ${i * 7}%, #3f6488)` })), C(70, 25, 7, "", { style: "fill: #ffe3bd" })],
    constellation: () => {
      const stars = [[8, 12], [24, 24], [40, 8], [54, 20], [72, 9], [88, 24], [14, 44], [48, 34], [82, 42]];
      return [...[[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [1, 6], [3, 7], [1, 3], [5, 8]].map(([from, to]) => P(`M${stars[from]}L${stars[to]}`, "A", { "stroke-width": .9, opacity: .7 })), ...stars.map(([x, y], i) => C(x, y, i % 4 ? 1.5 : 2.4, i % 4 ? "i" : "a"))];
    },
    neige: () => { const r = dice(5); return times(44, () => { const size = .7 + r() * 1.5; return C((r() * 96).toFixed(1), (r() * 60).toFixed(1), size.toFixed(1), "i", fade(.3 + size * .28)); }); },
    vie: () => NIGHT.map(([x, y], i) => R(3 + x * 6.6, 5 + y * 6.6, 5.6, 5.6, i % 5 === 1 ? "i" : "a", { rx: 1, ...fade(i % 3 ? .85 : .5) })),
    pluie: () => { const r = dice(3); return times(12, (i) => { const [top, n] = [Math.floor(r() * 5), 3 + Math.floor(r() * 4)]; return times(n, (j) => T(4 + i * 8, 8 + (top + j) * 7, "42{};*&01"[Math.floor(r() * 9)], j === n - 1 ? "i mono" : "a mono", 7, fade((j + 1) / n))); }).flat(); },
    voyage: () => { const r = dice(9); return times(30, (i) => { const [a, near] = [i * 2.4, 6 + r() * 34]; const far = near * 1.35 + 2; const at = (d) => `${(48 + Math.cos(a) * d * 1.4).toFixed(1)} ${(24 + Math.sin(a) * d).toFixed(1)}`; return P(`M${at(near)}L${at(far)}`, i % 5 ? "I" : "A", { "stroke-width": (.5 + near / 26).toFixed(1), ...fade(.35 + near / 60) }); }); },
  };
  const behind = [R(9, 33, 36, 22, "c L", { rx: 4 }), R(51, 33, 36, 22, "c L", { rx: 4 }), R(15, 39, 16, 3, "r", { rx: 1.5 }), R(57, 39, 16, 3, "r", { rx: 1.5 }), R(15, 46, 24, 3, "r", { rx: 1.5 }), R(57, 46, 20, 3, "r", { rx: 1.5 })];

  // ---------- Bannières : la photo et le nom devant ----------
  const COVERS = {
    "": () => [R(0, 0, 96, 60, "r")],
    cretes: () => times(9, (l) => P(`M-2 62V${14 + l * 5}${times(26, (i) => { const x = i * 4; return `L${x} ${(14 + l * 5 - Math.exp(-(((x - 62) / 17) ** 2)) * (5 + 9 * Math.abs(Math.sin(i * 1.7 + l * 2.3)))).toFixed(1)}`; }).join("")}V62z`, `b ${l === 5 ? "A" : "S"}`, { "stroke-width": l === 5 ? 1.7 : .9 })),
    signature: () => { const r = dice(14); return times(5, (j) => times(8, (i) => P(["M0 0A12 12 0 0 1 12 12H0z", "M0 0H12L0 12z", "M0 0H12A12 12 0 0 1 0 12z", "M6 0A6 6 0 0 1 6 12z"][Math.floor(r() * 4)], r() < .3 ? "a" : "i", { transform: `translate(${i * 12} ${j * 12}) rotate(${Math.floor(r() * 4) * 90} 6 6)`, ...fade(r() < .3 ? .9 : .14 + r() * .26) }))).flat(); },
    ville: () => [C(80, 11, 5, "a"), ...[[34, 20], [43, 31], [52, 25], [61, 41], [70, 29], [79, 36], [88, 22]].flatMap(([x, h], n) => [R(x, 60 - h, 8, h, "s", fade(.45 + (n % 3) * .15)), ...times(Math.floor(h / 6), (i) => R(x + 1.7 + ((i + n) % 2) * 2.8, 63 - h + i * 6, 1.8, 2.6, (i + n) % 3 ? "b" : "a"))])],
    astres: () => { const r = dice(4); const way = [[30, 34], [42, 18], [54, 26], [64, 11], [76, 24], [89, 14]]; return [...times(26, () => C((r() * 96).toFixed(1), (r() * 60).toFixed(1), .6, "i", fade(.5))), P(`M${way.join("L")}`, "A", { "stroke-width": 1 }), ...way.map(([x, y], i) => C(x, y, i % 2 ? 2.4 : 1.7, i % 2 ? "a" : "i"))]; },
    billet: () => [R(28, 9, 62, 28, "i", { rx: 4 }), P("M73 11V35", "B", { "stroke-width": 1.4, "stroke-dasharray": "1.5 2.5" }), C(73, 9, 2.6, "b"), C(73, 37, 2.6, "b"), T(38, 27, "M5", "b bold", 10), T(63, 27, "M6", "b bold", 10), P("M46 23h7m-2.4-2.4 2.6 2.4-2.6 2.4", "A", { "stroke-width": 1.5 }), R(78, 15, 7, 7, "b"), R(78, 25, 7, 2, "b"), R(78, 29, 4, 2, "b")],
    spectre: () => times(24, (i) => { const h = 5 + Math.abs(Math.sin(i * 1.9) * 18 + Math.sin(i * .7) * 11); return R(2 + i * 4, 23 - h / 2, 2.2, h, i > 13 && i < 19 ? "a" : "s", { rx: 1.1 }); }),
    code: () => [[0, 20, 1], [0, 13, 0], [1, 24, 0], [1, 18, 1], [2, 22, 0], [1, 12, 1], [0, 5, 0]].flatMap(([tab, w, warm], i) => [T(37, 9.5 + i * 7, String(i + 1), "s mono", 5), R(43 + tab * 6, 6 + i * 7, w, 3, "i", { rx: 1.5, opacity: .75 }), R(46 + tab * 6 + w, 6 + i * 7, warm ? 12 : 5, 3, "a", { rx: 1.5 })]),
    trame: () => times(16, (i) => times(10, (j) => { const [x, y] = [i * 6 + (j % 2) * 3 + 2, j * 6 + 3]; const size = 3.3 * (1 - Math.hypot(x - 72, y - 46) / 62); return size > .4 ? [C(x, y, size.toFixed(1), size > 2.1 ? "a" : "s")] : []; })).flat(2),
    pochoir: () => [T(62, 62, "42", "a bold", 72, { "letter-spacing": -4 })],
    aurore: () => [[20, 0], [48, 45], [78, -50]].map(([x, hue], i) => svg("ellipse", { cx: x, cy: 14 + i * 8, rx: 26, ry: 22, class: "", style: `fill: oklch(from var(--i-accent) l max(c, min(.1, c * 8)) calc(h + ${hue})); filter: blur(7px); opacity: .7` })),
    vagues: () => times(4, (i) => P(`M-10 ${22 + i * 9}q12-9 24 0t24 0t24 0t24 0t24 0V62H-10z`, "a", { opacity: .3 + i * .12, transform: `translate(${-i * 7} 0)` })),
    synthwave: () => [C(60, 30, 17, "a"), ...times(4, (i) => R(40, 26 + i * 4.5, 40, 1.6, "b")), R(0, 40, 96, 20, "b"), ...times(9, (i) => P(`M${60 + (i - 4) * 6} 40L${60 + (i - 4) * 24} 60`, "A", { "stroke-width": .9 })), P("M0 40H96M0 44H96M0 51H96", "A", { "stroke-width": .9 })],
    etoiles: () => { const r = dice(12); return [...times(40, (i) => C((r() * 96).toFixed(1), (r() * 60).toFixed(1), i % 8 ? .7 : 1.5, i % 8 ? "i" : "a", fade(.4 + r() * .6))), P("M86 8 62 18", "I", { "stroke-width": 1.2 })]; },
  };
  const owner = [C(14, 45, 8.5, "i"), C(14, 42.5, 2.8, "b"), P("M9 50.500a5 4.500 0 0 1 10 0z", "b")];

  // ---------- Cadres : autour d'un portrait, dessinés sur 120 × 120 ----------
  const ring = (r, c, w, more) => C(60, 60, r, c, { "stroke-width": w, ...more });
  const poly = (n, r) => times(n, (i) => { const t = ((i * 360) / n - 90) * Math.PI / 180; return `${(60 + r * Math.cos(t)).toFixed(1)} ${(60 + r * Math.sin(t)).toFixed(1)}`; }).join("L");
  const who = (k = 1, y = 0) => G({ transform: `translate(60 ${60 + y}) scale(${k})` }, [C(0, -9, 13, "p"), P("M-25 27C-23 10-12 8 0 8S23 10 25 27z", "p")]);
  const round = (r, y = 0) => [C(60, 60 + y, r, "f"), who(r / 40, y)];
  const STEPS = "M24 0h72v8h8v8h8v8h8v72h-8v8h-8v8h-8v8H24v-8h-8v-8H8v-8H0V24h8v-8h8V8h8z";
  const FRAMES = {
    "": () => [R(18, 18, 84, 84, "f", { rx: 24 }), who(1.05)],
    niveau: () => [...round(43), ring(54, "S", 6, { opacity: .5 }), ring(54, "A", 6, { pathLength: 100, "stroke-dasharray": "64 100", transform: "rotate(-90 60 60)" })],
    viseur: () => [R(20, 20, 80, 80, "f", { rx: 8 }), who(1), P("M4 30V12q0-8 8-8h18M90 4h18q8 0 8 8v18M116 90v18q0 8-8 8H90M30 116H12q-8 0-8-8V90", "A", { "stroke-width": 7 })],
    hexagone: () => [P(`M${poly(6, 45)}z`, "f"), who(.9), P(`M${poly(6, 56)}z`, "A", { "stroke-width": 6 })],
    timbre: () => [P(`M8 6h104v108H8z`, "", { style: "fill: #f4f1e8; stroke: rgb(0 0 0 / .3)", "stroke-width": 2 }), ...times(9, (i) => 12 + i * 12).flatMap((n) => [C(n, 5, 4, "b"), C(n, 115, 4, "b"), C(7, n, 4, "b"), C(113, n, 4, "b")]), R(20, 18, 80, 68, "f"), G({ transform: "translate(0 -1)" }, [who(1)]), R(20, 95, 40, 7, "", { style: "fill: #55524a" }), R(84, 95, 16, 7, "a")],
    orbite: () => [...round(40), ring(54, "S", 2.5), C(60, 6, 8, "a"), C(106, 87, 6, "i"), C(14, 87, 6, "i")],
    disque: () => [C(60, 60, 59, "", { style: "fill: #101012" }), ...times(4, (i) => C(60, 60, 54 - i * 6, "", { style: "fill: none; stroke: rgb(255 255 255 / .22)", "stroke-width": 1.5 })), ...round(26), ring(28, "A", 5)],
    blason: () => [P("M60 3 112 15v44c0 30-22 48-52 58C30 107 8 89 8 59V15z", "a"), P("M60 18 98 27v32c0 22-16 35-38 43-22-8-38-21-38-43V27z", "f"), who(.85, 0)],
    lauriers: () => [...round(37), ...[1, -1].map((side) => G({ transform: side > 0 ? "" : "translate(120 0) scale(-1 1)" }, times(6, (i) => { const a = (100 + i * 22) * Math.PI / 180; return P("M0 0C7-11 7-20 0-28-9-20-9-9 0 0z", "a", { transform: `translate(${(60 + 50 * Math.cos(a)).toFixed(1)} ${(64 + 50 * Math.sin(a)).toFixed(1)}) rotate(${-68 + i * 21})` }); })))],
    engrenage: () => [...times(12, (i) => R(53, 1, 14, 16, "a", { rx: 2, transform: `rotate(${i * 30} 60 60)` })), C(60, 60, 50, "a"), ...round(38)],
    polaroid: () => [G({ transform: "rotate(-6 60 60)" }, [R(14, 4, 92, 112, "", { rx: 3, style: "fill: #f6f4ee; stroke: rgb(0 0 0 / .3)", "stroke-width": 2 }), R(22, 12, 76, 72, "f"), G({ transform: "translate(0 -2)" }, [who(1)]), P("M36 101c6-8 8 6 14-1s6 5 12-1 8 4 22-1", "", { style: "fill: none; stroke: #45433d", "stroke-width": 4 })])],
    ecran: () => [P("M14 2h92q8 0 8 8v92q0 8-8 8H14q-8 0-8-8V10q0-8 8-8zM22 110h76v8H22z", "", { style: "fill: #d8d3c4; stroke: rgb(0 0 0 / .3)", "stroke-width": 2 }), R(18, 13, 84, 70, "f", { rx: 9 }), G({ transform: "translate(0 -4)" }, [who(.95)]), C(24, 97, 4, "a"), R(62, 95, 36, 4, "", { style: "fill: #6d6959" })],
    pixel: () => [P(STEPS, "a"), P("M32 12h56v10h10v10h10v56H98v10H88v10H32V98H22V88H12V32h10V22h10z", "f"), G({}, [R(48, 34, 24, 26, "p"), R(38, 70, 44, 12, "p"), R(30, 82, 60, 16, "p")])],
    arcenciel: () => [...times(24, (i) => ring(52, "", 9, { pathLength: 24, "stroke-dasharray": "1.1 24", "stroke-dashoffset": -i, style: `fill: none; stroke: oklch(from var(--i-accent) .74 max(c, min(.14, c * 8)) calc(h + ${i * 15}))` })), ...round(42)],
    neon: () => [ring(53, "A", 13, { opacity: .3 }), ...round(43), ring(53, "A", 6), ring(53, "", 2, { style: "fill: none; stroke: #fff" })],
    flammes: () => [P(`M${times(13, (i) => { const at = (a, r) => { const t = (a - 90) * Math.PI / 180; return `${(60 + r * Math.cos(t)).toFixed(1)} ${(60 + r * Math.sin(t)).toFixed(1)}`; }; return `${at(i * 27.7, 45)}Q${at(i * 27.7 + 4, 54)} ${at(i * 27.7 + 17, 63 - (i % 3) * 4)}Q${at(i * 27.7 + 17, 49)}`; }).join(" ")} 60 15z`, "a"), ...round(42)],
    radar: () => [...round(50), P("M60 60V6A54 54 0 0 1 107 33z", "a", { opacity: .55 }), ring(54, "A", 5), P("M60 6v108M6 60h108", "A", { "stroke-width": 1.5, opacity: .5 })],
    couronne: () => [ring(50, "A", 5), ...round(46), P("M31 29 26 5l15 11L60-2l19 18L94 5l-5 24z", "a")],
    chat: () => [P("M17 45C12 28 13 13 18 5c11 3 23 10 31 20zM103 45c5-17 4-32-1-40-11 3-23 10-31 20z", "a"), ring(49, "A", 5), ...round(46)],
  };

  B.art = {
    tools: { P, R, C, T, G, times, dice, fade },
    bg: (value) => [...SCENES[value](), ...behind.map((node) => node.cloneNode())],
    cover: (value) => [...COVERS[value](), ...owner.map((node) => node.cloneNode())],
    frame: (value) => [G({ transform: "translate(21 3) scale(.45)" }, FRAMES[value]())],
  };
})();
