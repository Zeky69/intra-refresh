// Bannières animées : un lac qui suit l'heure, une vallée qui suit la saison. Outils : lands-tools.js.
(() => {
  const I42 = globalThis.I42;
  const { svg } = I42.dom;
  const { randomOf } = I42.coverMath;
  const { draw } = I42.covers;
  const L = I42.lands;
  const { n1, times, clamp, tone, own, down, round, url, path, line, disc, oval, rect, group, soft, go, sway, beat, sheet, hill, pine, cloud, bird, stars, spot } = L;

  // ---------- L'heure : les couleurs de chaque moment ----------
  // [clarté, vivacité, angle] ; night : la force des étoiles et des fenêtres, de 0 à 1.
  const MOMENTS = {
    nuit: { top: [0.19, 0.07, 275], mid: [0.31, 0.1, 270], low: [0.47, 0.1, 255], light: [0.93, 0.03, 95], cloud: [0.36, 0.05, 265], far: [0.35, 0.07, 265], hills: [0.24, 0.05, 255], near: [0.14, 0.03, 250], water: [0.33, 0.09, 262], night: 1 },
    aube: { top: [0.38, 0.09, 285], mid: [0.6, 0.12, 0], low: [0.82, 0.12, 65], light: [0.94, 0.09, 85], cloud: [0.83, 0.09, 30], far: [0.5, 0.08, 330], hills: [0.36, 0.05, 260], near: [0.2, 0.04, 240], water: [0.62, 0.1, 10], night: 0.15 },
    jour: { top: [0.5, 0.12, 248], mid: [0.64, 0.11, 238], low: [0.8, 0.07, 215], light: [0.97, 0.08, 95], cloud: [0.95, 0.02, 230], far: [0.57, 0.08, 240], hills: [0.5, 0.1, 150], near: [0.31, 0.08, 150], water: [0.55, 0.11, 235], night: 0 },
    soir: { top: [0.27, 0.1, 295], mid: [0.5, 0.17, 10], low: [0.77, 0.17, 55], light: [0.88, 0.16, 65], cloud: [0.62, 0.17, 20], far: [0.38, 0.11, 330], hills: [0.25, 0.06, 300], near: [0.14, 0.04, 290], water: [0.48, 0.14, 15], night: 0.55 },
  };
  function paletteOf(hour) {
    const { from, to, part } = L.momentOf(hour);
    const [a, b] = [MOMENTS[from], MOMENTS[to]];
    return Object.fromEntries(Object.keys(a).map((key) => [key, key === "night" ? a.night + (b.night - a.night) * part : L.between(a[key], b[key], part)]));
  }

  // Une maison : mur, toit, fenêtre allumée la nuit.
  const house = (x, y, s, p, tall = 1) => group([
    rect(x, y - s * 0.62 * tall, s, s * 0.62 * tall + 3, tone(p.near[0] + 0.12, 0.04, 50, 15)),
    path(`M${n1(x - s * 0.12)} ${n1(y - s * 0.6 * tall)}L${n1(x + s / 2)} ${n1(y - s * (0.62 * tall + 0.42))}L${n1(x + s * 1.12)} ${n1(y - s * 0.6 * tall)}z`, tone(p.near[0] + 0.05, 0.07, 25, 20)),
    ...times(2, (i) => rect(x + s * (0.2 + i * 0.36), y - s * 0.42 * tall, s * 0.2, s * 0.24, tone(0.86, 0.14, 80, 10), { "fill-opacity": n1(0.25 + p.night * 0.75) })),
  ]);

  draw.heure = (d, place) => {
    const { w, h } = place;
    const { hour } = d.now ?? L.now();
    const p = paletteOf(hour);
    const c = (key, part = 28, more = 0) => tone(clamp(p[key][0] + more, 0.05, 0.98), p[key][1], p[key][2], part);
    const random = randomOf(`${d.login} hour`);
    const u = clamp(h, 220, 380) / 290;
    const shore = h > w ? h * 0.6 : h * 0.62;
    const bank = Math.min(h * 0.9, shore + 90 * u);
    // Le soleil fait sa course de 6 h à 20 h 30, la lune le reste du temps. Il se décale pour rester entre les textes.
    const sunny = hour > 6 && hour < 20.6;
    const run = sunny ? (hour - 6) / 14.6 : ((hour + 3.4) % 24) / 9.4;
    const r = (sunny ? 25 : 19) * u;
    const height = (shore - 60 * u - Math.sin(run * Math.PI) * (shore - 60 * u - r * 1.9)) / h;
    const orb = spot(place, [0.62, 0.66, 0.57, 0.7, 0.93, 0.5, 0.42, 0.8].sort((a, b) => Math.abs(a - 0.45 - run * 0.4) - Math.abs(b - 0.45 - run * 0.4)), [height, height + 0.06], r * 3);
    const back = [hill(random, { w, y: shore - 34 * u, high: 34 * u, long: w > h ? 420 : 300, floor: shore + 2 }), hill(random, { w, y: shore - 14 * u, high: 20 * u, long: 300, floor: shore + 2 })];
    const meadow = hill(random, { w, y: bank, high: 9 * u, long: 640, floor: h + 4 });
    const forest = (at, count, size, y) => times(count, (i) => { const x = w * at + (i - count / 2) * size * 0.32 + random() * 9; return pine(random, x, y(x) + 3, size * (0.65 + random() * 0.5)); }).join("");
    const coast = (x0, x1, high) => `M${n1(x0)} ${n1(shore + 16 * u)}Q${n1((x0 * 3 + x1) / 4)} ${n1(shore - high * 1.5)} ${n1((x0 + x1) / 2)} ${n1(shore - high)}T${n1(x1)} ${n1(shore + 3)}Q${n1((x0 + x1) / 2)} ${n1(shore + 14 * u)} ${n1(x0)} ${n1(shore + 16 * u)}z`;
    const village = [[0.875, 15, 1], [0.893, 19, 1], [0.918, 16, 1.35], [0.938, 21, 1], [0.965, 16, 1.1]].map(([x, s, tall]) => [w * x, shore + 3 * u, s * u, tall]);
    const boat = w * (w > h ? 0.56 : 0.3);
    return [
      svg("defs", {}, [
        down("hr-sky", [[0, c("top", 40)], [0.55, c("mid", 34)], [1, c("low", 14)]]),
        down("hr-lake", [[0, c("low", 14, -0.12)], [0.35, c("water", 34)], [1, c("water", 40, -0.16)]]),
        round("hr-glow", [[0, c("light", 0), 0.75], [0.25, c("light", 10), 0.32], [1, c("light", 20), 0]]),
        down("hr-cloud", [[0, c("cloud", 10, 0.05), 0.95], [1, c("cloud", 25, -0.08), 0.25]]),
        down("hr-far", [[0, c("far", 35)], [1, c("far", 30, 0.09)]]),
        down("hr-near", [[0, c("near", 25, 0.07)], [1, c("near", 25, -0.05)]]),
      ]),
      rect(0, 0, w, shore + 2, url("hr-sky")),
      ...(p.night > 0.05 ? [group(stars(random, { w, h: shore * 0.9, count: Math.min(150, w / 9), color: "#fff", big: own(0.86) }), { opacity: n1(p.night) })] : []),
      disc(orb.x, orb.y, r * (sunny ? 7 : 5), url("hr-glow"), { class: "cl-glow", style: beat(5, 0, 0.72) }),
      ...(sunny ? [disc(orb.x, orb.y, r, c("light", 8))] : [path(`M${n1(orb.x + r * 0.3)} ${n1(orb.y - r)}A${n1(r)} ${n1(r)} 0 1 0 ${n1(orb.x + r)} ${n1(orb.y + r * 0.42)}A${n1(r * 0.86)} ${n1(r * 0.86)} 0 0 1 ${n1(orb.x + r * 0.3)} ${n1(orb.y - r)}z`, c("light", 8)), ...[[-0.62, 0.1, 0.12], [-0.3, 0.62, 0.15]].map(([x, y, s]) => disc(orb.x + r * x, orb.y + r * y, r * s, c("light", 20, -0.12)))]),
      // Les nuages vont et viennent lentement, chacun à son allure.
      ...times(w > h ? 6 : 4, (i) => path(cloud(random, w * (0.1 + i * 0.17 + random() * 0.06), h * (0.13 + random() * 0.24), (34 + random() * 46) * u), url("hr-cloud"), { "fill-opacity": 0.85, class: "cv-drift", style: `--t:${40 + i * 9}s;--late:-${n1(random() * 60)}s;--dx:${n1(30 + random() * 50)}px;--dy:0px` })),
      path(soft(times(w / 38 + 2, (i) => [i * 38, shore - (30 + (i % 2) * 24 + random() * 42) * u * clamp(Math.abs(i * 38 - orb.x) / (190 * u), 0.3, 1)])) + `V${n1(shore + 2)}H0z`, url("hr-far")),
      path(back[0].d, c("hills", 34, 0.12)),
      path(back[1].d, c("hills", 28, 0.05)),
      path(forest(0.44, 9, 26 * u, back[1].at) + forest(0.74, 13, 30 * u, back[1].at), c("hills", 25, -0.03)),
      // Le lac : le ciel renversé, et le chemin de lumière sous l'astre.
      rect(0, shore, w, h - shore, url("hr-lake")),
      ...times(30, (i) => { const deep = (i / 30) ** 1.25; const wide = (6 + deep * 46 * random() + 10 * random()) * u; return rect(orb.x - wide / 2 + (random() - 0.5) * (12 + deep * 70) * u, shore + 3 + deep * (h - shore), wide, 1.6 + deep * 1.6, c("light", 8), { rx: 1, class: "cv-twinkle", style: beat(1.6 + random() * 2.6, random() * 4) }); }),
      ...times(26, () => { const deep = random(); return rect(random() * w, shore + 6 + deep * (bank - shore), 16 + deep * 44, 1.2, c("low", 25), { rx: 1, "fill-opacity": 0.35, class: "cv-drift", style: `--t:${n1(4 + random() * 4)}s;--late:-${n1(random() * 8)}s;--dx:${n1(4 + random() * 8)}px;--dy:0px` }); }),
      // La rive et son village.
      path(coast(w * 0.82, w * 1.06, 12 * u), c("hills", 24, -0.04)),
      path(coast(w * -0.06, w * 0.2, 20 * u), c("hills", 24, -0.04)),
      path(forest(0.08, 12, 40 * u, () => shore - 6 * u) + forest(0.985, 5, 40 * u, () => shore), c("near", 24, 0.02)),
      ...village.map(([x, y, s, tall]) => house(x, y, s, p, tall)),
      ...village.map(([x, y, s]) => rect(x + s * 0.2, y + 14 * u, s * 0.56, 26 * u, tone(0.86, 0.14, 80, 10), { rx: 3, "fill-opacity": n1(p.night * 0.3), class: "cl-glow", style: beat(2 + random() * 2, random() * 3, 0.5) })),
      // Un voilier.
      group([
        path(`M${n1(boat)} ${n1(shore + 17 * u)}h${n1(36 * u)}l${n1(-7 * u)} ${n1(8 * u)}h${n1(-23 * u)}z`, c("near", 20)),
        path(`M${n1(boat + 17 * u)} ${n1(shore + 15 * u)}V${n1(shore - 24 * u)}q${n1(19 * u)} ${n1(24 * u)} ${n1(17 * u)} ${n1(39 * u)}z`, c("cloud", 12, 0.06)),
        path(`M${n1(boat + 15 * u)} ${n1(shore + 15 * u)}V${n1(shore - 16 * u)}q${n1(-10 * u)} ${n1(18 * u)} ${n1(-12 * u)} ${n1(31 * u)}z`, own(0.7)),
        rect(boat + 3 * u, shore + 27 * u, 30 * u, 2, c("light", 20), { rx: 1, "fill-opacity": 0.4 }),
      ], { class: "cv-drift", style: `--t:46s;--late:-20s;--dx:${n1(w * 0.05)}px;--dy:0px` }),
      ...(p.night < 0.5 ? times(6, (i) => bird(w * 0.5 + i * 17 * u + random() * 10, h * 0.26 + Math.abs(i - 2) * 9 * u, 7 * u, c("near", 20), 0.5 + random() * 0.3, random())).map((node, i, all) => (i ? null : group(all, { class: "cv-drift", style: `--t:38s;--late:-12s;--dx:${n1(w * 0.12)}px;--dy:-8px` }))).filter(Boolean) : []),
      // Le premier plan : un pré, des sapins et des roseaux.
      path(meadow.d, url("hr-near")),
      path(times(6, (i) => pine(random, w * [0.005, 0.035, 0.7, 0.955, 0.985, 1.01][i], meadow.at(w * 0.5) + 14, [120, 86, 56, 74, 128, 96][i] * u)).join(""), c("near", 22, -0.02)),
      ...times(w / 46, (i) => { const x = i * 46 + random() * 34; const y = meadow.at(x) + 3; return line(times(4, (k) => `M${n1(x + k * 4)} ${n1(y)}q${n1(random() * 3)} ${n1(-10 * u)} ${n1((k - 1.5) * 4)} ${n1((-13 - random() * 12) * u)}`).join(""), c("near", 25, 0.06), 1.6, { class: "cl-sway", style: sway(x + 6, y, 4, 2.5 + random() * 2, random() * 4) }); }),
    ];
  };

  // ---------- La saison ----------
  // Trois couleurs de feuillage (ombre, corps, lumière), le ciel, les collines et le sol.
  const SEASONS = {
    hiver: { sky: [[0.36, 0.07, 262], [0.56, 0.07, 255], [0.83, 0.05, 60]], hills: [[0.74, 0.035, 255], [0.8, 0.028, 250], [0.87, 0.02, 245]], ground: [0.94, 0.012, 240], under: [0.7, 0.05, 260], pines: [0.33, 0.05, 200], sun: [0.95, 0.06, 75] },
    printemps: { sky: [[0.52, 0.1, 245], [0.7, 0.08, 235], [0.9, 0.05, 350]], hills: [[0.66, 0.08, 200], [0.68, 0.12, 150], [0.62, 0.14, 142]], ground: [0.55, 0.14, 140], under: [0.33, 0.09, 150], pines: [0.45, 0.09, 160], sun: [0.98, 0.06, 95], leaves: [[0.62, 0.15, 355], [0.78, 0.12, 355], [0.92, 0.05, 355]] },
    ete: { sky: [[0.5, 0.13, 245], [0.68, 0.11, 230], [0.9, 0.08, 95]], hills: [[0.58, 0.09, 180], [0.66, 0.13, 130], [0.76, 0.15, 95]], ground: [0.78, 0.15, 85], under: [0.5, 0.12, 70], pines: [0.4, 0.09, 150], sun: [0.97, 0.13, 95], leaves: [[0.36, 0.1, 148], [0.5, 0.14, 142], [0.67, 0.16, 130]] },
    automne: { sky: [[0.38, 0.07, 285], [0.6, 0.1, 30], [0.84, 0.1, 70]], hills: [[0.52, 0.08, 20], [0.52, 0.12, 45], [0.46, 0.11, 55]], ground: [0.44, 0.1, 60], under: [0.25, 0.06, 40], pines: [0.33, 0.06, 80], sun: [0.95, 0.11, 75], leaves: [[0.45, 0.15, 35], [0.62, 0.18, 48], [0.78, 0.16, 75]] },
  };
  // Un arbre : le tronc, les branches, et le feuillage en trois masses de l'ombre à la lumière.
  function tree(random, { x, y, size, leaves, bark, full = 1 }) {
    const { levels, tips, wide } = L.branches(random, { x, y, size, depth: 5 });
    const masses = [[0, 0.05, 1.08], [-0.012, -0.012, 0.92], [-0.04, -0.06, 0.55]];
    return group([
      ...levels.map((level, i) => line(level, bark, n1(wide(i)))),
      ...masses.map(([dx, dy, k], i) => path(tips.filter((_, j) => i < 2 || j % 2).map(([tx, ty, level]) => L.ball(tx + size * dx, ty + size * dy, size * (0.05 + random() * 0.035) * k * full * (level === 2 ? 0.8 : 1))).join(""), leaves[i])),
    ], { class: "cl-sway", style: sway(x, y, 0.7, 4 + random() * 2, random() * 4) });
  }
  // Une feuille ou un pétale qui tombe en tournant.
  const leaf = (random, x0, x1, y0, fall, s, color) => {
    const x = x0 + random() * (x1 - x0), y = y0 + random() * 20;
    return path(`M${n1(x)} ${n1(y)}q${n1(s * 0.7)} ${n1(-s * 0.7)} ${n1(s * 1.5)} 0q${n1(-s * 0.7)} ${n1(s * 0.75)} ${n1(-s * 1.5)} 0z`, color, { class: "cl-flutter", style: go({ dx: -60 - random() * 130, dy: fall * (0.8 + random() * 0.3), t: 7 + random() * 7, s: random() }) });
  };

  const SCENES = {
    hiver({ random, w, h, u, hero, floor, t }) {
      const big = floor(hero.x) + 6;
      const size = 205 * u;
      const lights = times(24, (i) => { const k = (i + 1) / 25; const y = big - size * (0.96 - k * 0.86); return disc(hero.x + Math.sin(i * 2.4) * size * 0.21 * k ** 0.85 * 0.8, y, 2.7 * u, [own(0.8), tone(0.88, 0.15, 85, 0), tone(0.68, 0.2, 25, 0)][i % 3], { class: "cl-glow", style: beat(0.8 + random() * 1.6, random() * 3, 0.25) }); });
      const snowy = (x, y, s) => [path(pine(random, x, y, s), t("pines")), path(times(5, (i) => { const [half, py] = [s * 0.2 * ((i + 1) / 6) ** 0.85, y - s + (s * 0.93 * (i + 0.72)) / 6]; return `M${n1(x)} ${n1(py - s * 0.12)}L${n1(x - half * 0.95)} ${n1(py)}q${n1(half * 0.3)} ${n1(-s * 0.02)} ${n1(half * 0.5)} ${n1(s * 0.012)}t${n1(half * 0.5)} ${n1(-s * 0.014)}t${n1(half * 0.4)} ${n1(-s * 0.02)}z`; }).join(""), "#f7fafe")];
      const beside = hero.x + (hero.x + 125 * u < w ? 92 : -96) * u;
      const man = { x: beside, y: floor(beside) + 6 };
      const ball = (y, r) => disc(man.x, man.y - y * u, r * u, url("sn-ball"));
      return {
        behind: times(w / 60, (i) => { const x = i * 60 + random() * 40; return Math.abs(x - hero.x) < 80 * u ? [] : snowy(x, floor(x) + 2, (46 + random() * 52) * u); }).flat(),
        front: [
          ...snowy(hero.x - 58 * u, big + 2, 120 * u), ...snowy(hero.x, big, size), ...lights,
          path(times(5, (i) => { const a = (i * 72 - 90) * Math.PI / 180, b = a + 0.628; return `${i ? "L" : "M"}${n1(hero.x + Math.cos(a) * 11 * u)} ${n1(big - size + Math.sin(a) * 11 * u)}L${n1(hero.x + Math.cos(b) * 4.6 * u)} ${n1(big - size + Math.sin(b) * 4.6 * u)}`; }).join("") + "z", tone(0.9, 0.15, 90, 0)),
          ball(12, 17), ball(35, 12.5), ball(53, 9.5),
          line(`M${n1(man.x - 11 * u)} ${n1(man.y - 38 * u)}l${n1(-17 * u)} ${n1(-11 * u)}M${n1(man.x + 11 * u)} ${n1(man.y - 38 * u)}l${n1(17 * u)} ${n1(-13 * u)}`, tone(0.35, 0.05, 50, 0), 2),
          line(`M${n1(man.x - 9 * u)} ${n1(man.y - 45 * u)}q${n1(9 * u)} ${n1(5 * u)} ${n1(18 * u)} 0m${n1(-4 * u)} ${n1(2 * u)}l${n1(3 * u)} ${n1(14 * u)}`, own(0.62), n1(4.5 * u)),
          path(`M${n1(man.x - 11 * u)} ${n1(man.y - 60 * u)}h${n1(22 * u)}v${n1(-3 * u)}h${n1(-4 * u)}v${n1(-13 * u)}h${n1(-14 * u)}v${n1(13 * u)}h${n1(-4 * u)}z`, "#23262c"),
          path(`M${n1(man.x)} ${n1(man.y - 54 * u)}l${n1(-12 * u)} ${n1(3 * u)}l${n1(12 * u)} ${n1(1 * u)}z`, tone(0.7, 0.18, 50, 0)),
          ...[-4, 3].map((x) => disc(man.x + x * u, man.y - 56 * u, 1.4 * u, "#23262c")), ...[33, 39, 12].map((y) => disc(man.x, man.y - y * u, 1.5 * u, "#23262c")),
        ],
        falling: [[70, 2.2, 17, 0.6], [46, 3.6, 12, 0.85], [20, 5.6, 8.5, 0.95]].map(([count, s, time, opacity], i) => group([sheet(random, { w, h, count: (count * w * h) / 390000 * (h > w ? 1.3 : 1), size: s, color: "#fff", dx: -30 - i * 25, t: time, opacity })], { class: "cv-drift", style: `--t:${5 + i}s;--late:0s;--dx:${6 + i * 5}px;--dy:0px` })),
        defs: [round("sn-ball", [[0, "#fff"], [0.6, "#eef3f9"], [1, tone(0.76, 0.04, 255)]], { cx: 0.35, cy: 0.3, r: 0.8 })],
      };
    },
    printemps({ random, w, h, u, hero, floor, t, leaves }) {
      const bark = tone(0.3, 0.04, 30, 10);
      const flowers = times(w / 11, () => { const x = random() * w, deep = random(); return [x, floor(x) + 8 + deep * (h - floor(x)), 1.6 + deep * 2.4]; });
      return {
        behind: times(5, (i) => tree(random, { x: w * [0.3, 0.42, 0.8, 0.13, 0.9][i], y: floor(w * [0.3, 0.42, 0.8, 0.13, 0.9][i]) + 3, size: (70 + random() * 30) * u, leaves, bark })),
        front: [
          tree(random, { x: hero.x, y: floor(hero.x) + 14 * u, size: 205 * u, leaves, bark, full: 1.12 }), tree(random, { x: w * 0.975, y: floor(w * 0.97) + 18 * u, size: 200 * u, leaves, bark, full: 1.1 }),
          ...[leaves[2], "#fff", tone(0.88, 0.15, 95, 0), own(0.78)].map((color, k) => path(flowers.filter((_, i) => i % 4 === k).map(([x, y, r]) => L.ball(x, y, r)).join(""), color)),
        ],
        falling: times(w / 26, (i) => leaf(random, 0, w + 120, h * 0.05, h * 0.95, 4 + random() * 4, leaves[1 + (i % 2)])),
      };
    },
    ete({ random, w, h, u, hero, floor, t, leaves }) {
      const bark = tone(0.33, 0.05, 50, 10);
      const sunflower = (x, y, s, i) => group([
        line(`M${n1(x)} ${n1(y + 40)}Q${n1(x + 3)} ${n1(y + s)} ${n1(x)} ${n1(y)}`, tone(0.42, 0.12, 140, 10), n1(s * 0.16)),
        path(`M${n1(x)} ${n1(y + s * 1.7)}q${n1(s)} ${n1(-s * 0.9)} ${n1(s * 1.5)} ${n1(-s * 0.1)}q${n1(-s * 0.8)} ${n1(s * 0.5)} ${n1(-s * 1.5)} ${n1(s * 0.1)}z`, tone(0.5, 0.13, 140, 10)),
        ...times(14, (k) => oval(x, y - s * 0.72, s * 0.2, s * 0.42, k % 2 ? tone(0.86, 0.17, 90, 0) : tone(0.77, 0.17, 72, 0), { transform: `rotate(${n1((k * 360) / 14)} ${n1(x)} ${n1(y)})` })),
        disc(x, y, s * 0.5, tone(0.33, 0.07, 50, 0)), disc(x - s * 0.08, y - s * 0.08, s * 0.3, tone(0.44, 0.08, 55, 0)),
      ], { class: "cl-sway", style: sway(x, y + 46, 2.4, 2.8 + (i % 4) * 0.5, i * 0.7) });
      const bale = (x, s) => { const y = floor(x) + 3; return [oval(x, y - s * 0.5, s * 0.62, s * 0.55, tone(0.72, 0.13, 78, 8)), oval(x + s * 0.3, y - s * 0.5, s * 0.36, s * 0.54, tone(0.84, 0.12, 88, 8)), ...[0.36, 0.2].map((k) => oval(x + s * 0.3, y - s * 0.5, s * k * 0.66, s * k, "none", { stroke: tone(0.66, 0.12, 72, 8), "stroke-width": 1.2 }))]; };
      const butterfly = (x, y, s, color, late) => group([-1, 1].map((side) => path(`M${n1(x)} ${n1(y)}q${n1(side * s)} ${n1(-s * 1.5)} ${n1(side * s * 1.35)} ${n1(-s * 0.3)}q${n1(-side * s * 0.1)} ${n1(s * 0.5)} ${n1(-side * s * 0.6)} ${n1(s * 0.4)}q${n1(side * s * 0.1)} ${n1(s * 0.9)} ${n1(-side * s * 0.75)} ${n1(-s * 0.1)}z`, color)), { class: "cl-wander", style: `--t:${9 + late}s;--late:-${late}s;--dx:${n1(90 + late * 9)}px;--dy:${n1(-22 + late * 5)}px` });
      return {
        behind: [...bale(w * 0.33, 24 * u), ...bale(w * 0.45, 30 * u), ...bale(w * 0.8, 26 * u), tree(random, { x: w * 0.12, y: floor(w * 0.12) + 3, size: 100 * u, leaves, bark })],
        front: [
          tree(random, { x: hero.x, y: floor(hero.x) + 14 * u, size: 200 * u, leaves, bark, full: 1.25 }),
          // Les blés : trois rangs d'épis.
          ...times(3, (row) => line(times(w / 9, (i) => { const x = i * 9 + random() * 7, y = floor(x) + (16 + row * 17) * u; return `M${n1(x)} ${n1(y + 26 * u)}q${n1(random() * 4 - 1)} ${n1(-16 * u)} ${n1(2 + random() * 4)} ${n1((-24 - random() * 10) * u)}`; }).join(""), tone([0.68, 0.76, 0.85][row], 0.14, 84, 10), 2, { class: "cl-sway", style: sway(w / 2, h * 3, 0.25, 3 + row * 0.6, row) })),
          ...times(9, (i) => sunflower([0.02, 0.06, 0.105, 0.86, 0.905, 0.945, 0.985, 0.69, 0.725][i] * w, h - (34 + random() * 30) * u, (11 + random() * 5) * u, i)),
        ],
        falling: times(5, (i) => butterfly(w * [0.5, 0.66, 0.9, 0.36, 0.2][i], h * (0.35 + random() * 0.35), (7 + random() * 3) * u, [own(0.78), "#fff", own(0.7, 60)][i % 3], i * 2)),
      };
    },
    automne({ random, w, h, u, hero, floor, t, leaves }) {
      const bark = tone(0.26, 0.04, 35, 10);
      const warm = (i) => (i % 2 ? leaves : [tone(0.4, 0.14, 25, 8), tone(0.54, 0.18, 32, 8), tone(0.68, 0.17, 45, 8)]);
      const pumpkin = (x, y, s) => [oval(x, y - s * 0.62, s, s * 0.74, tone(0.58, 0.17, 45, 0)), oval(x, y - s * 0.62, s * 0.66, s * 0.74, tone(0.66, 0.18, 50, 0)), oval(x - s * 0.1, y - s * 0.62, s * 0.3, s * 0.72, tone(0.74, 0.17, 58, 0)), line(`M${n1(x)} ${n1(y - s * 1.3)}q0 ${n1(-s * 0.3)} ${n1(s * 0.3)} ${n1(-s * 0.4)}`, tone(0.4, 0.08, 120, 0), n1(s * 0.2))];
      const litter = times(w / 6, () => { const x = random() * w; return [x, floor(x) + 6 + random() * (h - floor(x)), 3 + random() * 3]; });
      return {
        behind: [
          group(times(9, (i) => bird(w * 0.46 + Math.abs(i - 4) * -13 * u + 60 * u, h * 0.3 + (i - 4) * 7 * u, 6 * u, tone(0.24, 0.04, 300), 0.7 + random() * 0.3, random())), { class: "cv-drift", style: `--t:44s;--late:-15s;--dx:${n1(w * 0.14)}px;--dy:-10px` }),
          ...times(8, (i) => { const x = w * [0.04, 0.24, 0.32, 0.4, 0.5, 0.76, 0.83, 0.9][i]; return tree(random, { x, y: floor(x) + 3, size: (66 + random() * 40) * u, leaves: warm(i), bark }); }),
        ],
        front: [
          tree(random, { x: hero.x, y: floor(hero.x) + 14 * u, size: 205 * u, leaves, bark, full: 1.05 }), tree(random, { x: w * 0.98, y: floor(w * 0.98) + 18 * u, size: 190 * u, leaves: warm(0), bark }),
          ...leaves.map((color, k) => path(litter.filter((_, i) => i % 3 === k).map(([x, y, s]) => `M${n1(x)} ${n1(y)}q${n1(s)} ${n1(-s)} ${n1(s * 2)} 0q${n1(-s)} ${n1(s * 0.8)} ${n1(-s * 2)} 0z`).join(""), color)),
          ...pumpkin(hero.x - 74 * u, h - 9 * u, 13 * u), ...pumpkin(hero.x - 50 * u, h - 4 * u, 18 * u), ...pumpkin(w * 0.925, h - 5 * u, 17 * u),
        ],
        falling: times(w / 30, (i) => leaf(random, 0, w + 160, h * 0.02, h, 6 + random() * 6, i % 4 ? leaves[i % 3] : warm(0)[2])),
      };
    },
  };

  draw.saisons = (d, place) => {
    const { w, h } = place;
    const name = L.seasonOf((d.now ?? L.now()).month);
    const s = SEASONS[name];
    const random = randomOf(`${d.login} season`);
    const u = clamp(h, 220, 380) / 290;
    const base = h > w ? h * 0.72 : h * 0.8;
    const hero = spot(place, [0.63, 0.66, 0.6, 0.57, 0.7, 0.5, 0.42, 0.8, 0.88], [0.42], 150 * u, h * 0.55);
    const hills = [[0.52, 34, 700], [0.62, 24, 520], [0.71, 18, 460]].map(([y, high, long]) => hill(random, { w, y: h * (h > w ? y + 0.0 : y), high: high * u, long, floor: h + 4 }));
    const front = hill(random, { w, y: base, high: 12 * u, long: 760, floor: h + 4 });
    const sun = spot(place, [0.52, 0.93, 0.74, 0.35, 0.5], [0.26, 0.36], 80 * u);
    const part = { hiver: 24, printemps: 18, ete: 16, automne: 14 }[name];
    const t = (key) => tone(...s[key], part);
    const leaves = s.leaves?.map((color) => tone(...color, name === "printemps" ? 22 : 8));
    const scene = SCENES[name]({ random, w, h, u, hero, floor: front.at, t, leaves });
    return [
      svg("defs", {}, [
        down("sn-sky", s.sky.map((color, i) => [i / 2, tone(...color, [42, 34, 12][i])]), { y2: 0.75 }),
        round("sn-sun", [[0, t("sun"), 0.8], [0.3, t("sun"), 0.3], [1, t("sun"), 0]]),
        down("sn-ground", [[0, t("ground")], [1, t("under")]]),
        ...hills.map((_, i) => down(`sn-hill${i}`, [[0, tone(...s.hills[i], part + 8)], [1, tone(s.hills[i][0] - 0.12, s.hills[i][1], s.hills[i][2], part + 8)]])),
        ...(scene.defs ?? []),
      ]),
      rect(0, 0, w, h, url("sn-sky")),
      disc(sun.x, sun.y, 150 * u, url("sn-sun"), { class: "cl-glow", style: beat(6, 0, 0.7) }), disc(sun.x, sun.y, 23 * u, t("sun")),
      ...times(w > h ? 6 : 4, (i) => path(cloud(random, w * (0.08 + i * 0.18 + random() * 0.05), h * (0.14 + random() * 0.24), (32 + random() * 46) * u), "#fff", { "fill-opacity": 0.42, class: "cv-drift", style: `--t:${44 + i * 8}s;--late:-${n1(random() * 60)}s;--dx:${n1(30 + random() * 50)}px;--dy:0px` })),
      ...hills.flatMap((one, i) => [
        path(one.d, url(`sn-hill${i}`)),
        path(times(w / (i ? 26 : 18), () => { const x = random() * w; return random() < 0.55 ? pine(random, x, one.at(x) + 3, (12 + i * 8 + random() * 8) * u) : ""; }).join(""), tone(s.pines[0] + 0.16 - i * 0.07, s.pines[1], s.pines[2], part), { "fill-opacity": 0.85 }),
      ]),
      ...scene.behind,
      path(front.d, url("sn-ground")),
      ...scene.front, ...scene.falling,
    ];
  };
})();
