// Autocollants, suite : les objets, la nature et le ciel, les humeurs, la nourriture.
(() => {
  const { add, tools } = globalThis.I42.stickerArt;
  const { WHITE, INK, ACCENT, ON, GOLD, CORAL, BLUE, GREEN, SAND, path, line, circle, text, disc, oval, slab, die, lit, group, inside } = tools;
  const [CREAM, PINK, NIGHT, GREY, VIOLET] = ["#fbf1df", "#f49fb0", "#2b2f3a", "#c9ced2", "#6f62c4"];
  const [SHADE, SHINE] = ["rgb(0 0 0 / .18)", "rgb(255 255 255 / .7)"];
  const eye = (x, y, r = 4) => group([circle(x, y, r, INK), circle(x - r * 0.3, y - r * 0.35, r * 0.36, WHITE)]);
  const cheeks = (x1, x2, y, color = PINK) => group([path(oval(x1, y, 5, 3.2), color), path(oval(x2, y, 5, 3.2), color)]);
  const spark = (x, y, r) => `M${x} ${y - r}q${r * 0.18} ${r * 0.82} ${r} ${r}-${r * 0.82} ${r * 0.18}-${r} ${r}-${r * 0.18}-${r * 0.82}-${r}-${r} ${r * 0.82}-${r * 0.18} ${r}-${r}z`;
  const around = (count, shape, x = 46, y = 46) => Array.from({ length: count }, (_, i) => group(shape, { transform: `rotate(${(i * 360) / count} ${x} ${y})` }));

  // ---------- Objets ----------
  const PAD = "M27 25h38c12 0 18 12 20 30 2 15-3 20-9 20-8 0-10-8-15-14H31c-5 6-7 14-15 14-6 0-11-5-9-20 2-18 8-30 20-30z";
  const CAMERA = "M16 26h11l5-9q1-2 4-2h20q3 0 4 2l5 9h11q9 0 9 9v32q0 9-9 9H16q-9 0-9-9V35q0-9 9-9z";
  const PACK = "M46 14c18 0 27 9 27 25v36q0 9-9 9H28q-9 0-9-9V39c0-16 9-25 27-25z";
  const BULB = "M46 8c17 0 28 12 28 27 0 14-11 18-13 30H31c-2-12-13-16-13-30C18 20 29 8 46 8z";
  const LAMP = "M36 14h20l9 46H27z";
  const BASE = "M27 60h38l-7 12 8 14H26l8-14z";
  const BALL = disc(46, 52, 32);
  add("Things", {
    gamepad: ["Game controller", [
      die(PAD), lit(PAD, ACCENT), path("M14 71q-5-6-3-19 2-12 6-18-3 17 5 34-3 5-8 3z", SHADE), path("M24 35h8v7h7v8h-7v7h-8v-7h-7v-8h7z", INK), line("M42 35h8", ON, 4),
      circle(65, 45.500, 15, INK), circle(65, 37, 4.5, GOLD), circle(65, 54, 4.5, GREEN), circle(56.500, 45.500, 4.5, BLUE), circle(73.500, 45.500, 4.5, CORAL), line("M28 29h34", "rgb(255 255 255 / .45)", 3),
    ]],
    camera: ["Camera", [
      die(CAMERA, slab(14, 20, 12, 10, 3)), path(slab(14, 20, 12, 10, 3), CORAL), lit(CAMERA, "#eef0f2"), inside(CAMERA, [path("M0 40h92v22H0z", ACCENT)]), path(slab(67, 31, 11, 6, 2), GOLD),
      circle(46, 49, 22, WHITE), lit(disc(46, 49, 20), INK), circle(46, 49, 13, "#39465f"), circle(46, 49, 7.5, "#141a26"), path("M36 45a12 12 0 0110-8v5a8 8 0 00-6 4z", BLUE), circle(52, 55, 2.4, SHINE), path(slab(38, 19, 16, 6, 2), NIGHT),
    ]],
    cassette: ["Mixtape", [
      die(slab(6, 18, 80, 56, 8)), lit(slab(6, 18, 80, 56, 8), NIGHT), path(slab(13, 25, 66, 36, 5), CREAM), path("M13 41h66v15q0 5-5 5H18q-5 0-5-5z", ACCENT), line("M19 32h38", "#b9ab90", 2.5), text("42", 69, 37, 10.5, INK),
      path(slab(23, 40, 46, 17, 8.5), INK), path(slab(38, 43, 16, 11, 2), "#5a4636"), ...[31.500, 60.500].flatMap((x) => [circle(x, 48.500, 6.5, WHITE), ...around(3, [path(`M${x - 1.2} 42h2.400v13h-2.400z`, INK)], x, 48.500), circle(x, 48.500, 2.2, WHITE)]),
      path("M24 74l3-9h38l3 9z", "#4b5160"), circle(34, 70, 1.8, INK), circle(58, 70, 1.8, INK), circle(12, 68, 1.6, GREY), circle(80, 68, 1.6, GREY),
    ]],
    skate: ["Skateboard", [group([die(slab(32, 2, 28, 88, 14), "M27 20h38M27 72h38")], { transform: "rotate(38 46 46)" }), group([
      ...[20, 72].map((y) => group([path(`${slab(24, y - 6, 9, 12, 3)}${slab(59, y - 6, 9, 12, 3)}`, GOLD), path(`${slab(24, y + 1, 9, 5, 2.5)}${slab(59, y + 1, 9, 5, 2.5)}`, SHADE)])),
      lit(slab(32, 2, 28, 88, 14), ACCENT), inside(slab(32, 2, 28, 88, 14), [line("M28 48l36-16M28 58l36-16", "rgb(255 255 255 / .85)", 4.5)]), path("M50 33L39 48h6l-3 12 12-16h-7z", INK),
      ...[20, 72].map((y) => group([path(slab(37, y - 5, 18, 10, 3), GREY), path(slab(30, y - 2, 32, 4, 2), "#9aa2a9"), circle(41, y, 1.4, INK), circle(51, y, 1.4, INK)])),
    ], { transform: "rotate(38 46 46)" })]],
    backpack: ["Backpack", [
      line("M36 17q0-9 10-9t10 9", WHITE, 14), die(PACK, slab(12, 48, 68, 26, 7)), line("M36 17q0-9 10-9t10 9", INK, 5), path(slab(12, 48, 68, 26, 7), NIGHT), lit(PACK, ACCENT),
      line("M29 40q0-15 17-15t17 15", ON, 2.5, { opacity: 0.55 }), line("M63 40v7", GOLD, 4), lit(slab(26, 49, 40, 27, 7), ACCENT), path(slab(26, 49, 40, 27, 7), "rgb(0 0 0 / .16)"), line("M31 57h30", GOLD, 3), line("M55 57v7", GOLD, 3.5),
      lit(disc(37, 67, 5.500), CORAL), circle(35.500, 66, 1, INK), circle(38.500, 66, 1, INK), line("M35 69q2 1.500 4 0", INK, 1.4),
    ]],
    disco: ["Disco ball", [
      line("M46 6v16", WHITE, 12), die(BALL, spark(78, 18, 9), spark(12, 26, 6)), line("M46 4v16", INK, 3), path(slab(40, 15, 12, 8, 2.5), GREY), path(BALL, "#aab4c2"),
      inside(BALL, [
        path("M14 30h15v11H14zM46 30h13v11H46zM29 41h17v11H29zM70 41h12v11H70zM14 52h11v11H14zM46 52h19v11H46zM29 63h17v11H29zM65 63h14v11H65z", ACCENT),
        path("M29 30h17v11H29zM59 41h11v11H59zM25 52h12v11H25zM46 63h12v11H46z", WHITE), path("M59 30h13v11H59zM14 41h11v11H14zM65 52h11v11H65zM46 20h13v10H46z", PINK), path("M37 52h9v11h-9zM29 74h17v11H29z", VIOLET),
        line("M14 30h64M14 41h64M14 52h64M14 63h64M14 74h64M46 20v64M46 20C30 30 30 74 46 84M46 20c16 10 16 54 0 64M46 20C12 34 12 70 46 84M46 20c34 14 34 50 0 64", "#4d5766", 1.8),
      ]), path(BALL, "@sheen"), path(`${spark(78, 18, 9)}${spark(12, 26, 6)}`, GOLD), path(spark(35, 38, 8), WHITE),
    ]],
    bulb: ["Bright idea", [
      die(BULB, slab(32, 63, 28, 22, 8)), lit(BULB, "#ffd966"), path("M46 14c12 0 22 8 22 20 0 9-6 13-9 20 1-22-8-34-25-36q5-4 12-4z", "rgb(255 255 255 / .35)"), line("M39 64V46l-5-7M53 64V46l5-7M39 46h14", "#d9822b", 3.4), circle(34, 38, 2.6, "#d9822b"), circle(58, 38, 2.6, "#d9822b"),
      path("M46 34.500c-3-6-11-3-9 3 1 4 6 6 9 9 3-3 8-5 9-9 2-6-6-9-9-3z", ACCENT), lit(slab(32, 63, 28, 16, 4), GREY), line("M33 69h26M33 75h26", "#8b939a", 2.6), path("M38 79h16q-1 6-8 6t-8-6z", INK),
    ]],
    lava: ["Lava lamp", [
      die(LAMP, BASE, slab(36, 6, 20, 12, 4)), lit(LAMP, "#2a2145"), inside(LAMP, [path("M20 62V54q8-7 14-2 5 5 12 1 8-6 14 0 6 3 10 1v10z", ACCENT), path(`${oval(43, 39, 6.500, 8.500)}${oval(52, 25, 4.500, 5.500)}${disc(42, 21, 2.600)}${disc(55, 44, 2.800)}`, ACCENT), path(LAMP, "@sheen")]),
      line("M41 20l-6 34", "rgb(255 255 255 / .35)", 2.6), circle(41, 35, 2, SHINE), circle(51, 23, 1.4, SHINE), lit("M38 6h16l2 9H36z", GOLD), lit(BASE, GOLD), path("M34 72h24l1.500 2.500h-27z", SHADE),
    ]],
  });

  // ---------- Nature et ciel ----------
  const CAP = "M46 10c22 0 36 15 37 31 1 9-14 13-37 13S8 50 9 41c1-16 15-31 37-31z";
  const STEM = "M33 48h26q-1 12 4 24c3 8-7 11-17 11s-20-3-17-11q5-12 4-24z";
  const CACTUS = "M46 9q11 0 11 12v23h5q4 0 4-4v-6q0-5 5-5t5 5v8q0 12-12 12h-7v12H35V48h-7q-12 0-12-12v-6q0-5 5-5t5 5v4q0 4 4 4h5V21q0-12 11-12z";
  const TUB = "M27 61h38l-4 20q-1 4-5 4H36q-4 0-5-4z";
  const CLOUD = "M27 62q-18 0-18-16 0-14 15-15Q28 14 45 14q17 0 20 15 18 0 18 17 0 16-17 16z";
  const PUFF = (x, y) => `M${x} ${y}q-9 0-9-8t9-8q2-8 10-8t10 8q8 0 8 8t-8 8z`;
  const ARC = "M14 68V54a32 32 0 0164 0v14";
  const RING = "M20 55C6 66 3 74 8 76c9 4 34-8 53-23S89 21 84 16c-4-4-13 0-24 8";
  const COMET = "M29 42L82 8 51 63q-8 22-26 20T8 62q1-14 21-20z";
  const SEA = disc(46, 46, 38);
  add("Nature and sky", {
    mushroom: ["Mushroom", [
      die(CAP, STEM), lit(STEM, CREAM), path("M33 53h26l1 5q-14 5-28 0z", SHADE), lit(CAP, ACCENT), inside(CAP, [path(`${disc(30, 27, 8)}${disc(56, 21, 6)}${disc(72, 38, 7)}${disc(48, 40, 5.500)}${disc(14, 42, 5.500)}`, CREAM)]),
      eye(39, 66, 3.4), eye(53, 66, 3.4), cheeks(34, 58, 72), line("M43 71q3 3 6 0", INK, 2.6),
    ]],
    cactus: ["Cactus", [
      die(CACTUS, TUB, disc(46, 11, 6)), lit(CACTUS, GREEN), line("M41 20v6M51 28v6M41 44v5M51 50v4M21 33v4M71 38v4", "#dff3dc", 2.4), eye(41, 35, 2.8), eye(51, 35, 2.8), line("M44 40q2 2 4 0", INK, 2.2),
      ...around(5, [circle(46, 6, 3.6, PINK)], 46, 11), circle(46, 11, 2.8, GOLD), lit(TUB, ACCENT), lit(slab(24, 58, 44, 9, 3.5), ACCENT), path("M29 67h34l-.5 3h-33z", SHADE),
    ]],
    flower: ["Flower", [
      ["g", { fill: WHITE, stroke: WHITE, "stroke-width": 9 }, around(8, [["path", { d: oval(46, 21, 9.5, 15) }]])], ...around(8, [path(oval(46, 21, 9.5, 15), ACCENT), path("M46 14v14", "none", { stroke: "rgb(255 255 255 / .4)", "stroke-width": 3, "stroke-linecap": "round" })]),
      ...around(8, [line("M55.500 25q0 6-4 10", SHADE, 1.8)]), circle(46, 46, 17.5, SHADE), lit(disc(46, 46, 16), GOLD), eye(40, 44, 3), eye(52, 44, 3), cheeks(35.500, 56.500, 50, CORAL), line("M42 50q4 4 8 0", INK, 2.6),
    ]],
    rainbow: ["Rainbow", [
      line(ARC, WHITE, 33), die(PUFF(12, 78), PUFF(62, 78)), ...[[CORAL, 36], [GOLD, 30.5], [GREEN, 25], [BLUE, 19.5], [ACCENT, 14]].map(([color, r]) => path(`M${46 - r} 70V52a${r} ${r} 0 01${2 * r} 0v18`, "none", { stroke: color, "stroke-width": 6 })),
      path("M12 48a34 34 0 0118-27", "none", { stroke: "rgb(255 255 255 / .4)", "stroke-width": 3, "stroke-linecap": "round" }), lit(PUFF(12, 78), "#e9eef7"), lit(PUFF(62, 78), "#e9eef7"),
      circle(18, 69, 1.8, INK), circle(27, 69, 1.8, INK), line("M20.500 72q2 2 4 0", INK, 1.8),
    ]],
    planet: ["Ringed planet", [
      die(disc(46, 46, 27), RING, spark(16, 20, 6), spark(76, 72, 6)), line(RING, "#c78f2e", 7), lit(disc(46, 46, 27), ACCENT), inside(disc(46, 46, 27), [line("M14 46q30 6 60-22M20 62q32 2 58-24M34 74q24-2 42-20", "rgb(255 255 255 / .28)", 5), circle(36, 34, 5, SHADE), circle(52, 62, 4, SHADE)]),
      line("M20 55C6 66 3 74 8 76c9 4 34-8 53-23 14-11 24-24 24-32", GOLD, 6), path(`${spark(16, 20, 6)}${spark(76, 72, 6)}`, GOLD),
    ]],
    comet: ["Comet", [
      die(COMET, "M20 38L52 14M58 66l22-28"), line("M20 38L52 14", GOLD, 5), line("M60 64l20-27", CORAL, 5), lit(COMET, ACCENT), path("M36 50L82 8 44 62z", "rgb(255 255 255 / .5)"), lit(disc(28, 62, 19), "#ffe08a"),
      eye(23, 60, 3.4), eye(35, 60, 3.4), cheeks(19, 39, 66, CORAL), line("M26 65q3 3.500 6 0", INK, 2.6),
    ]],
    cloud: ["Rain cloud", [
      die(CLOUD, "M26 72l-3 9M46 72l-3 9M66 72l-3 9"), line("M27 71l-3 9M47 71l-3 9M67 71l-3 9", ACCENT, 6), lit(CLOUD, "#dfe7f3"), line("M29 30q3-10 14-10", WHITE, 4),
      line("M32 43q4 4 8 0M52 43q4 4 8 0", INK, 3), cheeks(28, 64, 50), path("M43 50h6q0 5-3 5t-3-5z", INK),
    ]],
    wave: ["Big wave", [
      die(SEA), path(SEA, "#ffe2b8"), circle(66, 28, 10, CORAL), inside(SEA, [
        path("M4 60C6 28 26 14 44 18c13 3 18 14 13 23-3-7-12-9-17-3-7 9 2 24 22 24 12 0 20-4 26-9v35H4z", ACCENT), path("M4 74c8-22 14-34 26-40-7 18 2 36 28 38 14 1 24-4 30-8v24H4z", "rgb(0 0 0 / .2)"),
        line("M10 48C16 26 32 18 44 21c9 2 13 9 13 16M57 38q-5-7-12-5M57 38q3-1 4-5M47 19q6-1 9 3", WHITE, 4.5), line("M50 71q14 3 34-6M22 80q26 6 52-2", "rgb(255 255 255 / .6)", 3), circle(64, 42, 2.2, WHITE), circle(60, 48, 1.7, WHITE), circle(68, 49, 1.5, WHITE),
      ]), path(SEA, "@sheen"),
    ]],
  });

  // ---------- Humeurs ----------
  const FACE = disc(46, 48, 35);
  const BOLT = "M54 7L18 50q-2 3 2 3h19l-8 29q-1 5 3 1l38-44q2-3-2-3H51l8-26q1-6-5-3z";
  const RAYS = "M71 14l7-6M78 24l7-2M16 66l-8 5M22 77l-5 6";
  const SKULL = "M46 9c22 0 35 14 35 32 0 11-5 18-12 22v11q0 8-8 8H31q-8 0-8-8V63c-7-4-12-11-12-22C11 23 24 9 46 9z";
  const GEM = "M24 16h44l18 22-40 43L6 38z";
  const CUPS = "M26 13h40v20c0 16-8 25-20 25S26 49 26 33z";
  const EARS = "M27 20H13q0 22 16 25M65 20h14q0 22-16 25";
  const FOOT = "M42 55h8v12h8q4 0 4 4v3H30v-3q0-4 4-4h8z";
  const FLAME = "M50 7c4 14 25 25 25 48 0 17-13 28-29 28S17 72 17 55c0-11 6-17 10-25 3 3 5 6 6 10C44 32 48 20 50 7z";
  const GHOST = "M46 9c18 0 29 13 29 30v41q0 5-4 2l-7-6-7 7q-2 2-4 0l-7-7-7 7q-2 2-4 0l-7-7-7 6q-4 3-4-2V39C17 22 28 9 46 9z";
  const NIGHTCAP = "M14 36C18 14 40 2 60 10c14 6 22 18 24 34q-8-8-13-8-30-12-57 0z";
  const HALO = oval(46, 24, 33, 12);
  const swirl = (x, y) => `M${x} ${y}q2-3 4 0t-3 5q-7 1-7-6t8-8q9 1 9 9`;
  add("Moods", {
    laugh: ["Crying laughing", [
      die(FACE), lit(FACE, ACCENT), line("M22 40q7-9 14 0M56 40q7-9 14 0", INK, 5), path("M24 51h44q2 0 2 2c-1 14-11 22-24 22S23 67 22 53q0-2 2-2z", INK), path("M27 51h38l-1 6H28z", WHITE), inside("M24 51h44c0 16-10 24-22 24S24 67 24 51z", [path(oval(46, 76, 15, 10), CORAL)]),
      path("M20 44C8 48 4 60 12 63s13-8 8-19zM72 44c12 4 16 16 8 19s-13-8-8-19z", BLUE), line("M12 55q-1 2 1 4M81 54q1 3-1 5", WHITE, 2.4),
    ]],
    cool: ["Too cool", [
      die(FACE, "M7 34h78v10H7z"), lit(FACE, GOLD), path("M8 33h76q3 0 3 4l-3 3q-1 17-17 17-14 0-17-14h-8q-3 14-17 14Q9 57 8 40l-3-3q0-4 3-4z", INK),
      path("M14 38h22l-8 15q-13-1-14-15zM56 38h22q-1 7-5 11l-9 4q-7-4-8-15z", ACCENT), path("M20 38h7l-7 11q-3-2-4-5zM62 38h7l-8 11-4-5z", "rgb(255 255 255 / .6)"), line("M36 68q14 6 23-5", INK, 4.6), cheeks(20, 20, 64, CORAL),
    ]],
    sleepy: ["Sleepy", [
      die(disc(44, 51, 32), NIGHTCAP, disc(83, 49, 6)), lit(disc(44, 51, 32), "#a9b8ee"), line("M22 52q6 5 12 0M50 52q6 5 12 0", INK, 4.4), cheeks(20, 65, 61), path(oval(43, 66, 5, 6), INK), path(oval(43, 69, 3, 2.500), CORAL),
      lit(NIGHTCAP, ACCENT), path("M28 14q4 6 4 15l10-1q0-11-5-18zM54 8q7 8 9 21l9 4Q71 18 62 11z", "rgb(255 255 255 / .35)"), line("M15 37q28-13 57 0", WHITE, 7), lit(disc(83, 49, 6.500), WHITE), text("z", 74, 78, 17, NIGHT, { stroke: WHITE, "stroke-width": 7, "paint-order": "stroke", "stroke-linejoin": "round" }),
    ]],
    dizzy: ["Brain fried", [
      die(disc(46, 54, 31), HALO, spark(14, 24, 9), spark(46, 11, 9), spark(78, 24, 9)), path(HALO, "none", { stroke: ACCENT, "stroke-width": 4.5 }), lit(disc(46, 54, 31), "#f2a2ad"), line("M18 30q28 14 56 0", ACCENT, 4.5),
      line(swirl(31, 50), INK, 3.2), line(swirl(60, 50), INK, 3.2), path("M52 71.500h11v6q0 6-5.500 6t-5.500-6z", CORAL), line("M57.500 73v5", SHADE, 2), line("M29 71q4.500-6 9 0t9 0 9 0 8 0", INK, 4), cheeks(21, 71, 62, "#e57f8f"),
      path(`${spark(14, 24, 9)}${spark(46, 11, 9)}${spark(78, 24, 9)}`, GOLD),
    ]],
    bolt: ["Lightning", [die(BOLT, RAYS), lit(BOLT, ACCENT), path("M54 7L18 50q-2 3 2 3h6L58 10q0-6-4-3z", "rgb(255 255 255 / .38)"), path("M72 39L34 83q-3 2-3-1l33-43z", SHADE), line(RAYS, GOLD, 5)]],
    skull: ["Sweet skull", [
      die(SKULL), lit(SKULL, "#f1ede4"), ...[29, 63].map((x) => path(`M${x} 38c-4-8-14-4-11 5 2 6 7 8 11 12 4-4 9-6 11-12 3-9-7-13-11-5z`, INK)), ...[29, 63].map((x) => path(`M${x} 41c-3-5-9-2-7 3 1 4 5 5 7 8 2-3 6-4 7-8 2-5-4-8-7-3z`, ACCENT)),
      path("M46 53l5 8q0 2-2 2h-6q-2 0-2-2z", INK), line("M37 71v10M46 71v10M55 71v10", INK, 3), cheeks(21, 71, 58.500), line("M24 23q6-6 14-7", WHITE, 4.5),
    ]],
    gem: ["Gem", [
      die(GEM, spark(72, 20, 10)), path(GEM, ACCENT), path("M24 16L6 38h20zM68 16l18 22H66z", "rgb(255 255 255 / .25)"), path("M24 16h22L26 38zM68 16H46l20 22z", "rgb(255 255 255 / .5)"), path("M46 16L26 38h40z", "rgb(255 255 255 / .75)"),
      path("M6 38h20l20 43z", "rgb(0 0 0 / .08)"), path("M86 38H66L46 81z", "rgb(0 0 0 / .34)"), path("M26 38h40L46 81z", "rgb(0 0 0 / .16)"), path(spark(72, 20, 11), "#fff8dc"), path(spark(30, 52, 5), WHITE),
    ]],
    trophy: ["Trophy", [
      line(EARS, WHITE, 15), die(CUPS, "M27 20H13q0 22 16 25zM65 20h14q0 22-16 25z", FOOT, slab(24, 72, 44, 13, 4)), line(EARS, "#c78f2e", 6), lit(FOOT, "#d39c35"), lit(CUPS, GOLD), path("M32 13h7v22q0 12 5 21-12-4-12-23z", "rgb(255 255 255 / .45)"), path(slab(23, 10, 46, 7, 3.5), "#f6cf6d"),
      path("M46 22l4 8 9 1.300-6.500 6.300 1.500 9L46 42.400 38 46.600l1.500-9L33 31.300 42 30z", ACCENT, { stroke: "#8f6212", "stroke-width": 1.8, "stroke-linejoin": "round" }), lit(slab(24, 72, 44, 13, 4), INK), text("42", 46, 82, 9, WHITE),
    ]],
    flame: ["On fire", [
      die(FLAME), lit(FLAME, ACCENT), path("M48 30c3 9 17 16 17 30 0 12-8 19-19 19s-19-7-19-18c0-7 4-11 6-16l5 6c6-5 9-12 10-21z", "#ffc65c"), path("M47 50c2 6 9 9 9 17 0 7-4 11-10 11s-11-4-11-11c0-4 2-7 4-9l3 3q4-4 5-11z", CREAM),
      eye(39, 63, 3.4), eye(53, 63, 3.4), line("M42 69q4 4 8 0", INK, 2.8),
    ]],
    ghost: ["Friendly ghost", [
      die(GHOST, slab(11, 34, 13, 21, 6), slab(68, 34, 13, 21, 6)), line("M20 40V34a26 26 0 0152 0v6", WHITE, 14), lit(GHOST, "#e7e9fb"), line("M20 40V34a26 26 0 0152 0v6", INK, 5.5), lit(slab(11, 34, 13, 21, 6), ACCENT), lit(slab(68, 34, 13, 21, 6), ACCENT), path(`${oval(37, 41, 4.500, 6.500)}${oval(55, 41, 4.500, 6.500)}`, INK), circle(35.500, 38.500, 1.7, WHITE), circle(53.500, 38.500, 1.7, WHITE),
      cheeks(31, 61, 52), path("M41 51h10q0 8-5 8t-5-8z", INK), path(oval(46, 57, 2.600, 1.800), CORAL),
    ]],
  });

  // ---------- Nourriture ----------
  const SLICE = "M11 25q35-16 70 0L50 82q-4 5-8 0z";
  const CRUST = "M9 30q-5-9 4-13 33-13 66 0 9 4 4 13-2 4-7 2-30-12-60 0-5 2-7-2z";
  const BOWL = "M7 45h78q0 21-17 32v6H24v-6Q7 66 7 45z";
  const FISH = "M9 48C12 30 26 21 48 21s34 9 36 23c1 7-6 10-14 9q-24-4-48 4-14 3-13-9z";
  const RICE = "M15 48q31-12 62 0 7 6 4 16-2 9-12 9H23q-10 0-12-9-3-10 4-16z";
  const RIND = "M46 7c12 0 16 12 20 25 5 13 13 17 13 30 0 14-14 23-33 23S13 76 13 62c0-13 8-17 13-30C30 19 34 7 46 7z";
  const FLESH = "M46 14c8 0 11 10 14 20 4 13 12 17 12 28 0 10-11 16-26 16S20 72 20 62c0-11 8-15 12-28 3-10 6-20 14-20z";
  const ICING = "M46 14c19 0 31 13 31 28 0 9-3 9-5 15s-7 3-10 8-9 2-14 5-9-3-14-3-6-6-11-9-8-7-8-16c0-15 12-28 31-28z";
  const TIN = "M28 9h36l7 9v55l-7 10H28l-7-10V18z";
  add("Food", {
    pizza: ["Pizza slice", [
      die(SLICE, CRUST, "M30 58v12M62 58v4"), lit("M13 28q33-14 66 0L66 52v10q-4 5-8 0v-1L50 80q-4 6-8 0l-8-14v6q-4 5-8 0V52z", "#ffcf56"), lit(CRUST, SAND), line("M20 21q26-9 50-2", "rgb(255 255 255 / .4)", 3),
      ...[[31, 39, 7.5], [57, 40, 7.5], [45, 60, 7]].map(([x, y, r]) => group([lit(disc(x, y, r), "#d9523f"), circle(x - 2, y - 2, 1.4, "rgb(255 255 255 / .45)")])), ...[[44, 34, 20], [36, 53, -50], [56, 53, 60]].map(([x, y, turn]) => group([path(`M${x - 6} ${y}q6-7 12 0-6 7-12 0z`, ACCENT), line(`M${x - 3} ${y}h6`, "rgb(0 0 0 / .3)", 1.4)], { transform: `rotate(${turn} ${x} ${y})` })),
    ]],
    ramen: ["Ramen", [
      die(BOWL, "M10 45Q20 22 46 22t36 23z", "M52 34L72 7M60 36L83 14"), path("M10 47Q20 23 46 23t36 24z", "#e8a34c"), line("M18 42q4-10 9 0M27 40q4-12 9 0M36 41q3-9 7 0", "#ffe39a", 3.6), line("M52 38L71 8M60 40L82 14", "#8a4b2d", 4.4),
      path("M68 26l12 3-4 18-13-3z", "#24503c"), circle(28, 34, 8.5, WHITE), circle(28, 34, 4.800, "#f39a2d"), circle(50, 36, 8, WHITE), line("M50 36q2-3 4 0t-3 4q-6 0-5-5t7-3", PINK, 2.2), path("M12 47q34 9 68 0v-2H12z", SHADE),
      lit(BOWL, ACCENT), path("M7 45h78l-.6 6H7.600z", "rgb(255 255 255 / .4)"), line("M22 62q4-6 8 0t8 0 8 0 8 0 8 0 8 0", ON, 3.4), path("M24 77h44v6H24z", SHADE),
    ]],
    sushi: ["Sleepy sushi", [
      die(FISH, RICE, slab(8, 72, 76, 9, 3)), lit(slab(6, 72, 80, 9, 3), ACCENT), path("M17 80h9v5h-9zM66 80h9v5h-9z", ACCENT), path("M17 80h9v5h-9zM66 80h9v5h-9z", SHADE), lit(RICE, "#f7f4ec"), lit(FISH, "#f58b62"),
      inside(FISH, [line("M22 18q-6 18 0 44M36 14q-7 18-2 42M66 16q6 14 8 38M78 20q4 12 4 30", "#ffd0b5", 4)]), path("M56 21.300q7 1 13 3.500l3 48.200H57z", "#22372f"), path("M56 21.300q3 .3 5.500 1l1 50.700H57z", "rgb(255 255 255 / .14)"),
      line("M23 60q3 3.500 6 0M42 60q3 3.500 6 0", INK, 3), cheeks(21, 50, 66), line("M33.500 65q2 2 4 0", INK, 2.4),
    ]],
    donut: ["Donut", [
      die(disc(46, 47, 37)), lit(disc(46, 47, 37), SAND), lit(ICING, ACCENT), line("M25 31q7-10 19-11", "rgb(255 255 255 / .65)", 4.5), circle(46, 45, 13, "rgb(0 0 0 / .22)"), circle(46, 46, 11.5, "#9c6437"), circle(46, 47.500, 9.5, WHITE),
      line("M22 43l3 4M36 29l5-1M57 23l4 3M68 38l-1 5M64 54l-5 2M44 63l5 1M29 56l-2-4", WHITE, 3.6), line("M29 37l4-2M50 28l1 4M66 30l3 3M60 45l5-1M53 60l1 4M34 61l4 2", GOLD, 3.6), line("M44 22l-3 2M64 47l4 3M38 66l-3-2M20 50l1 3", CORAL, 3.6),
    ]],
    avocado: ["Fit avocado", [
      die(RIND), lit(RIND, "#3f6b3a"), path(FLESH, "#d8e88a"), path("M46 20c5 0 8 9 10 18 4 11 11 15 11 24 0 8-9 12-21 12s-21-4-21-12c0-9 7-13 11-24 2-9 5-18 10-18z", "#eef6b4"), lit(disc(46, 61, 13), "#9a5a33"), circle(41, 55, 2.6, "rgb(255 255 255 / .55)"),
      inside(RIND, [line("M20 28q26 9 52 0", ACCENT, 8.5), line("M20 28q26 9 52 0", "rgb(255 255 255 / .55)", 2)]), eye(39, 41, 3.2), eye(53, 41, 3.2), line("M43 45q3 3 6 0", INK, 2.6), cheeks(34, 58, 46),
    ]],
    can: ["Soda can", [
      die(TIN), lit(TIN, GREY), path("M21 22h50v47H21z", ACCENT), inside("M21 22h50v47H21z", [path("M10 60c22 4 26-30 72-28v14c-36-4-40 32-72 26z", "rgb(255 255 255 / .9)"), circle(32, 33, 3, "rgb(255 255 255 / .55)"), circle(40, 28, 2, "rgb(255 255 255 / .55)"), circle(60, 61, 3, "rgb(255 255 255 / .55)"), circle(52, 65, 1.8, "rgb(255 255 255 / .55)")]),
      path(TIN, "@sheen"), path("M26 22h5v47h-5z", "rgb(255 255 255 / .4)"), path(oval(46, 12.500, 15, 3.200), "#8b939a"), path(slab(41, 10, 12, 4, 2), INK), path("M51 32L38 49h7l-4 13 14-18h-8z", INK),
    ]],
  });
})();
