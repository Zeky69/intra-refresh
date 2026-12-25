// Autocollants, suite : les animaux, et le code à 42.
(() => {
  const { add, tools } = globalThis.I42.stickerArt;
  const { WHITE, INK, ACCENT, ON, GOLD, CORAL, BLUE, GREEN, SAND, path, line, circle, text, disc, oval, slab, die, lit, group, inside } = tools;
  const [CREAM, PINK, NIGHT, GREY] = ["#fbf1df", "#f49fb0", "#2b2f3a", "#c9ced2"];
  const [SHADE, SHINE] = ["rgb(0 0 0 / .18)", "rgb(255 255 255 / .7)"];
  const eye = (x, y, r = 4) => group([circle(x, y, r, INK), circle(x - r * 0.3, y - r * 0.35, r * 0.36, WHITE)]);
  const cheeks = (x1, x2, y, color = PINK) => group([path(oval(x1, y, 5, 3.2), color), path(oval(x2, y, 5, 3.2), color)]);

  // ---------- Animaux ----------
  const CAT = "M17 13q1-4 5-2l15 12q9-2 18 0l15-12q4-2 5 2 3 14 1 28 5 7 5 16c0 17-15 26-35 26S11 74 11 57q0-9 5-16-2-14 1-28z";
  const OWL = "M17 13q9 6 19 4 10-2 20 0 10 2 19-4 4 12 1 24 4 9 4 19 0 28-34 28T12 56q0-10 4-19-3-12 1-24z";
  const OCTOPUS = "M46 9c18 0 29 13 29 29 0 8-3 13-3 19 0 7 10 4 11 11 1 6-9 9-16 4-3 8-11 9-15 3-3 6-9 6-12 0-4 6-12 5-15-3-7 5-17 2-16-4 1-7 11-4 11-11 0-6-3-11-3-19C17 22 28 9 46 9z";
  const AXOLOTL = "M46 27c20 0 31 10 31 24S64 75 46 75 15 65 15 51s11-24 31-24z";
  const GILLS = "M20 38Q11 34 9 22M16 47Q8 46 5 38M16 57Q8 60 5 55M72 38Q81 34 83 22M76 47Q84 46 87 38M76 57Q84 60 87 55";
  const FOX = "M12 13q2-4 6-1l16 13q12-3 24 0l16-13q4-3 6 1 4 19-1 36L51 76q-5 5-10 0L13 49q-5-17-1-36z";
  const SCARF = "M25 59q21 8 42 0 7 7 5 15-2 6-7 5-19 9-38 0-5 1-7-5-2-8 5-15z";
  const BOW = "M46 76L30 68q-3 8 0 17zM46 76l16-8q3 8 0 17z";
  const WINGS = ["M42 38C30 34 22 22 28 14s20 2 20 22z", "M50 36c-2-16 8-28 18-24s6 20-10 26z"];
  const FROG = `M20 38a14 14 0 1122-14h8a14 14 0 1122 14q9 7 9 17c0 15-15 22-35 22S11 70 11 55q0-10 9-17z`;
  const WHALE = "M8 56c0-16 13-25 30-25 13 0 21 8 27 15 4-3 5-7 3-11-6-1-10-5-10-11 6-1 11 1 14 5 2-5 6-8 12-8 0 7-2 13-8 15 5 24-10 41-36 41C22 77 8 71 8 56z";
  add("Animals", {
    cat: ["Unimpressed cat", [
      die(CAT), lit(CAT, NIGHT), path("M22 18l10 9-11 8q-1-9 1-17zM70 18l-10 9 11 8q1-9-1-17z", PINK),
      inside("M18 46l28 1 28-1v18H18z", [circle(31, 49, 10.500, ACCENT), circle(61, 49, 10.500, ACCENT), path(`${oval(31, 50, 3, 8)}${oval(61, 50, 3, 8)}`, INK), circle(27.500, 51.500, 2, WHITE), circle(57.500, 51.500, 2, WHITE)]),
      line("M20 46l22 1M72 46l-22 1", INK, 3.4),
      path("M42 61h8q1 0 0 2l-3 3q-1 1-2 0l-3-3q-1-2 0-2z", PINK), line("M46 66v3M38 74q8-7 16 0", PINK, 2.6), line("M23 62l-9-2M23 67l-8 1M69 62l9-2M69 67l8 1", "rgb(255 255 255 / .75)", 2),
    ]],
    owl: ["Night owl", [
      die(OWL), lit(OWL, "#8b6249"), path("M12 52q-1 22 14 30 3-18-4-32zM80 52q1 22-14 30-3-18 4-32z", "#6b4836"),
      path("M46 50c14 0 19 10 17 32q-17 4-34 0c-2-22 3-32 17-32z", CREAM), line("M36 64q3 4 6 0M50 64q3 4 6 0M43 72q3 4 6 0M32 74q2 3 4 0M56 74q2 3 4 0", SAND, 2.6),
      circle(31, 38, 14.500, ACCENT), circle(61, 38, 14.500, ACCENT), line("M44 35q2-2 4 0", ACCENT, 4.5), circle(31, 38, 11, WHITE), circle(61, 38, 11, WHITE), eye(33, 39, 7), eye(59, 39, 7),
      path("M42 46q4-4 8 0l-3 8q-1 2-2 0z", GOLD), line("M36 83v2M41 83v2M51 83v2M56 83v2", GOLD, 4),
    ]],
    octopus: ["Octopus", [
      die(OCTOPUS), lit(OCTOPUS, ACCENT), line("M27 58q-1 6-6 9M39 62q0 7-5 9M53 62q0 7 5 9M65 58q1 6 6 9", SHADE, 3.5),
      path(`${oval(33, 20, 5, 3.5)}${oval(43, 15.500, 3, 2)}${oval(60, 22, 3, 2.200)}`, "rgb(255 255 255 / .5)"),
      circle(34, 42, 9.500, WHITE), circle(58, 42, 9.500, WHITE), eye(36, 43, 5.5), eye(56, 43, 5.5), cheeks(25, 67, 54, "rgb(255 120 140 / .75)"), line("M41 54q5 5 10 0", INK, 3),
    ]],
    axolotl: ["Axolotl", [
      die(AXOLOTL), line(GILLS, WHITE, 16), line(GILLS, ACCENT, 7), line(GILLS, "rgb(255 255 255 / .45)", 2),
      lit(AXOLOTL, "#f8b4c4"), eye(28, 50, 4.6), eye(64, 50, 4.6), cheeks(24, 68, 60, "#ef7f97"), line("M36 56q10 9 20 0", INK, 3.2),
      circle(40, 34, 1.8, "#ef8fa5"), circle(47, 37, 1.8, "#ef8fa5"), circle(53, 33, 1.8, "#ef8fa5"),
    ]],
    fox: ["Sly fox", [
      die(FOX, SCARF), lit(SCARF, ACCENT), line("M29 74q17 9 34 0", "rgb(255 255 255 / .4)", 3), lit(FOX, "#ee8544"),
      path("M17 18l12 11-13 9q-2-10 1-20zM75 18L63 29l13 9q2-10-1-20z", NIGHT), path("M13 49q18-3 26 9 3 5 7 5t7-5q8-12 26-9L51 76q-5 5-10 0z", CREAM),
      line("M25 47q6-6 12 1M67 47q-6-6-12 1", INK, 4), path(oval(46, 70, 5.500, 4.200), INK), circle(44.500, 68.500, 1.300, WHITE),
    ]],
    bee: ["Busy bee", [
      die(...WINGS, oval(46, 56, 31, 22), "M24 38L16 25M33 34l-4-12", disc(15, 24, 3), disc(28.500, 21, 3), "M75 50l10 6-10 6z"), ...WINGS.map((d) => group([path(d, ACCENT), path(d, "rgb(255 255 255 / .45)")])), line("M36 20q-3 3 4 11M64 17q4 5-6 13", SHINE, 3),
      line("M24 38L16 25M33 34l-4-12", INK, 3.5), circle(15, 24, 3.8, INK), circle(28.500, 21, 3.8, INK), path("M75 50l10 6-10 6z", INK),
      lit(oval(46, 56, 31, 22), GOLD), inside(oval(46, 56, 31, 22), [line("M44 30q9 26 0 52M59 30q9 26 0 52M74 30q7 26 0 52", INK, 7.5), path(oval(46, 80, 34, 12), SHADE)]),
      eye(25, 52, 4.4), cheeks(27, 27, 62, CORAL), line("M31 60q4 4 8 0", INK, 2.8),
    ]],
    frog: ["Classy frog", [
      die(FROG, BOW), lit(FROG, "#6fbf6a"), circle(28, 26, 9.5, WHITE), circle(64, 26, 9.5, WHITE), eye(30, 27, 6), eye(62, 27, 6), path("M17 24a11 11 0 0122 0z", "#4f9a55"),
      circle(64, 26, 11, "none", { stroke: GOLD, "stroke-width": 3 }), line("M74 31q5 14 1 27", GOLD, 2), cheeks(22, 70, 56, "#f0a08c"), line("M26 52q20 16 40 0", INK, 3.6), circle(43, 45, 1.3, INK), circle(49, 45, 1.3, INK),
      lit(BOW, ACCENT), circle(46, 76.500, 4.5, ACCENT), circle(46, 76.500, 4.5, SHADE),
    ]],
    whale: ["Little whale", [
      die(WHALE, "M34 30V18M22 14q9-6 12 6 3-12 12-6"), line("M34 28V20M22 16q9-6 12 5 3-11 12-5", ACCENT, 5.5), lit(WHALE, "#5b8fd6"),
      inside(WHALE, [path("M4 60q22 9 46 2 16-5 26-2v24H4z", "#dcebfb"), line("M20 67v12M30 69v12M40 68v12M50 65v12", "rgb(60 100 160 / .3)", 2.5)]),
      eye(24, 52, 4.4), cheeks(17, 17, 59), line("M30 58q5 3 9-1", INK, 3), path("M50 58q10-2 14 8-10 4-16-1z", "#3f70b5"),
    ]],
  });

  // ---------- Code et 42 ----------
  const SCREEN = slab(6, 19, 80, 54, 11);
  const HAND = slab(8, 12, 46, 26, 8);
  const FLOPPY = "M16 9h50l17 17v50q0 7-7 7H16q-7 0-7-7V16q0-7 7-7z";
  const SHEET = "M22 7h34l18 18v53q0 7-7 7H22q-7 0-7-7V14q0-7 7-7z";
  const SEAL = Array.from({ length: 16 }, (_, i) => [i, 46 + 39 * Math.cos((i * Math.PI) / 8), 46 + 39 * Math.sin((i * Math.PI) / 8)]).map(([i, x, y]) => `${i ? "" : `M${x} ${y}`}${i ? `A8.500 8.500 0 01${x.toFixed(1)} ${y.toFixed(1)}` : ""}`).join("") + "A8.500 8.500 0 0185 46z";
  const COG = Array.from({ length: 8 }, (_, i) => `M66 68L${(66 + 14 * Math.cos((i * Math.PI) / 4)).toFixed(1)} ${(68 + 14 * Math.sin((i * Math.PI) / 4)).toFixed(1)}`).join("");
  const keys = (y, xs, w = 9) => xs.map((x) => slab(x, y, w, 9, 2.5)).join("");
  add("Code and 42", {
    compile: ["Compiling", [
      die(SCREEN), lit(SCREEN, INK), text("compiling", 46, 40, 13, WHITE), path(slab(14, 49, 64, 13, 6.5), "#454a52"), lit(slab(14, 49, 58, 13, 6.5), ACCENT),
      inside(slab(14, 49, 58, 13, 6.5), [line("M20 66l12-20M34 66l12-20M48 66l12-20M62 66l12-20", "rgb(255 255 255 / .28)", 5)]),
    ]],
    git: ["Git branch", [
      line("M28 18v56M28 58q32 0 34-24", WHITE, 19), die(disc(28, 18, 10), disc(28, 46, 10), disc(28, 74, 10), disc(63, 26, 11)),
      line("M28 62q34 0 35-32", ACCENT, 7), line("M28 18v56", INK, 7), ...[[28, 18], [28, 46], [28, 74]].map(([x, y]) => group([lit(disc(x, y, 9.5), INK), circle(x, y, 4, WHITE)])), lit(disc(63, 26, 11.500), ACCENT), circle(63, 26, 5, ON),
    ]],
    works: ["Works on my machine", [
      die(SEAL), lit(SEAL, ACCENT),
      path(slab(29, 13, 34, 24, 4), INK), path(slab(32.500, 16.500, 27, 17, 2), WHITE), line("M39 25l5 5 9-9", GREEN, 4.500), path("M24 37h44l-3 5H27z", "#eef1f3"),
      lit("M3 46h86l-5 13.500 5 13.500H3l5-13.500z", INK), text("it works", 46, 58.500, 14, WHITE), text("on my machine", 46, 68.500, 8.8, "oklch(from var(--i-accent) max(l, .8) c h)"),
    ]],
    pointer: ["Pointer", [
      die(HAND, slab(46, 48, 38, 34, 8)), line("M22 38v14q0 13 13 13h8", WHITE, 15), line("M22 36v16q0 13 13 13h6M35 57l8 8-8 8", CORAL, 5),
      lit(HAND, INK), text("*ptr", 31, 30, 14.5, WHITE), lit(slab(46, 48, 38, 34, 8), ACCENT), path(slab(51, 53, 28, 24, 5), "rgb(255 255 255 / .2)"), text("42", 65, 71.500, 19, ON, { "font-family": "inherit", "font-weight": 800 }),
    ]],
    keyboard: ["Loud keyboard", [
      die(slab(5, 26, 82, 48, 9), "M46 26q0-10 9-10t9-8"), line("M46 28q0-11 9-12t9-9", INK, 4.5), lit(slab(5, 26, 82, 48, 9), INK), path(slab(5, 66, 82, 8, 4), "rgb(0 0 0 / .4)"),
      path([keys(34, [11, 23, 35, 47, 59, 71]), keys(46.500, [11, 23, 35, 47, 59, 71]), slab(24.500, 59, 34, 8, 2.5)].join(""), "#8d949b", { transform: "translate(0 1.800)" }),
      path([keys(33, [11, 23, 35, 47, 59]), keys(45.500, [23, 35, 47, 59, 71]), slab(24.500, 58, 34, 8, 2.5)].join(""), "#f1f3f5"), path([keys(33, [71], 10), keys(45.500, [11]), slab(11, 58, 10, 8, 2.5), slab(62, 58, 19, 8, 2.5)].join(""), ACCENT),
    ]],
    floppy: ["Floppy disk", [
      die(FLOPPY), lit(FLOPPY, ACCENT), path(slab(25, 9, 34, 25, 3), GREY), path(slab(25, 9, 34, 8, 3), "rgb(255 255 255 / .4)"), path(slab(45, 13, 9, 17, 2), NIGHT),
      path(slab(18, 44, 56, 39, 4), "#f6f7f8"), path("M18 44h56v7H18z", CORAL), text("save me", 46, 64, 11.5, INK), line("M26 73h40", GREY, 3), path(slab(12, 74, 4, 5, 1), "rgb(0 0 0 / .4)"),
    ]],
    makefile: ["Makefile", [
      die(SHEET, disc(66, 68, 16)), lit(SHEET, "#eef1f4"), path("M56 7l18 18H61q-5 0-5-5z", "#b9c0c7"), text("all:", 32, 28, 12, INK), line("M31 38h30M31 47h22M23 58h12M31 67h14M31 76h10", "#a4acb5", 4), line("M23 38h1M23 47h1", CORAL, 4),
      line(COG, INK, 7), circle(66, 68, 12, INK), lit(disc(66, 68, 9.500), ACCENT), circle(66, 68, 4, ON),
    ]],
    malloc: ["Malloc", [
      die("M13 44h66v34q0 5-5 5H18q-5 0-5-5z", "M13 44L4 54l8 5zM79 44l9 10-8 5z", slab(24, 12, 17, 17, 4), slab(48, 7, 17, 17, 4), slab(37, 29, 17, 17, 4)), path("M16 44l8-9h44l8 9z", "#7d5231"),
      group([lit(slab(24, 13, 17, 17, 4), ACCENT)], { transform: "rotate(-14 32 21)" }), group([lit(slab(48, 8, 17, 17, 4), GOLD)], { transform: "rotate(12 56 16)" }), lit(slab(38, 28, 17, 22, 4), CORAL),
      text("0", 32.500, 26, 12, ON, { transform: "rotate(-14 32 21)" }), text("1", 56.500, 21, 12, INK, { transform: "rotate(12 56 16)" }), text("0", 46.500, 41, 12, WHITE),
      lit("M13 44h66v34q0 5-5 5H18q-5 0-5-5z", SAND), path("M13 44L4 54q-1 2 1 3l7 3 5-16zM79 44l9 10q1 2-1 3l-7 3-5-16z", "#ddA270"), path("M13 44h66v4H13z", SHADE), text("malloc", 46, 70, 14.5, "#4c2f19"),
    ]],
  });
})();
