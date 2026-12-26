// Petites vignettes des effets, suite : nom, barres, survol, souris, pointeur. Outils et couleurs : voir art-scenes.js.
(() => {
  const B = globalThis.I42?.board;
  if (!B) return;
  const { svg } = globalThis.I42.dom;
  const { P, R, C, T, G, times, dice, fade } = B.art.tools;
  const AMBER = { style: "fill: #e8b84a" };
  const RED = { style: "fill: #e2614f" };

  // ---------- Le nom ----------
  const word = (c = "i", more) => T(48, 37, "Marvin", `${c} name`, 21, more);
  const letters = (fn) => [..."Marvin"].map((letter, i) => fn(letter, 13 + i * 14, i));
  const NAMES = {
    "": () => [word()],
    graisse: () => letters((letter, _, i) => T([13, 30, 43, 56, 67, 79][i], 37, letter, "i", 21, { style: `font-weight: ${[300, 520, 850, 700, 420, 300][i]}` })),
    frappe: () => [T(40, 37, "Marv", "i name", 21), R(66, 20, 2.6, 21, "a", { rx: 1 })],
    volets: () => letters((letter, x, i) => G({}, [R(x - 6.3, 19, 12.6, 23, "r", { rx: 2.5 }), T(x, 36, letter, "i bold", 14, i === 4 ? { transform: "translate(0 13) scale(1 .55)" } : {}), P(`M${x - 6.3} 30.500h12.600`, "B", { "stroke-width": 1 })])),
    marqueur: () => [P("M9 31 87 28l-1 11L8 41z", "a", { opacity: .7 }), word()],
    evide: () => [word("I", { "stroke-width": 1 })],
    decode: () => ["M", "a", "#", "v", "{", "?"].map((letter, i) => T(13 + i * 14, 36, letter, `${"#{?".includes(letter) ? "a" : "i"} mono`, 17)),
    chrome: () => [
      svg("linearGradient", { id: "i42-art-chrome", x2: 1, y2: .5 }, [[0, "#7f868e"], [.3, "#e9edf0"], [.45, "#9aa1a8"], [.6, "#5f666e"], [.78, "#e4e8eb"], [1, "#7f868e"]]
        .map(([offset, color]) => svg("stop", { offset, "stop-color": color }))),
      word("", { fill: "url(#i42-art-chrome)" }),
    ],
    decale: () => [word("a", { transform: "translate(-2.4 .8)" }), word("", { transform: "translate(2.4 -.8)", style: "fill: #ff5f6d", opacity: .85 }), word()],
    neon: () => [word("A", { "stroke-width": 6, opacity: .3 }), word("A", { "stroke-width": 2.4 }), word("i")],
    degrade: () => letters((letter, x, i) => T(x, 37, letter, "name", 21, { style: `fill: oklch(from var(--i-accent) l max(c, min(.13, c * 8)) calc(h + ${i * 30 - 70}))` })),
  };

  // ---------- Les barres ----------
  const [LEFT, WIDE, FULL] = [10, 76, 48]; // départ, largeur, partie remplie
  const on = (x) => (x - LEFT < FULL ? "a" : "t");
  const BARS = {
    "": () => [R(LEFT, 26, WIDE, 8, "t", { rx: 4 }), R(LEFT, 26, FULL, 8, "a", { rx: 4 })],
    regle: () => [...times(20, (i) => P(`M${LEFT + i * 4} 36v${i % 5 ? -5 : -10}`, "S", { "stroke-width": 1 })), R(LEFT, 35, FULL, 2.5, "a"), R(LEFT + FULL - 1, 21, 2.5, 16.5, "a", { rx: 1 })],
    onde: () => times(19, (i) => { const h = 6 + Math.abs(Math.sin(i * 2.2) * 16); return R(LEFT + i * 4, 30 - h / 2, 2.4, h, on(LEFT + i * 4), { rx: 1.2 }); }),
    escalier: () => times(13, (i) => R(LEFT + i * 6, 38 - i * 1.5 - 3, 4, 3 + i * 1.5, on(LEFT + i * 6), { rx: .8 })),
    liquide: () => [R(LEFT, 22, WIDE, 16, "t", { rx: 8 }), P("M18 38a8 8 0 0 1-8-8q0-3 2-5 5-3 10 0t10 0 10 0 10 0 6-1V38z", "a"), P("M12 25q5 3 10 0t10 0 10 0 10 0 6 1", "I", { "stroke-width": 1, opacity: .5 })],
    trame: () => [R(LEFT, 22, WIDE, 16, "t", { rx: 3 }), R(LEFT, 22, 26, 16, "a", { rx: 3 }), ...times(9, (i) => times(4, (j) => C(37 + i * 4, 24 + j * 4, (1.9 - i * .19).toFixed(2), "a"))).flat()],
    chevrons: () => times(9, (i) => P(`M${LEFT + i * 8.4} 24h4.500l4 6-4 6h-4.500l4-6z`, on(LEFT + i * 8.4))),
    vu: () => times(13, (i) => R(LEFT + i * 6, 23, 4.4, 14, i < 9 ? (i < 6 ? "a" : "") : "t", { rx: 1, ...(i > 5 && i < 8 ? AMBER : i === 8 ? RED : {}) })),
    crayon: () => [P(`M${LEFT} 38.500h${WIDE}`, "S", { "stroke-width": 1.2 }), P(`M${LEFT} 35${times(20, (i) => `L${LEFT + 2.4 + i * 2.4} ${i % 2 ? 36 - (i * 7) % 3 : 23 + (i * 5) % 4}`).join("")}`, "A", { "stroke-width": 1.6 })],
  };

  // ---------- Le survol : la carte du milieu est sous la souris ----------
  const arrow = (x, y, k = 1) => P("M0 0v13l3.400-3 2.300 5 2.400-1.100-2.200-4.900H11z", "i E", { transform: `translate(${x} ${y}) scale(${k})`, "stroke-width": 1.2 });
  const card = (x, y, more, w = 24, h = 34) => G(more ?? {}, [R(x, y, w, h, "c L", { rx: 4 }), R(x + 4, y + 6, w * .5, 2.6, "s", { rx: 1.3 }), R(x + 4, y + 13, w - 8, 2.6, "r", { rx: 1.3 }), R(x + 4, y + 19, w - 11, 2.6, "r", { rx: 1.3 })]);
  const sides = (more) => [card(7, 13, more), card(65, 13, more)];
  const pointer = () => arrow(52, 34);
  const HOVERS = {
    "": () => [...sides(), card(36, 13), pointer()],
    lever: () => [...sides(), R(39, 44, 18, 4, "", { rx: 2, style: "fill: #000", opacity: .35 }), card(36, 7), pointer()],
    estompe: () => [...sides({ opacity: .28 }), card(36, 13), pointer()],
    trace: () => [...sides(), card(36, 13), P("M48 13h8a4 4 0 0 1 4 4v26a4 4 0 0 1-4 4H40a4 4 0 0 1-4-4V30", "A", { "stroke-width": 2 }), pointer()],
    attire: () => [...sides(), R(36, 13, 24, 34, "S", { rx: 4, "stroke-dasharray": "2 2.5", "stroke-width": 1 }), card(40, 17), pointer()],
    inclinaison: () => [...sides(), P("M39 9 60 14 57 48 35 44z", "c A", { "stroke-width": 1.6, "stroke-linejoin": "round" }), P("M42 17l9 2M40 25l15 3M40 31l12 2.500", "S", { "stroke-width": 2 }), pointer()],
    reflet: () => [...sides(), card(36, 13), P("M46 13.500h8L46 46.500h-8z", "i", { opacity: .3 }), pointer()],
    bord: () => [...sides(), card(36, 13), P("M46 47h10a4 4 0 0 0 4-4V28", "A", { "stroke-width": 2.4 }), P("M38 46q1 1 8 1M60 28v-7", "A", { "stroke-width": 1.4, opacity: .4 }), pointer()],
    encre: () => [...sides(), card(36, 13), P("M60 24v19a4 4 0 0 1-4 4H40q-1-6 3-9 2-9 9-10 3-5 8-4z", "a", { opacity: .55 }), pointer()],
  };

  // ---------- La souris ----------
  const MICE = {
    "": () => [arrow(42, 20, 1.5)],
    anneau: () => [C(48, 30, 3.4, "a"), C(44, 32, 13, "A", { "stroke-width": 1.6 })],
    trainee: () => [P("M8 46C22 58 30 30 42 36S54 22 60 21", "A", { "stroke-width": 3 }), arrow(60, 18, 1.4)],
    reticule: () => [P("M0 26h96M42 0v60", "A", { "stroke-width": 1 }), C(42, 26, 4, "A", { "stroke-width": 1.2 }), T(66, 40, "42, 26", "i mono", 9)],
    encre: () => [C(18, 42, 9, "a", { opacity: .35 }), C(31, 34, 6, "a", { opacity: .5 }), C(27, 46, 3, "a", { opacity: .5 }), C(45, 27, 8, "a", { opacity: .75 }), C(52, 35, 3, "a", { opacity: .8 }), arrow(58, 17, 1.4)],
    pixels: () => [...[[1, 5], [2, 5], [2, 4], [3, 4], [4, 3], [5, 3], [5, 2], [6, 2]].map(([x, y], i) => R(4 + x * 8, 3 + y * 8, 7, 7, "a", { rx: 1, ...fade(.2 + i * .11) })), arrow(60, 21, 1.4)],
    chiffres: () => [[20, 47, .35], [31, 37, .5], [42, 48, .6], [47, 30, .8], [56, 42, 1]].map(([x, y, o], i) => T(x, y, i % 2 ? "2" : "4", "a mono", 14, fade(o))).concat(arrow(60, 12, 1.4)),
    cercles: () => [...times(3, (i) => C(44, 24, 6 + i * 7, "A", { "stroke-width": 1.8 - i * .4, ...fade(1 - i * .28) })), arrow(44, 24, 1.4)],
    traits: () => [...times(9, (i) => { const a = i * Math.PI * 2 / 9 - 1.6; return P(`M${(44 + Math.cos(a) * 10).toFixed(1)} ${(25 + Math.sin(a) * 10).toFixed(1)}L${(44 + Math.cos(a) * 18).toFixed(1)} ${(25 + Math.sin(a) * 18).toFixed(1)}`, "A", { "stroke-width": 2.2 }); }), arrow(44, 25, 1.3)],
  };

  // ---------- La forme du pointeur ----------
  const pointerArt = (value) => {
    const { paths, turn } = globalThis.I42.fx.cursors?.[value]?.() ?? {};
    return paths ? [G({ transform: `translate(25.500 7.500) scale(1.41) rotate(${turn} 16 16)` }, paths.map((path) => svg("path", path)))] : [arrow(42, 20, 1.5)];
  };

  const SETS = { name: NAMES, bar: BARS, hover: HOVERS, mouse: MICE };
  B.art.cursor = pointerArt;
  // Les fichiers art-*.js chargés ensuite ajoutent les leurs : B.addArt("bg", { soie: () => [formes…] }).
  B.arts = {};
  B.addArt = (family, drawings) => { B.arts[family] = { ...B.arts[family], ...drawings }; };
  // La vignette d'un choix. Un choix sans dessin (ajouté plus tard) montre celle de « None ».
  B.fxArt = (family, value) => {
    let shapes = [];
    try { shapes = B.arts?.[family]?.[value]?.() ?? B.art[family]?.(value) ?? (SETS[family][value] ?? SETS[family][""])(); } catch { shapes = value ? [...B.fxArt(family, "").childNodes] : []; }
    return svg("svg", { class: "i42-art", viewBox: "0 0 96 60", "aria-hidden": "true" }, shapes);
  };
})();
