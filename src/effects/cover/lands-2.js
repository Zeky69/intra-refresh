// Bannières animées : montagnes, fond de l'océan, forêt la nuit. Outils : lands-tools.js.
(() => {
  const I42 = globalThis.I42;
  const { svg } = I42.dom;
  const { randomOf } = I42.coverMath;
  const { draw } = I42.covers;
  const L = I42.lands;
  const { n1, times, clamp, tone, own, down, round, url, path, line, disc, oval, rect, group, soft, go, sway, beat, hill, pine, cloud, bird, stars, spot } = L;
  const unit = (h) => clamp(h, 220, 380) / 290;
  const drift = (t, late, dx, dy = 0) => ({ class: "cv-drift", style: `--t:${n1(t)}s;--late:${n1(-late)}s;--dx:${n1(dx)}px;--dy:${n1(dy)}px` });

  // ---------- Montagnes : trois chaînes au-dessus d'une mer de nuages, au lever du soleil ----------
  draw.montagnes = (d, place) => {
    const { w, h } = place;
    const random = randomOf(`${d.login} mountains`);
    const u = unit(h);
    const tall = h > w;
    const base = tall ? h * 0.74 : h * 0.86;
    const hero = spot(place, [0.62, 0.66, 0.58, 0.52, 0.45, 0.36], [0.45], 150 * u, h * 0.5);
    const sun = { x: hero.x + 64 * u, y: base - 152 * u }; // il sort de derrière le grand sommet
    // Une chaîne de sommets, du plus haut au plus bas : les petits passent devant.
    const range = (list, floor, colors, snow) => [...list].sort((a, b) => b[1] - a[1]).map(([x, high, half]) => L.peak(random, { x, y: floor - high, half, base: floor + 6, snow, side: x < sun.x ? 1 : -1, ...colors }));
    const row = (step, low, high, wide) => times(w / step + 2, (i) => { const up = (low + random() * (high - low)) * u; return [i * step - step / 2 + (random() - 0.5) * step * 0.5, up, up * wide]; });
    // Une nappe de nuages : des bosses serrées, claires en haut, qui s'effacent vers le bas.
    const sea = (y, s, fill, opacity, t, dx) => path(times((w + 240) / (s * 0.9), (i) => cloud(random, i * s * 0.9 - 120, y + random() * s * 0.22, s * (0.75 + random() * 0.5))).join(""), fill, { "fill-opacity": opacity, ...drift(t, t * random(), dx) });
    const ridge = hill(random, { w, y: base + 14 * u, high: 10 * u, long: 520, floor: h + 4 });
    const top = { x: hero.x, y: base - 208 * u };
    return [
      svg("defs", {}, [
        down("mt-sky", [[0, tone(0.3, 0.09, 270, 45)], [0.4, tone(0.53, 0.11, 300, 38)], [0.72, tone(0.78, 0.11, 35, 14)], [1, tone(0.9, 0.09, 75, 10)]], { y2: 0.9 }),
        round("mt-sun", [[0, "#fff6dd", 0.95], [0.16, tone(0.9, 0.12, 75, 8), 0.6], [0.5, tone(0.78, 0.13, 45, 12), 0.2], [1, tone(0.7, 0.12, 30, 15), 0]]),
        down("mt-mist", [[0, tone(0.9, 0.05, 50, 14), 0.85], [1, tone(0.78, 0.07, 330, 22), 0.05]]),
        down("mt-haze", [[0, tone(0.86, 0.07, 40, 14), 0], [0.6, tone(0.86, 0.07, 40, 14), 0.5], [1, tone(0.8, 0.07, 330, 20), 0.75]]),
        down("mt-cloud", [[0, tone(0.96, 0.03, 60, 8)], [0.75, tone(0.74, 0.07, 300, 26), 0.9], [1, tone(0.62, 0.08, 290, 32), 0.75]]),
        down("mt-ground", [[0, tone(0.24, 0.05, 265, 30)], [1, tone(0.13, 0.03, 265, 25)]]),
      ]),
      rect(0, 0, w, h, url("mt-sky")),
      group(stars(random, { w, h: h * 0.3, count: w / 22, color: "#fff" }), { opacity: 0.7 }),
      disc(sun.x, sun.y, 190 * u, url("mt-sun"), { class: "cl-glow", style: beat(6, 0, 0.75) }), disc(sun.x, sun.y, 19 * u, "#fffaf0"),
      ...times(5, (i) => path(cloud(random, w * (0.06 + i * 0.22 + random() * 0.06), h * (0.12 + random() * 0.16), (30 + random() * 40) * u), url("mt-mist"), drift(46 + i * 8, random() * 60, 30 + random() * 40))),
      ...range(row(120 * u, 88, 128, 1.05), base - 34 * u, { lit: tone(0.7, 0.08, 330, 26), dark: tone(0.62, 0.09, 295, 34) }),
      rect(0, base - 120 * u, w, 122 * u, url("mt-haze")),
      ...range(row(190 * u, 104, 152, 0.92), base - 10 * u, { lit: tone(0.6, 0.09, 350, 24), dark: tone(0.42, 0.09, 285, 34), white: tone(0.95, 0.045, 50, 6), blue: tone(0.7, 0.07, 290, 28) }, 0.42),
      sea(base - 26 * u, 58 * u, url("mt-mist"), 0.8, 50, 46),
      // Les grands sommets, avec un drapeau planté sur le plus haut.
      ...range([[top.x, 208 * u, 175 * u], [top.x + 118 * u, 132 * u, 130 * u], [top.x - 112 * u, 118 * u, 118 * u], [w * 1.0, 182 * u, 165 * u], [w * 0.08, 158 * u, 150 * u], ...(tall ? [] : [[w * 0.27, 112 * u, 120 * u], [w * 0.83, 118 * u, 120 * u]])], base + 10 * u, { lit: tone(0.55, 0.09, 20, 18), dark: tone(0.29, 0.07, 275, 34), white: tone(0.97, 0.03, 60, 5), blue: tone(0.62, 0.08, 275, 34) }, 0.46),
      line(`M${n1(top.x)} ${n1(top.y + 3)}v${n1(-20 * u)}`, "#fff", 1.4),
      path(`M${n1(top.x)} ${n1(top.y - 17 * u)}q${n1(6 * u)} ${n1(-4 * u)} ${n1(11 * u)} 0t${n1(9 * u)} ${n1(-1 * u)}l${n1(-3 * u)} ${n1(5 * u)}l${n1(3 * u)} ${n1(5 * u)}q${n1(-5 * u)} ${n1(3 * u)} ${n1(-10 * u)} 0t${n1(-10 * u)} ${n1(1 * u)}z`, own(0.72), { class: "cl-sway", style: sway(top.x, top.y - 12 * u, 7, 0.9) }),
      sea(base + 6 * u, 66 * u, url("mt-cloud"), 0.92, 38, -60),
      sea(base + 26 * u, 84 * u, url("mt-cloud"), 1, 30, 76),
      // Un vol d'oiseaux qui traverse.
      group(times(9, (i) => bird(-60 - Math.abs(i - 4) * 15 * u + random() * 5, h * 0.3 + (i - 4) * 8 * u, (5.5 + random() * 2) * u, tone(0.2, 0.05, 280), 0.45 + random() * 0.3, random())), { class: "cl-go", style: go({ dx: w + 220, dy: -h * 0.12, t: 46, s: 0.62 }) }),
      path(ridge.d, url("mt-ground")),
      path(times(w / 15, (i) => { const x = i * 15 + random() * 12; const edge = Math.min(1, Math.abs(x - w * 0.52) / (w * 0.42)); return random() < 0.35 + edge * 0.6 ? pine(random, x, ridge.at(x) + 4, (15 + edge * 34 + random() * 14) * u) : ""; }).join(""), tone(0.17, 0.04, 262, 30)),
    ];
  };

  // ---------- Océan : un récif, la lumière qui descend, des poissons ----------
  const fish = (x, y, s, body, fin, late) => group([
    path(`M${n1(x - s * 0.8)} ${n1(y)}l${n1(-s * 0.62)} ${n1(-s * 0.46)}q${n1(s * 0.22)} ${n1(s * 0.46)} 0 ${n1(s * 0.92)}z`, fin, { class: "cl-squash", style: `--t:${n1(0.28 + s * 0.012)}s;--late:-${n1(late)}s;transform-origin:${n1(x - s * 0.8)}px ${n1(y)}px` }),
    path(`M${n1(x - s * 0.3)} ${n1(y - s * 0.35)}q${n1(s * 0.2)} ${n1(-s * 0.45)} ${n1(s * 0.75)} ${n1(-s * 0.12)}zM${n1(x - s * 0.1)} ${n1(y + s * 0.36)}q${n1(-s * 0.05)} ${n1(s * 0.38)} ${n1(-s * 0.35)} ${n1(s * 0.34)}z`, fin),
    path(`M${n1(x + s)} ${n1(y)}Q${n1(x + s * 0.4)} ${n1(y - s * 0.62)} ${n1(x - s * 0.3)} ${n1(y - s * 0.38)}T${n1(x - s * 0.95)} ${n1(y)}Q${n1(x - s * 0.7)} ${n1(y + s * 0.2)} ${n1(x - s * 0.3)} ${n1(y + s * 0.38)}T${n1(x + s)} ${n1(y)}z`, body),
    ...(s > 7 ? [disc(x + s * 0.55, y - s * 0.1, s * 0.13, "#fff"), disc(x + s * 0.59, y - s * 0.1, s * 0.07, "#10151c"), line(`M${n1(x + s * 0.2)} ${n1(y - s * 0.42)}q${n1(s * 0.14)} ${n1(s * 0.42)} 0 ${n1(s * 0.84)}M${n1(x - s * 0.3)} ${n1(y - s * 0.34)}q${n1(s * 0.12)} ${n1(s * 0.34)} 0 ${n1(s * 0.68)}`, "#fff", n1(s * 0.12), { "stroke-opacity": 0.75 })] : []),
  ]);
  const jelly = (random, x, y, s, color, late) => group([
    ...times(7, (i) => { const px = x + (i - 3) * s * 0.25; const long = s * (1.5 + random() * 1.1); return line(`M${n1(px)} ${n1(y)}q${n1(s * 0.24)} ${n1(long * 0.25)} 0 ${n1(long * 0.5)}t${n1((random() - 0.5) * s * 0.3)} ${n1(long * 0.5)}`, color, n1(s * (i % 2 ? 0.05 : 0.09)), { "stroke-opacity": 0.6, class: "cl-sway", style: sway(px, y, 5, 2.2 + random(), random() * 3) }); }),
    group([
      path(`M${n1(x - s)} ${n1(y)}C${n1(x - s * 1.05)} ${n1(y - s * 1.35)} ${n1(x + s * 1.05)} ${n1(y - s * 1.35)} ${n1(x + s)} ${n1(y)}q${n1(-s * 0.25)} ${n1(s * 0.24)} ${n1(-s * 0.5)} 0t${n1(-s * 0.5)} 0t${n1(-s * 0.5)} 0t${n1(-s * 0.5)} 0z`, color, { "fill-opacity": 0.62 }),
      path(`M${n1(x - s * 0.62)} ${n1(y - s * 0.32)}q${n1(s * 0.1)} ${n1(-s * 0.5)} ${n1(s * 0.6)} ${n1(-s * 0.55)}q${n1(-s * 0.36)} ${n1(s * 0.2)} ${n1(-s * 0.6)} ${n1(s * 0.55)}z`, "#fff", { "fill-opacity": 0.7 }),
      oval(x, y - s * 0.35, s * 0.42, s * 0.3, "#fff", { "fill-opacity": 0.22 }),
    ], { class: "cl-squash", style: `--t:1.7s;--late:-${n1(late)}s;transform-origin:${n1(x)}px ${n1(y)}px` }),
  ], drift(9 + late, late * 2, 14, -26));
  const WHALE = ["M100 5C95-25 40-38-10-30-45-24-70-10-92-8-100-20-112-28-124-28-120-18-116-8-108-2-116 4-122 12-124 22-110 20-98 12-90 4-60 14-30 26 10 28 50 30 88 22 100 5z", "M30 18C20 40 0 52-14 54-10 40-4 28 0 20z", "M100 6C86 22 50 30 10 28-4 27-18 25-30 21 10 24 60 18 100 6z"];

  draw.ocean = (d, place) => {
    const { w, h } = place;
    const random = randomOf(`${d.login} ocean`);
    const u = unit(h);
    const sand = hill(random, { w, y: h > w ? h * 0.86 : h * 0.87, high: 9 * u, long: 620, floor: h + 4 });
    const far = hill(random, { w, y: h * 0.76, high: 26 * u, long: 380, floor: h + 4 });
    const mid = hill(random, { w, y: h * 0.83, high: 20 * u, long: 300, floor: h + 4 });
    const lit = { x: w * (h > w ? 0.6 : 0.79) };
    const [a, b] = [spot(place, [0.7, 0.55, 0.62, 0.5, 0.4], [0.5, 0.36], 60 * u, 90 * u), spot(place, [0.945, 0.9, 0.3, 0.12], [0.4, 0.3], 50 * u, 80 * u)];
    // Une algue : un ruban qui ondule, avec ses feuilles.
    const kelp = (x, y, s, color, i) => {
      const at = (k) => [x + Math.sin(k * 5 + i) * s * 0.05, y - s * k];
      const points = times(9, (k) => at(k / 8));
      return group([line(soft(points), color, n1(s * 0.028)), path(times(8, (k) => { const [px, py] = at((k + 0.6) / 8.4); const side = k % 2 ? 1 : -1; const long = s * 0.19 * (1.15 - k / 11); return `M${n1(px)} ${n1(py)}q${n1(side * long * 0.5)} ${n1(-long * 0.62)} ${n1(side * long)} ${n1(-long * 0.55)}q${n1(-side * long * 0.3)} ${n1(long * 0.6)} ${n1(-side * long)} ${n1(long * 0.55)}z`; }).join(""), color)], { class: "cl-sway", style: sway(x, y, n1(3 + random() * 2.5), 3 + random() * 2, random() * 5) });
    };
    const coral = (x, y, size, color) => { const { levels, wide } = L.branches(random, { x, y, size, depth: 4, spread: 0.62 }); return group(levels.map((level, i) => line(level, color, n1(Math.max(2.4, wide(i) * 1.25))))); };
    const fan = (x, y, s, color) => group([path(`M${n1(x)} ${n1(y)}C${n1(x - s * 1.1)} ${n1(y - s * 0.4)} ${n1(x - s * 0.7)} ${n1(y - s * 1.25)} ${n1(x)} ${n1(y - s * 1.15)}S${n1(x + s * 1.1)} ${n1(y - s * 0.4)} ${n1(x)} ${n1(y)}z`, color), line(times(7, (i) => `M${n1(x)} ${n1(y)}Q${n1(x + (i - 3) * s * 0.16)} ${n1(y - s * 0.5)} ${n1(x + (i - 3) * s * 0.2)} ${n1(y - s * (1.02 - Math.abs(i - 3) * 0.07))}`).join(""), "#fff", 1.1, { "stroke-opacity": 0.35 })], { class: "cl-sway", style: sway(x, y, 2, 3.4, random() * 3) });
    const tubes = (x, y, s, color, dark) => times(4, (i) => { const [px, high] = [x + i * s * 0.34, s * (0.6 + random() * 0.6)]; return [path(`M${n1(px)} ${n1(y + 4)}V${n1(y - high)}h${n1(s * 0.28)}V${n1(y + 4)}z`, color), oval(px + s * 0.14, y - high, s * 0.17, s * 0.07, color), oval(px + s * 0.14, y - high, s * 0.11, s * 0.04, dark)]; }).flat();
    const rock = (x, y, s, color) => path(`${L.sharp(L.crumble(random, [[x - s, y + 6], [x - s * 0.7, y - s * 0.5], [x - s * 0.1, y - s * 0.72], [x + s * 0.55, y - s * 0.42], [x + s, y + 6]], 0.2, 2))}z`, color);
    const [pink, orange, violet, mine] = [tone(0.68, 0.18, 5, 8), tone(0.74, 0.16, 50, 6), tone(0.56, 0.15, 310, 14), own(0.7)];
    const reef = [0.02, 0.13, 0.3, 0.46, 0.58, 0.71, 0.79, 0.9, 0.98];
    const school = (count, y, s, color, t, s0) => group(times(count, () => { const [x, dy] = [-40 - random() * 190 * u, (random() - 0.5) * 62 * u]; return fish(x, h * y + dy, s * u * (0.8 + random() * 0.4), color, color, random()); }), { class: "cl-go", style: go({ dx: w + 300 * u, dy: -h * 0.08, t, s: s0 }) });
    const swimmer = (y, s, body, fin, t, s0) => group([group([fish(-40, h * y, s * u, body, fin, random())], drift(3.5 + random() * 2, random() * 3, 0, 7))], { class: "cl-go", style: go({ dx: w + 100, dy: (random() - 0.5) * h * 0.14, t, s: s0 }) });
    return [
      svg("defs", {}, [
        down("oc-water", [[0, tone(0.72, 0.1, 222, 30)], [0.25, tone(0.53, 0.11, 230, 36)], [0.65, tone(0.33, 0.1, 245, 36)], [1, tone(0.2, 0.07, 260, 34)]]),
        down("oc-ray", [[0, "#fff", 0.5], [0.5, tone(0.9, 0.05, 225, 20), 0.16], [1, tone(0.9, 0.05, 225, 20), 0]]),
        round("oc-glow", [[0, "#fff", 0.7], [0.4, tone(0.88, 0.07, 225, 25), 0.3], [1, tone(0.8, 0.09, 225, 25), 0]]),
        down("oc-sand", [[0, tone(0.66, 0.06, 110, 26)], [1, tone(0.36, 0.06, 220, 30)]]),
      ]),
      rect(0, 0, w, h, url("oc-water")),
      oval(lit.x, 0, 330 * u, 120 * u, url("oc-glow"), { class: "cl-glow", style: beat(4, 0, 0.7) }),
      // La surface, vue d'en dessous.
      ...times(3, (i) => line(`M0 ${n1((5 + i * 8) * u)}${times(w / 60 + 3, () => `q15 ${n1((5 - i) * u)} 30 0t30 0`).join("")}`, "#fff", 2.4 - i * 0.6, { "stroke-opacity": 0.4 - i * 0.1, class: "cv-slide", style: `--t:${4 + i * 2}s;--late:0s;--dx:-60px` })),
      // Les rayons partent du point le plus clair.
      ...times(9, (i) => { const [x, wide, lean] = [lit.x + (i - 4) * 58 * u + random() * 24, (12 + random() * 30) * u, (i - 4) * 34 * u]; return path(`M${n1(x)} -6h${n1(wide)}l${n1(lean + wide * 1.6)} ${n1(h * 0.86)}h${n1(-wide * 3.4)}z`, url("oc-ray"), { class: "cl-glow", style: beat(2.6 + random() * 3, random() * 5, 0.2) }); }),
      group([group(WHALE.map((shape, i) => path(shape, [tone(0.36, 0.09, 245, 36), tone(0.3, 0.08, 245, 36), tone(0.52, 0.08, 230, 34)][i])).concat(line("M97 8Q76 8 62 1", tone(0.24, 0.07, 250, 30), 1.4), disc(66, -5, 2, "#0d141c")), { transform: `translate(-150 ${n1(h * 0.36)}) scale(${n1(u * 0.95)})` })], { class: "cl-go", style: go({ dx: w + 300, dy: -h * 0.06, t: 95, s: 0.62 }), opacity: 0.8 }),
      path(far.d, tone(0.36, 0.09, 238, 36)),
      ...times(w / 60, (i) => { const x = i * 60 + random() * 40; return kelp(x, far.at(x) + 8, (40 + random() * 55) * u, tone(0.34, 0.09, 215, 34), i); }),
      school(16, 0.42, 5.4, tone(0.84, 0.07, 228, 40), 34, 0.55), school(12, 0.62, 4.6, tone(0.66, 0.09, 228, 34), 44, 0.3),
      path(mid.d, tone(0.27, 0.08, 245, 34)),
      ...reef.map((x, i) => coral(w * x + 20 * u, mid.at(w * x) + 10, (52 + random() * 30) * u, [violet, tone(0.42, 0.11, 280, 22), tone(0.46, 0.12, 350, 16)][i % 3])),
      jelly(random, a.x, a.y, 19 * u, own(0.8, 20, "max(c, min(.08, c * 8))"), 1.3), jelly(random, b.x, b.y, 13 * u, tone(0.8, 0.13, 330, 14), 0.4), jelly(random, w * 0.36, h * 0.52, 9 * u, own(0.82), 2.1),
      swimmer(0.55, 13, orange, tone(0.62, 0.18, 35, 5), 26, 0.52), swimmer(0.72, 10, mine, own(0.55), 32, 0.9), swimmer(0.24, 9, tone(0.85, 0.15, 95, 5), tone(0.7, 0.15, 75, 5), 38, 0.7), swimmer(0.64, 11, pink, tone(0.55, 0.18, 350, 8), 30, 0.12),
      path(sand.d, url("oc-sand")),
      // Le récif du premier plan.
      ...reef.flatMap((x, i) => { const [px, py] = [w * x, sand.at(w * x) + 8 * u]; return [
        ...(i % 2 ? [kelp(px - 24 * u, py, (92 + random() * 50) * u, tone(0.46, 0.12, 155, 22), i), kelp(px - 10 * u, py, (66 + random() * 40) * u, tone(0.55, 0.13, 140, 22), i + 3)] : [coral(px, py, (72 + random() * 26) * u, [pink, orange, mine][(i / 2) % 3])]),
        rock(px + 34 * u, py + 6, (19 + random() * 13) * u, tone(0.3, 0.05, 265, 26)), ...(i % 3 === 0 ? tubes(px + 48 * u, py + 6, 26 * u, tone(0.78, 0.13, 85, 8), tone(0.45, 0.1, 60, 8)) : i % 3 === 1 ? [fan(px + 32 * u, py, 29 * u, violet)] : [fan(px + 24 * u, py + 3, 24 * u, orange)]),
      ]; }),
      ...times(5, (i) => { const x = w * (0.08 + i * 0.21 + random() * 0.05), y = sand.at(x) + 17 * u; return path(`${L.sharp(times(10, (k) => { const [r, t] = [(k % 2 ? 3 : 7.5) * u, (k * 36 * Math.PI) / 180 + i]; return [x + Math.cos(t) * r, y + Math.sin(t) * r * 0.7]; }))}z`, i % 2 ? pink : orange, { "stroke-linejoin": "round" }); }),
      // Des chapelets de bulles.
      ...times(34, (i) => { const x = w * [0.045, 0.2, 0.5, 0.67, 0.86, 0.955][i % 6] + (random() - 0.5) * 22 * u; const r = (1.4 + random() * 3.6) * u; return group([disc(x, h * 0.95, r, "#fff", { "fill-opacity": 0.16, stroke: "#fff", "stroke-opacity": 0.75, "stroke-width": 1 }), disc(x - r * 0.35, h * 0.95 - r * 0.35, r * 0.24, "#fff")], { class: "cl-fade", style: go({ dx: (random() - 0.5) * 36, dy: -h * 0.92, t: 6 + random() * 7, s: random() }) }); }),
    ];
  };

  // ---------- Forêt la nuit : la lune derrière les troncs, la brume, les lucioles ----------
  const DEER = "M-34-52C-30-62-10-62 6-60 20-59 32-60 36-50 38-42 34-36 28-36 10-32-14-32-26-36-34-40-36-46-34-52zM-24-58C-34-64-40-76-42-84L-56-80C-60-80-60-85-56-87L-44-94C-38-97-33-93-32-88-29-76-20-66-8-60zM-36-93L-25-100-31-88zM-31-42-27 0-23 0-20-38zM-21-38-16 0-12 0-10-36zM22-40C24-28 30-24 28-14L30 0 34 0 33-14C36-24 38-36 37-46zM13-38C16-26 20-22 19-12L20 0 24 0 24-14C26-24 28-30 28-40zM35-52q8 2 6 11-6-2-9-6z";
  const ANTLERS = "M-38-94C-42-104-36-112-42-121M-39-103l-9-6M-38-110l7-7M-35-94C-30-104-22-108-20-119M-29-103l9-1M-24-109l-4-9";
  draw.foret = (d, place) => {
    const { w, h } = place;
    const random = randomOf(`${d.login} forest`);
    const u = unit(h);
    const floor = h > w ? h * 0.84 : h * 0.87;
    const moon = spot(place, [0.665, 0.7, 0.6, 0.55, 0.5, 0.42, 0.8], [0.42, 0.36, 0.5], 110 * u);
    const r = 46 * u;
    const night = (l, c = 0.05, part = 42) => tone(l, c, 220, part);
    // Un rang de troncs : le tronc s'évase au pied, avec des branches ; plus de place devant la lune.
    const trunks = (step, wide, color, gap, foot) => {
      let shape = "", twigs = "";
      times(w / step + 1, (i) => {
        const x = i * step + (random() - 0.5) * step * 0.8;
        if (Math.abs(x - moon.x) < gap) return;
        const [t, y] = [wide * (0.6 + random() * 0.8), foot + random() * 6];
        const lean = (random() - 0.5) * 16;
        shape += `M${n1(x + lean - t * 0.32)} -5L${n1(x - t * 0.42)} ${n1(y - t * 1.8)}Q${n1(x - t * 0.5)} ${n1(y - t * 0.3)} ${n1(x - t * 1.15)} ${n1(y + 4)}H${n1(x + t * 1.15)}Q${n1(x + t * 0.5)} ${n1(y - t * 0.3)} ${n1(x + t * 0.42)} ${n1(y - t * 1.8)}L${n1(x + lean + t * 0.32)} -5z`;
        times(4, (k) => { const [by, side, long] = [h * (0.06 + k * 0.12 + random() * 0.06), k % 2 ? 1 : -1, (26 + random() * 40) * u]; const bx = x + lean * (1 - by / y); twigs += `M${n1(bx)} ${n1(by + 8)}q${n1(side * long * 0.4)} ${n1(-2)} ${n1(side * long)} ${n1(-long * 0.42)}m${n1(-side * long * 0.45)} ${n1(long * 0.3)}q${n1(side * long * 0.2)} ${n1(long * 0.02)} ${n1(side * long * 0.36)} ${n1(long * 0.14)}`; });
      });
      return [path(shape, color), line(twigs, color, n1(Math.max(1.2, wide * 0.17)))];
    };
    // Le feuillage du haut : une masse sombre qui encadre le ciel.
    const canopy = (y, color, s) => path(times(w / (s * 0.085), () => { const x = random() * w; const low = y + s * (0.3 + 0.32 * Math.sin(x / (s * 1.7)) + 0.2 * Math.sin(x / (s * 0.6))) * (h > w ? 1.3 : 1); const [px, py, a, r] = [x, low * (0.35 + random() * 0.75), random() * 3.14, s * (0.09 + random() * 0.12)]; const [dx, dy] = [Math.cos(a) * r, Math.sin(a) * r]; return `M${n1(px - dx)} ${n1(py - dy)}Q${n1(px - dy)} ${n1(py + dx)} ${n1(px + dx)} ${n1(py + dy)}Q${n1(px + dy)} ${n1(py - dx)} ${n1(px - dx)} ${n1(py - dy)}z`; }).join("") + `M-9 -9H${w + 9}V${n1(y)}H-9z`, color);
    const mist = (y, count, opacity) => times(count, (i) => oval(w * ((i + 0.5) / count) + (random() - 0.5) * 90, h * y + (random() - 0.5) * 14, w * 0.2 + 60, 24 * u, url("fo-mist"), { "fill-opacity": opacity, ...drift(17 + i * 4 + random() * 6, random() * 30, 60 + random() * 50, 3) }));
    const fern = (x, y, s, color) => group(times(7, (i) => { const side = (i - 3) / 3; const [ex, ey] = [x + side * s, y - s * (0.95 - Math.abs(side) * 0.55)]; return line(`M${n1(x)} ${n1(y)}Q${n1(x + side * s * 0.3)} ${n1(y - s * 0.75)} ${n1(ex)} ${n1(ey)}${times(5, (k) => { const q = (k + 1.5) / 7; const px = x + (ex - x) * q ** 1.25, py = y - (y - ey) * Math.sin(q * 1.57) * 1.02; return `M${n1(px)} ${n1(py)}l${n1(side * 3 - 3.4)} ${n1(s * 0.13 * (1.2 - q))}M${n1(px)} ${n1(py)}l${n1(side * 3 + 3.4)} ${n1(s * 0.13 * (1.2 - q))}`; }).join("")}`, color, 1.5); }), { class: "cl-sway", style: sway(x, y, 1.6, 3 + random() * 2, random() * 4) });
    const mushroom = (x, y, s) => [disc(x, y - s, s * 3.4, url("fo-light"), { class: "cl-glow", style: beat(2.4 + random() * 2, random() * 3, 0.45) }), path(`M${n1(x - s * 0.17)} ${n1(y)}q${n1(s * 0.1)} ${n1(-s * 0.6)} 0 ${n1(-s * 0.9)}h${n1(s * 0.34)}q${n1(-s * 0.1)} ${n1(s * 0.5)} 0 ${n1(s * 0.9)}z`, own(0.88, 0, "min(c, .05)")), path(`M${n1(x - s * 0.75)} ${n1(y - s * 0.78)}q${n1(s * 0.1)} ${n1(-s * 0.85)} ${n1(s * 0.75)} ${n1(-s * 0.85)}t${n1(s * 0.75)} ${n1(s * 0.85)}q${n1(-s * 0.75)} ${n1(s * 0.24)} ${n1(-s * 1.5)} 0z`, own(0.76)), ...[[-0.3, 1.1], [0.15, 1.32], [0.42, 1.02]].map(([dx, dy]) => disc(x + dx * s, y - dy * s, s * 0.09, "#fff"))];
    const deer = { x: moon.x + 8 * u, y: floor + 3 };
    const perch = { x: w * (h > w ? 0.9 : 0.955), y: h * (h > w ? 0.44 : 0.32) };
    const near = night(0.09, 0.025, 34);
    return [
      svg("defs", {}, [
        down("fo-sky", [[0, night(0.22, 0.07)], [0.55, night(0.4, 0.09)], [1, night(0.52, 0.08)]]),
        round("fo-moon", [[0, "#f4fbf6", 0.75], [0.28, night(0.8, 0.07, 50), 0.38], [1, night(0.6, 0.08, 50), 0]]),
        round("fo-mist", [[0, night(0.82, 0.05, 40), 0.75], [1, night(0.7, 0.05, 40), 0]]),
        round("fo-light", [[0, own(0.86), 0.6], [1, own(0.8), 0]]),
        round("fo-fly", [[0, "#f6ffb8", 0.95], [0.22, "#e3f36a", 0.5], [1, "#c9e34a", 0]]),
      ]),
      rect(0, 0, w, h, url("fo-sky")),
      ...stars(random, { w, h: h * 0.5, count: w / 14, color: "#fff" }),
      disc(moon.x, moon.y, r * 4.4, url("fo-moon"), { class: "cl-glow", style: beat(7, 0, 0.75) }),
      disc(moon.x, moon.y, r, "#eef6ee"),
      ...[[-0.42, -0.3, 0.2], [0.2, -0.5, 0.12], [0.36, 0.12, 0.26], [-0.2, 0.34, 0.15], [-0.6, 0.16, 0.09]].map(([x, y, s]) => disc(moon.x + x * r, moon.y + y * r, s * r, "#c9d8d2", { "fill-opacity": 0.7 })),
      ...trunks(30 * u, 6 * u, night(0.42, 0.07), 34 * u, h * 0.76), rect(0, h * 0.74, w, h * 0.3, night(0.42, 0.07)), ...mist(0.72, 6, 0.75),
      ...trunks(58 * u, 11 * u, night(0.28, 0.06), 58 * u, h * 0.81), rect(0, h * 0.8, w, h * 0.3, night(0.28, 0.06)), canopy(9 * u, night(0.28, 0.06), 62 * u), ...mist(0.79, 5, 0.6),
      group([...DEER.split("z").filter(Boolean).map((part) => path(`${part}z`, night(0.12, 0.03, 34))), line(ANTLERS, night(0.12, 0.03, 34), 2.2)], { transform: `translate(${n1(deer.x)} ${n1(deer.y)}) scale(${n1(u * 0.8)})` }),
      ...trunks(118 * u, 20 * u, night(0.17, 0.04, 38), 86 * u, floor), canopy(4 * u, night(0.17, 0.04, 38), 50 * u),
      path(hill(random, { w, y: floor, high: 5 * u, long: 420, floor: h + 4 }).d, night(0.14, 0.035, 36)),
      ...mist(0.93, 4, 0.28),
      // Un hibou sur sa branche, qui cligne des yeux.
      line(`M${w + 6} ${n1(perch.y + 24 * u)}Q${n1(perch.x + 20 * u)} ${n1(perch.y + 15 * u)} ${n1(perch.x - 46 * u)} ${n1(perch.y + 22 * u)}M${n1(perch.x - 14 * u)} ${n1(perch.y + 19 * u)}q${n1(-12 * u)} ${n1(9 * u)} ${n1(-26 * u)} ${n1(12 * u)}`, near, n1(5 * u)),
      path("M-13 20C-18 4-15-12-12-22L-13-31-5-25Q0-27 5-25L13-31 12-22C15-12 18 4 13 20Q0 26-13 20z", near, { transform: `translate(${n1(perch.x)} ${n1(perch.y)}) scale(${n1(u * 0.95)})` }),
      ...[-1, 1].map((side) => group([disc(perch.x + side * 5.4 * u, perch.y - 16 * u, 4.5 * u, "#ffd75e"), disc(perch.x + side * 5.4 * u, perch.y - 16 * u, 2.1 * u, "#14120a")], { class: "cl-blink", style: `--t:5s;--late:-2s;transform-origin:${n1(perch.x)}px ${n1(perch.y - 16 * u)}px` })),
      ...times(w / 74, (i) => { const x = i * 74 + random() * 50; return fern(x, floor + (14 + random() * 14) * u, (24 + random() * 18) * u, night(0.24, 0.06, 40)); }),
      ...[0.03, 0.045, 0.31, 0.545, 0.56, 0.715, 0.73, 0.742, 0.93, 0.955].flatMap((x, i) => mushroom(w * x, floor + (12 + (i % 3) * 7) * u, (7 + (i * 5) % 6) * u)),
      // Les lucioles : elles errent, et chacune s'allume à son rythme.
      ...times(clamp(w / 32, 20, 42), (i) => { const [x, y] = [random() * w, h * (0.3 + random() * 0.62)]; const s = (5 + random() * 8) * u; return group([group([disc(x, y, s, url("fo-fly")), disc(x, y, 1.5 * u, "#fdffe0")], { class: "cl-glow", style: beat(1 + random() * 2, random() * 3, 0.05) })], { class: "cl-wander", style: `--t:${n1(8 + random() * 9)}s;--late:-${n1(random() * 15)}s;--dx:${n1((random() - 0.5) * 120)}px;--dy:${n1((random() - 0.5) * 60)}px` }); }),
    ];
  };
})();
