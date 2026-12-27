// Bannières animées : désert, volcan, ville sous la pluie, planètes. Outils : lands-tools.js.
(() => {
  const I42 = globalThis.I42;
  const { svg } = I42.dom;
  const { randomOf } = I42.coverMath;
  const { draw } = I42.covers;
  const L = I42.lands;
  const { n1, times, clamp, tone, own, down, round, url, path, line, disc, oval, rect, group, soft, sharp, go, sway, beat, sheet, crumble, hill, stars, spot } = L;
  const unit = (h) => clamp(h, 220, 380) / 290;
  const drift = (t, late, dx, dy = 0) => ({ class: "cv-drift", style: `--t:${n1(t)}s;--late:${n1(-late)}s;--dx:${n1(dx)}px;--dy:${n1(dy)}px` });

  // ---------- Désert : une caravane marche sur la crête, devant un grand soleil ----------
  const CAMEL = "M-27-35C-31-46-23-51-15-50-11-63 2-65 7-52 14-50 20-49 24-45 30-43 33-50 35-58 36-65 40-69 46-69L55-67C58-65 57-61 53-60L45-59C43-48 39-36 28-31 14-27-10-27-22-30z";
  function camel(random, x, y, s, dark, cloth, rider) {
    const at = (px, py) => [x + px * s, y + py * s];
    const leg = (px, late) => { const [lx, ly] = at(px, -34); return path(`M${n1(lx - 3 * s)} ${n1(ly)}h${n1(6 * s)}l${n1(-1.6 * s)} ${n1(34 * s)}h${n1(-3 * s)}z`, dark, { class: "cl-lean", style: sway(lx, ly, 11, 0.95, late) }); };
    const scale = { transform: `translate(${n1(x)} ${n1(y)}) scale(${s.toFixed(2)})` };
    return [
      leg(-19, 0), leg(-13, 0.95), leg(20, 0.5), leg(26, 1.45),
      group([path(CAMEL, dark), line("M-27-42q-5 6-3 15", dark, 2), path("M-13-51C-8-64 1-64 5-53L10-37H-15z", cloth), line("M-14-41H9", "#fff", 1.6, { "stroke-opacity": 0.7 }),
        ...(rider ? [path("M-9-58q5-20 9-20t7 20q-8 5-16 0z", dark), disc(-0.5, -82, 4.6, dark), path("M-6-83q5-8 11-1l3 8-6-4z", cloth)] : [path("M-14-60h16v11h-16z", dark)])], scale),
    ];
  }
  function palm(random, x, y, s, bark, leaves) {
    const [tx, ty] = [x + s * 0.2, y - s];
    return [
      path(`M${n1(x - s * 0.045)} ${n1(y + 3)}Q${n1(x)} ${n1(y - s * 0.6)} ${n1(tx - s * 0.02)} ${n1(ty)}h${n1(s * 0.045)}Q${n1(x + s * 0.09)} ${n1(y - s * 0.55)} ${n1(x + s * 0.05)} ${n1(y + 3)}z`, bark),
      ...times(9, (i) => { const a = -200 + i * 27.5 + random() * 8; const [ex, ey] = [tx + Math.cos((a * Math.PI) / 180) * s * 0.5, ty + Math.sin((a * Math.PI) / 180) * s * 0.3 + s * 0.13]; return path(`M${n1(tx)} ${n1(ty)}Q${n1((tx + ex) / 2)} ${n1(Math.min(ty, ey) - s * 0.2)} ${n1(ex)} ${n1(ey)}Q${n1((tx + ex) / 2)} ${n1(Math.min(ty, ey) - s * 0.05)} ${n1(tx)} ${n1(ty)}z`, leaves[i % 2], { class: "cl-lean", style: sway(tx, ty, 3.5, 2 + random() * 1.4, random() * 3) }); }),
      disc(tx, ty + s * 0.03, s * 0.035, bark),
    ];
  }
  draw.desert = (d, place) => {
    const { w, h } = place;
    const random = randomOf(`${d.login} desert`);
    const u = unit(h);
    const ground = h > w ? h * 0.6 : h * 0.6;
    const sun = spot(place, [0.655, 0.7, 0.6, 0.55, 0.45, 0.35], [(ground - 48 * u) / h], 110 * u);
    // Une dune : le versant éclairé, puis l'ombre qui descend de la crête en courbe.
    const dune = (x, y, half, floor, lit, dark) => {
      const side = x < sun.x ? 1 : -1;
      const flank = (dir) => `${n1(x + dir * half * 0.3)} ${n1(y + (floor - y) * 0.16)} ${n1(x + dir * half * 0.55)} ${n1(y + (floor - y) * 0.78)} ${n1(x + dir * half)} ${n1(floor)}`;
      return [
        path(`M${n1(x)} ${n1(y)}C${flank(-1)}H${n1(x + half)}C${n1(x + half * 0.55)} ${n1(y + (floor - y) * 0.78)} ${n1(x + half * 0.3)} ${n1(y + (floor - y) * 0.16)} ${n1(x)} ${n1(y)}z`, lit),
        path(`M${n1(x)} ${n1(y)}C${flank(-side)}H${n1(x + side * half * 0.16)}C${n1(x + side * half * 0.3)} ${n1(y + (floor - y) * 0.7)} ${n1(x - side * half * 0.16)} ${n1(y + (floor - y) * 0.42)} ${n1(x)} ${n1(y)}z`, dark),
      ];
    };
    const mesa = (x, s, high, color, shade) => { const top = ground - high; const edge = crumble(random, [[x - s, ground + 4], [x - s * 0.78, ground - high * 0.42], [x - s * 0.6, ground - high * 0.5], [x - s * 0.55, top], [x + s * 0.5, top + 2], [x + s * 0.56, ground - high * 0.5], [x + s * 0.8, ground - high * 0.4], [x + s, ground + 4]], 0.09, 3); return [path(`${sharp(edge)}z`, color), line([0.72, 0.6, 0.5].map((k) => `M${n1(x - s * 0.54)} ${n1(ground - high * k)}h${n1(s * 1.06)}`).join(""), shade, 1.6, { "stroke-opacity": 0.45 })]; };
    const step = w > h ? 230 * u : 170 * u;
    const row = (y, high, wide, floor, lit, dark) => [rect(-5, floor - 2, w + 10, h - floor + 8, lit), ...times(w / (step * wide) + 2, (i) => dune(i * step * wide + (random() - 0.5) * 60 * u, y - random() * high, step * wide * (0.72 + random() * 0.3), floor, lit, dark)).flat()];
    // La crête où marche la caravane : une longue pente douce et droite.
    const [from, to] = [ground + 40 * u, ground + 22 * u];
    const crest = (x) => from + ((to - from) * x) / w;
    const front = hill(random, { w, y: h * (h > w ? 0.84 : 0.87), high: 13 * u, long: 700, floor: h + 4 });
    const [dark, cloth] = [tone(0.2, 0.05, 20, 18), own(0.68)];
    const caravan = times(5, (i) => camel(random, -46 * u - i * 72 * u, from + 2 + i * 72 * u * ((from - to) / w), (0.86 - (i % 2) * 0.07) * u, dark, i % 2 ? tone(0.72, 0.15, 70, 6) : cloth, i === 0 || i === 3)).flat();
    const wind = (count, y0, y1, long, t, opacity, color) => { const period = w + 200; let dd = ""; times(count, () => { const [x, y, s] = [random() * period, y0 + random() * (y1 - y0), long * (0.4 + random())]; dd += `M${n1(x)} ${n1(y)}q${n1(s / 2)} -3 ${n1(s)} 0M${n1(x - period)} ${n1(y)}q${n1(s / 2)} -3 ${n1(s)} 0`; }); return line(dd, color, 1.3, { "stroke-opacity": opacity, class: "cl-go", style: go({ dx: period, t }) }); };
    const oasis = w * (h > w ? 0.86 : 0.945);
    return [
      svg("defs", {}, [
        down("ds-sky", [[0, tone(0.36, 0.1, 285, 52)], [0.4, tone(0.58, 0.13, 350, 34)], [0.75, tone(0.78, 0.14, 45, 10)], [1, tone(0.88, 0.12, 75, 6)]]),
        round("ds-glow", [[0, tone(0.96, 0.1, 90, 0), 0.9], [0.3, tone(0.86, 0.15, 65, 6), 0.42], [1, tone(0.75, 0.15, 40, 10), 0]]),
        down("ds-sun", [[0, tone(0.97, 0.09, 95, 0)], [1, tone(0.82, 0.17, 55, 6)]]),
        down("ds-crest", [[0, tone(0.68, 0.14, 52, 8)], [1, tone(0.42, 0.11, 30, 14)]], { y2: 0.6 }),
        down("ds-front", [[0, tone(0.5, 0.12, 40, 12)], [1, tone(0.25, 0.07, 15, 18)]]),
      ]),
      rect(0, 0, w, ground + 34 * u, url("ds-sky")),
      group(stars(random, { w, h: h * 0.28, count: w / 18, color: "#fff" }), { opacity: 0.75 }),
      disc(sun.x, sun.y, 210 * u, url("ds-glow"), { class: "cl-glow", style: beat(6, 0, 0.75) }), disc(sun.x, sun.y, 50 * u, url("ds-sun")),
      ...times(5, (i) => rect(w * (0.05 + i * 0.21) + random() * 60, ground - (62 + random() * 88) * u, (90 + random() * 130) * u, (2.5 + random() * 3) * u, tone(0.86, 0.12, 50, 10), { rx: 3, "fill-opacity": 0.4, ...drift(30 + i * 6, random() * 40, 30) })),
      ...mesa(w * 0.31, 74 * u, 74 * u, tone(0.52, 0.12, 15, 20), tone(0.4, 0.1, 5, 20)), ...mesa(w * 0.42, 42 * u, 50 * u, tone(0.57, 0.12, 22, 18), tone(0.45, 0.1, 5, 20)), ...mesa(w * 0.84, 96 * u, 82 * u, tone(0.52, 0.12, 15, 20), tone(0.4, 0.1, 5, 20)), ...mesa(w * 0.11, 60 * u, 58 * u, tone(0.57, 0.12, 22, 18), tone(0.45, 0.1, 5, 20)),
      ...row(ground - 4 * u, 20 * u, 1, ground + 28 * u, tone(0.79, 0.13, 65, 7), tone(0.6, 0.13, 35, 12)),
      group(caravan, { class: "cl-go", style: go({ dx: w + 440 * u, dy: (to - from) * (1 + (440 * u) / w), t: 110, s: 0.55 }) }),
      path(`M-5 ${n1(crest(0))}L${n1(w + 5)} ${n1(crest(w))}V${h + 5}H-5z`, url("ds-crest")),
      line(times(9, (i) => `M${n1(w * 0.02 * i)} ${n1(crest(0) + (9 + i * 8) * u)}${times(w / 90 + 1, () => `q22 ${n1(-3 * u)} 45 0t45 ${n1(-1.3 * u)}`).join("")}`).join(""), tone(0.84, 0.12, 70, 6), 1.2, { "stroke-opacity": 0.3 }),
      // L'oasis : des palmiers au bord de l'eau.
      oval(oasis + 4 * u, front.at(oasis) - 4 * u, 62 * u, 7 * u, own(0.62)), oval(oasis - 8 * u, front.at(oasis) - 6 * u, 30 * u, 2 * u, "#fff", { "fill-opacity": 0.55, class: "cl-glow", style: beat(2) }),
      ...[[-34, 84], [30, 66], [2, 118]].flatMap(([x, s]) => palm(random, oasis + x * u, front.at(oasis) + 2, s * u, tone(0.27, 0.06, 35, 14), [tone(0.33, 0.09, 150, 24), tone(0.43, 0.11, 140, 24)])),
      path(front.d, url("ds-front")),
      line(times(5, (i) => soft(times(w / 40 + 2, (k) => [k * 40, front.at(k * 40) + (8 + i * 8) * u + Math.sin(k * 1.7 + i) * 2]))).join(""), tone(0.68, 0.13, 50, 8), 1.2, { "stroke-opacity": 0.3 }),
      wind(26, ground - 6 * u, h * 0.8, 46 * u, 9, 0.45, tone(0.94, 0.08, 80, 4)), wind(18, h * 0.76, h * 0.98, 80 * u, 5.5, 0.4, tone(0.9, 0.1, 70, 4)),
    ];
  };

  // ---------- Volcan : la nuit, une éruption et des coulées ----------
  draw.volcan = (d, place) => {
    const { w, h } = place;
    const random = randomOf(`${d.login} volcano`);
    const u = unit(h);
    const base = h > w ? h * 0.76 : h * 0.86;
    const place0 = spot(place, [0.645, 0.67, 0.6, 0.55, 0.5, 0.42], [0.45], 170 * u, h * 0.62);
    const [x, top, rim] = [place0.x, base - 168 * u, 25 * u];
    const [hot, warm, deep] = [tone(0.93, 0.14, 95, 0), tone(0.74, 0.19, 52, 0), tone(0.55, 0.21, 32, 0)];
    // Un flanc creusé, raide en haut et étalé en bas.
    const flank = (dir) => crumble(random, times(8, (i) => { const k = i / 7; return [x + dir * (rim + (k ** 1.75) * 285 * u), top + (base + 8 - top) * k]; }), 0.13, 2);
    const [left, right] = [flank(-1), flank(1)];
    const cone = `${sharp([...[...left].reverse(), [x - rim * 0.4, top + 7 * u], [x + rim * 0.35, top + 5 * u], ...right])}z`;
    // Une coulée : quatre épaisseurs, la plus chaude au milieu, et des plaques qui descendent.
    // La lave coule : quatre séries de traits s'allument l'une après l'autre. Faire courir un seul trait obligerait à tout repeindre.
    const river = (points, wide, t) => { const way = soft(points); return [line(way, deep, n1(wide * 1.9), { "stroke-opacity": 0.5 }), line(way, deep, n1(wide * 1.2)), line(way, warm, n1(wide * 0.8)), ...times(4, (i) => line(way, hot, n1(wide * 0.34), { "stroke-dasharray": "13 47", "stroke-dashoffset": -15 * i, class: "cl-glow", style: `${beat(t / 2, ((4 - i) * t) / 4, 0.1)};opacity:${i % 2 ? 0.35 : 1}` }))]; };
    const flow = (offset, spread, end) => times(9, (i) => { const k = i / 8; return [x + offset * u + spread * u * k ** 1.5 + Math.sin(k * 11 + offset) * 7 * u * k, top + 4 * u + (end - top) * k]; });
    const mountains = (y, high, color) => path(`${sharp(crumble(random, times(w / (90 * u) + 2, (i) => [i * 90 * u, y - (i % 2 ? high : high * 0.35) * (0.6 + random() * 0.6)]), 0.22, 3))}V${h}H0z`, color);
    const lake = h > w ? h * 0.85 : h * 0.9;
    const crag = (cx, s, high) => path(`${sharp(crumble(random, [[cx - s, h + 6], [cx - s * 0.72, h - high * 0.5], [cx - s * 0.3, h - high], [cx + s * 0.05, h - high * 0.62], [cx + s * 0.38, h - high * 0.82], [cx + s, h + 6]], 0.2, 3))}z`, url("vo-rock"));
    const puff = (i) => { const s = (24 + random() * 24) * u; const go0 = go({ dx: (30 + random() * 130) * u, dy: -(70 + random() * 90) * u, t: 11 + random() * 6, s: random() }); return group([disc(x + (random() - 0.5) * 34 * u, top - 6 * u, s, url(i % 3 ? "vo-smoke" : "vo-ash"))], { class: "cl-grow", style: go0 }); };
    const bolt = (bx, by, t, late) => line(sharp(crumble(random, [[bx, by], [bx + (random() - 0.5) * 50 * u, by + 34 * u], [bx + (random() - 0.5) * 60 * u, by + 74 * u]], 0.5, 3)), own(0.92, 0, "min(c, .1)"), 1.8, { class: "cl-lightning", style: `--t:${t}s;--late:-${late}s` });
    return [
      svg("defs", {}, [
        down("vo-sky", [[0, tone(0.16, 0.06, 290, 55)], [0.5, tone(0.33, 0.1, 310, 48)], [1, tone(0.55, 0.16, 25, 16)]], { y2: 0.85 }),
        round("vo-glow", [[0, warm, 0.95], [0.25, deep, 0.5], [1, deep, 0]]),
        round("vo-smoke", [[0, tone(0.42, 0.06, 330, 34), 0.95], [0.6, tone(0.3, 0.05, 310, 34), 0.6], [1, tone(0.24, 0.05, 300, 34), 0]]),
        round("vo-ash", [[0, tone(0.66, 0.15, 40, 8), 0.9], [0.55, tone(0.42, 0.11, 20, 18), 0.6], [1, tone(0.3, 0.06, 330, 30), 0]]),
        down("vo-cone", [[0, tone(0.36, 0.09, 25, 10)], [0.35, tone(0.25, 0.05, 330, 26)], [1, tone(0.15, 0.04, 300, 28)]]),
        down("vo-rock", [[0, tone(0.24, 0.04, 320, 26)], [1, tone(0.09, 0.02, 300, 20)]]),
        down("vo-lake", [[0, hot], [0.3, warm], [1, deep]]),
      ]),
      rect(0, 0, w, h, url("vo-sky")),
      ...stars(random, { w, h: h * 0.5, count: w / 16, color: "#fff" }),
      disc(x, top, 235 * u, url("vo-glow"), { class: "cl-glow", style: beat(1.7, 0, 0.66) }),
      mountains(base - 8 * u, 62 * u, tone(0.27, 0.07, 320, 34)), mountains(base + 6 * u, 40 * u, tone(0.2, 0.05, 310, 32)),
      ...times(17, puff), bolt(x + 44 * u, top - 88 * u, 7, 2), bolt(x + 92 * u, top - 72 * u, 9, 6.6), bolt(x - 20 * u, top - 92 * u, 11, 4),
      // La gerbe : des gouttes de lave en cloche.
      ...times(34, (i) => { const s = (1.3 + random() * 2.5) * u; return disc(x + (random() - 0.5) * rim, top + 5 * u, s, i % 3 ? warm : hot, { class: "cl-arc", style: go({ dx: (random() - 0.5) * 190 * u, dy: -(38 + random() * 74) * u, t: 1.5 + random() * 1.5, s: random() }) }); }),
      path(cone, url("vo-cone")),
      line(times(16, (i) => { const [dir, k] = [i % 2 ? 1 : -1, 0.16 + random() * 0.6]; const px = x + dir * (rim * 0.6 + random() * k ** 1.75 * 250 * u), py = top + (base - top) * k; return `M${n1(px)} ${n1(py)}l${n1(dir * 9 * u * (0.5 + k))} ${n1((18 + random() * 20) * u)}`; }).join(""), tone(0.1, 0.03, 310, 20), 2.4, { "stroke-opacity": 0.55 }),
      oval(x, top + 5 * u, rim * 0.95, 5.5 * u, hot, { class: "cl-glow", style: beat(0.7, 0, 0.7) }),
      ...river(flow(-4, -92, base + 14 * u), 7 * u, 2.6), ...river(flow(6, 74, base + 14 * u), 8.5 * u, 2.2), ...river(flow(1, -8, base - 30 * u), 5 * u, 3), ...river([[x + 34 * u, base - 74 * u], [x + 62 * u, base - 46 * u], [x + 122 * u, base - 24 * u], [x + 150 * u, base + 12 * u]], 4.5 * u, 3.2),
      // Le lac de lave et ses plaques refroidies.
      rect(0, base - 26 * u, w, 60 * u, url("vo-glow"), { "fill-opacity": 0.4 }),
      path(`M0 ${n1(lake)}${times(w / 80 + 1, () => `q20 ${n1(-4 * u)} 40 0t40 0`).join("")}V${h + 4}H0z`, url("vo-lake")),
      ...times(w / 30, () => { const [px, k] = [random() * w, random()]; const s = (12 + k * 26) * u; const py = lake + 6 * u + k * (h - lake); return path(`M${n1(px - s)} ${n1(py)}l${n1(s * 0.4)} ${n1(-s * 0.18)}l${n1(s * 0.7)} ${n1(s * 0.03)}l${n1(s * 0.8)} ${n1(s * 0.12)}l${n1(-s * 0.35)} ${n1(s * 0.2)}l${n1(-s * 0.95)} ${n1(s * 0.02)}z`, tone(0.2, 0.05, 20, 12), drift(8 + random() * 8, random() * 12, 14 + random() * 14)); }),
      crag(w * 0.03, 95 * u, 104 * u), crag(w * 0.985, 105 * u, 150 * u), crag(w * 0.83, 84 * u, 56 * u), ...(w > h ? [crag(w * 0.4, 100 * u, 50 * u), crag(w * 0.52, 60 * u, 34 * u)] : []),
      ...times(w / 24, (i) => { const s = (0.9 + random() * 1.9) * u; return disc(random() * w, h * (0.8 + random() * 0.2), s, i % 3 ? warm : hot, { class: "cl-fade", style: go({ dx: (20 + random() * 90) * u, dy: -h * (0.4 + random() * 0.5), t: 6 + random() * 7, s: random() }) }); }),
    ];
  };

  // ---------- Pluie : une rue la nuit, les lumières se reflètent au sol ----------
  draw.pluie = (d, place) => {
    const { w, h } = place;
    const random = randomOf(`${d.login} rain`);
    const u = unit(h);
    const street = h > w ? h * 0.8 : h * 0.81;
    const night = (l, c = 0.05, part = 40) => tone(l, c, 262, part);
    const amber = tone(0.85, 0.13, 78, 4);
    const lamps = [];
    // Une rangée d'immeubles ; lit : la part de fenêtres allumées.
    const block = (low, high, wide, color, lit, glow) => {
      let walls = "", on = "", cool = "";
      for (let x = -10; x < w; ) {
        const [bw, bh] = [(wide * (0.7 + random() * 0.7)) * u, (low + random() ** 1.4 * (high - low)) * u];
        const y = street - bh;
        walls += random() < 0.3 ? `M${n1(x)} ${n1(street + 2)}V${n1(y + 10 * u)}h${n1(bw * 0.2)}V${n1(y)}h${n1(bw * 0.6)}v${n1(10 * u)}h${n1(bw * 0.2)}V${n1(street + 2)}z` : `M${n1(x)} ${n1(street + 2)}V${n1(y)}h${n1(bw + 1)}V${n1(street + 2)}z`;
        if (random() < 0.35) walls += `M${n1(x + bw * 0.4)} ${n1(y + 1)}v${n1(-18 * u)}h1.6v${n1(18 * u)}z`;
        if (lit) {
          const [cw, ch] = [7.5 * u, 11.5 * u];
          const cols = Math.floor((bw - 8 * u) / cw);
          const inset = (bw - cols * cw) / 2;
          times((bh - 34 * u) / ch, (r) => times(cols, (c) => { if (random() > lit) return; const one = `M${n1(x + inset + c * cw + 1.4 * u)} ${n1(y + 13 * u + r * ch)}h${n1(4.4 * u)}v${n1(6.4 * u)}h${n1(-4.4 * u)}z`; if (random() < 0.68) on += one; else cool += one; }));
        }
        x += bw + (lit ? 3 * u * random() : 0);
      }
      return [path(walls, color), ...(lit ? [path(on, amber, { "fill-opacity": glow }), path(cool, own(0.8), { "fill-opacity": glow })] : [])];
    };
    // Une enseigne sans texte : un cadre et un signe, avec son halo et son reflet.
    const sign = (x, y, s, color, shape, late) => { lamps.push([x, s * 1.1, color, 0.6]); return group([oval(x, y, s * 2.6, s * 2.6, color, { "fill-opacity": 0.12 }), rect(x - s * 0.8, y - s, s * 1.6, s * 2, night(0.14, 0.04), { rx: 4 }), rect(x - s * 0.8, y - s, s * 1.6, s * 2, "none", { rx: 4, stroke: color, "stroke-width": n1(s * 0.13) }), line(shape, color, 2.2, { transform: `translate(${n1(x)} ${n1(y)}) scale(${n1(s / 10)})` })], { class: "cl-neon", style: `--t:7s;--late:-${late}s` }); };
    const lamp = (x) => { lamps.push([x, 20 * u, amber, 1]); const top = street - 92 * u; return [path(`M${n1(x + 16 * u)} ${n1(top + 4)}L${n1(x - 26 * u)} ${n1(street + 12 * u)}H${n1(x + 60 * u)}z`, url("pl-cone")), line(`M${n1(x)} ${n1(street + 8 * u)}V${n1(top + 10 * u)}q0 ${n1(-10 * u)} ${n1(16 * u)} ${n1(-10 * u)}`, night(0.1, 0.02), n1(2.8 * u)), disc(x + 16 * u, top + 2 * u, 26 * u, url("pl-halo")), oval(x + 16 * u, top + 2 * u, 6.5 * u, 2.8 * u, "#fff3d2")]; };
    const car = (y, s, dir, color, t, s0) => {
      const m = (px, py) => `${n1(dir * px * s)} ${n1(y + py * s)}`;
      const glow = (px, c, wide) => oval(dir * px * s, y + 9 * s, wide * s, 3 * s, c, { "fill-opacity": 0.4 });
      return group([group([
        path(`M${m(31, -9)}L${m(120, -2)}L${m(120, 8)}L${m(31, -5)}z`, url(dir > 0 ? "pl-beam" : "pl-beam2")),
        path(`M${m(-33, -3)}Q${m(-34, -12)} ${m(-24, -13)}Q${m(-14, -23)} ${m(-4, -23)}Q${m(10, -23)} ${m(17, -13)}Q${m(33, -12)} ${m(33, -4)}L${m(32, 0)}H${n1(-32 * dir * s)}z`, color),
        path(`M${m(-17, -13)}Q${m(-11, -20)} ${m(-4, -20)}V${n1(y - 13 * s)}zM${m(-1, -20)}Q${m(8, -20)} ${m(13, -13)}H${n1(-dir * s)}z`, amber, { "fill-opacity": 0.5 }),
        ...[-20, 20].map((px) => disc(dir * px * s, y - 0.5 * s, 5.4 * s, "#0b0d12")), disc(dir * 32 * s, y - 7 * s, 2.4 * s, "#fffbe6"), disc(dir * -32.5 * s, y - 8 * s, 2 * s, "#ff4b3e"),
        glow(40, "#fff1c4", 24), glow(-36, "#ff4b3e", 14),
      ], { transform: `translate(${n1(dir > 0 ? -130 * s : w + 130 * s)} 0)` })], { class: "cl-go", style: go({ dx: dir * (w + 260 * s), t, s: s0 }) });
    };
    const walker = spot(place, [0.7, 0.6, 0.54, 0.5, 0.36], [street / h - 0.06], 60 * u, 70 * u);
    const person = (x, y, s) => group([
      path("M-6-30Q0-36 6-30L8-10 4-9 5 2H1L0-9-2 2H-6L-4-10-8-10z", night(0.09, 0.03)), disc(0, -37, 4.4, night(0.09, 0.03)),
      line("M5-24V-52", night(0.09, 0.03), 1.6), path("M-21-45Q-17-66 5-67 27-66 31-45 26-49 21.500-45 17-49 12-45 8-49 5-45 1-49-4-45-8-49-12.500-45-17-49-21-45z", own(0.72)), path("M5-67Q-6-62-4-45-8-49-12.500-45-17-49-21-45-17-66 5-67z", own(0.84), { "fill-opacity": 0.55 }),
    ], { transform: `translate(${n1(x)} ${n1(y)}) scale(${n1(s)})` });
    const far = [block(90, 168, 40, night(0.36, 0.07), 0, 0), block(64, 150, 46, night(0.28, 0.06), 0.2, 0.45)];
    const near = block(58, 176, 74, night(0.17, 0.045), 0.4, 0.95);
    const mirror = group(near.map((node) => node.cloneNode(true)), { transform: `translate(0 ${n1(street * 1.55)}) scale(1 -.55)`, opacity: 0.38 });
    const lights = w > h ? [0.05, 0.24, 0.41, 0.575, 0.735, 0.92] : [0.08, 0.52, 0.86];
    const signs = [
      sign(w * 0.695, street - 74 * u, 15 * u, own(0.8, 0, "max(c, min(.06, c * 8))"), "M1.500-6L-3.500 1H0L-1.500 6 3.500-1.500H0z", 1), sign(w * 0.965, street - 88 * u, 17 * u, tone(0.7, 0.21, 350, 4), "M0 5C-9-1-4-7 0-2 4-7 9-1 0 5z", 4),
      sign(w * 0.525, street - 52 * u, 11 * u, tone(0.76, 0.17, 55, 4), "M-4-3H3V2Q3 5-.5 5T-4 2zM3-2Q6.500-2 5.500 1T3 2", 2.6), sign(w * 0.13, street - 60 * u, 13 * u, own(0.8, 60, "max(c, min(.1, c * 8))"), "M-4 4L0-5 4 4zM-2 1H2", 5.4),
    ];
    const posts = lights.flatMap((x) => lamp(w * x));
    return [
      svg("defs", {}, [
        down("pl-sky", [[0, night(0.2, 0.07, 50)], [0.6, night(0.36, 0.09, 48)], [1, tone(0.55, 0.1, 330, 34)]], { y2: 0.85 }),
        down("pl-road", [[0, night(0.27, 0.05)], [1, night(0.12, 0.03)]]),
        down("pl-cone", [[0, amber, 0.42], [1, amber, 0.03]]), round("pl-halo", [[0, "#fff0c8", 0.9], [0.3, amber, 0.4], [1, amber, 0]]),
        down("pl-beam", [[0, "#fff4cf", 0.65], [1, "#fff4cf", 0]], { x2: 1, y2: 0 }), down("pl-beam2", [[0, "#fff4cf", 0], [1, "#fff4cf", 0.65]], { x2: 1, y2: 0 }),
        down("pl-fog", [[0, night(0.6, 0.07, 44), 0], [1, night(0.62, 0.08, 44), 0.42]]),
        ...lamps.map(([, , color, strong], i) => down(`pl-wet${i}`, [[0, color, 0], [0.14, color, 0.62 * strong], [0.55, color, 0.28 * strong], [1, color, 0]])),
      ]),
      rect(0, 0, w, street + 2, url("pl-sky")),
      ...far[0], rect(0, street - 130 * u, w, 130 * u, url("pl-fog")), ...far[1], rect(0, street - 90 * u, w, 90 * u, url("pl-fog")), ...near, ...signs,
      rect(0, street, w, h - street + 2, night(0.13, 0.04)), mirror, rect(0, street, w, h - street + 2, url("pl-road"), { "fill-opacity": 0.5 }),
      ...lamps.map(([x, wide], i) => rect(x - wide * 0.3, street + 3 * u, wide, (h - street) * 0.95, url(`pl-wet${i}`), { rx: n1(wide * 0.4), class: "cl-glow", style: beat(0.9 + random(), random() * 2, 0.6) })),
      line(`M0 ${n1(street + 1)}H${w}`, night(0.45, 0.05), 2),
      sheet(random, { w, h, count: (w * h) / 2600, size: 1, color: night(0.86, 0.04, 26), dx: -46, t: 1.5, long: 13 * u, opacity: 0.35, alone: true }),
      ...posts, person(walker.x, street + 9 * u, u * 0.92),
      car(street + 17 * u, 1.1 * u, 1, own(0.5), 15, 0.62), car(street + 36 * u, 1.35 * u, -1, tone(0.42, 0.13, 25, 10), 21, 0.13),
      // Les gouttes qui éclatent sur la chaussée.
      ...times(w / 22, () => { const k = random(); return oval(random() * w, street + 8 * u + k * (h - street - 10 * u), (5 + k * 8) * u, (1.6 + k * 2.2) * u, "none", { stroke: "#fff", "stroke-opacity": 0.6, "stroke-width": 1, class: "cl-ripple", style: beat(1 + random() * 0.9, random() * 2) }); }),
      sheet(random, { w, h, count: (w * h) / 5600, size: 1.4, color: "#fff", dx: -64, t: 1, long: 21 * u, opacity: 0.38, alone: true }), sheet(random, { w, h, count: (w * h) / 17000, size: 2.1, color: "#fff", dx: -84, t: 0.72, long: 34 * u, opacity: 0.32, alone: true }),
    ];
  };

  // ---------- Planètes : une géante à anneaux, ses lunes, et l'horizon d'un monde tout près ----------
  draw.planetes = (d, place) => {
    const { w, h } = place;
    const random = randomOf(`${d.login} planets`);
    const u = unit(h);
    const space = (l, c = 0.06, part = 45) => tone(l, c, 285, part);
    const giant = spot(place, [0.655, 0.69, 0.6, 0.55, 0.45, 0.35], [0.43, 0.38, 0.48], 190 * u, 130 * u);
    const [x, y, r] = [giant.x, giant.y, 62 * u];
    const cold = spot(place, [0.955, 0.93, 0.85, 0.12], [0.24, 0.32], 60 * u);
    const small = spot(place, [0.47, 0.4, 0.33, 0.25, 0.82], [0.66, 0.5, 0.78], 44 * u);
    const tilt = -17;
    // Les bandes de la géante : des rubans ondulés qui défilent derrière un rond.
    const band = (k, high, color, i) => { const long = r * 1.6; const wave = (dir) => `${times(4, () => `q${n1((dir * long) / 4)} ${n1((i % 2 ? 1 : -1) * r * 0.06)} ${n1((dir * long) / 2)} 0t${n1((dir * long) / 2)} 0`).join("")}`; const top = y - r + 2 * r * k; return path(`M${n1(x - r * 1.1)} ${n1(top)}${wave(1)}v${n1(r * 2 * high)}${wave(-1)}z`, color, { class: "cl-go", style: go({ dx: -long, t: 26 + (i * 7) % 18 }) }); };
    const bands = [[0.05, 0.12, 0.86, 0.06, 60], [0.2, 0.1, 0.66, 0.13, 25], [0.33, 0.07, 0.9, 0.06, 75], [0.42, 0.15, 0.6, 0.15, 10], [0.6, 0.06, 0.84, 0.09, 55], [0.69, 0.12, 0.54, 0.13, 350], [0.86, 0.1, 0.72, 0.1, 30]].map(([k, high, l, c, hue], i) => band(k, high, tone(l, c, hue, 14), i));
    // Un anneau : la moitié du fond, puis celle de devant.
    const ring = (front) => [[1.42, 0.13, own(0.72), 0.75], [1.66, 0.2, tone(0.86, 0.06, 70, 26), 0.85], [1.93, 0.1, own(0.62), 0.6], [2.12, 0.035, "#fff", 0.55]].map(([k, wide, color, opacity]) => line(`M${n1(x - r * k)} ${n1(y)}A${n1(r * k)} ${n1(r * k * 0.27)} 0 0 ${front ? 0 : 1} ${n1(x + r * k)} ${n1(y)}`, color, n1(r * wide), { "stroke-opacity": front ? opacity : opacity * 0.6, "stroke-linecap": "butt" }));
    const turned = { transform: `rotate(${tilt} ${n1(x)} ${n1(y)})` };
    // Une lune passe devant, puis derrière : deux ronds, chacun visible la moitié du temps.
    const moon = (far, size, t, front) => group([disc(x, y, size, tone(0.86, 0.04, 80, 24)), disc(x + size * 0.32, y + size * 0.2, size * 0.86, space(0.24), { "fill-opacity": 0.45 }), disc(x - size * 0.35, y - size * 0.2, size * 0.2, tone(0.7, 0.04, 80, 24))], { class: "cl-orbit", style: `--t:${t}s;--late:-${n1(t * (front ? 0.12 : 0.62))}s;--dx:${n1((front ? 1 : -1) * r * far)}px;--dy:${n1((front ? 1 : -1) * r * far * 0.24)}px` });
    const world = (id, cx, cy, s, marks) => [svg("clipPath", { id: `i42-cv-pn-in-${id}` }, [disc(cx, cy, s, "#fff")]), disc(cx, cy, s * 1.75, url(`pn-air-${id}`)), disc(cx, cy, s, url(`pn-${id}`)), group(marks, { "clip-path": url(`pn-in-${id}`) }), disc(cx, cy, s, url("pn-dusk"))];
    const crater = (cx, cy, s, light, dark) => [oval(cx, cy, s, s * 0.82, dark), oval(cx + s * 0.12, cy + s * 0.14, s * 0.84, s * 0.66, light)];
    // L'horizon du premier plan : le haut d'un très grand rond.
    const big = Math.max(w * 1.15, 760);
    const edge = h > w ? h * 0.88 : h * 0.865;
    const ground = { x: w * 0.52, y: edge + big };
    const at = (px) => ground.y - Math.sqrt(big ** 2 - (px - ground.x) ** 2);
    const rocks = times(w / 34, () => { const px = random() * w; return [px, at(px) + 6 * u + random() * 32 * u, (3 + random() * 12) * u]; });
    const rocket = group([
      path("M-3 9Q0 30 3 9z", "#ffd27a", { class: "cl-squash", style: "--t:.16s;--late:0s;transform-origin:0 9px" }), path("M-6-3-11 9-5 7zM6-3 11 9 5 7z", own(0.6)), path("M0-18Q8-8 6 9H-6Q-8-8 0-18z", "#f2f5f8"), path("M0-18Q5-13 6.200-6H-6.200Q-5-13 0-18z", own(0.68)), disc(0, 0, 2.7, space(0.3)), disc(-0.6, -0.6, 1, "#fff"),
    ], { transform: `translate(-30 ${n1(h * 0.86)}) rotate(74) scale(${n1(u)})` });
    return [
      svg("defs", {}, [
        round("pn-space", [[0, space(0.34, 0.11)], [0.5, space(0.21, 0.08)], [1, space(0.12, 0.04)]], { cx: 0.68, cy: 0.4, r: 0.75 }),
        round("pn-neb0", [[0, own(0.62, 40, "max(c, min(.1, c * 8))"), 0.5], [1, own(0.5, 40, "max(c, min(.1, c * 8))"), 0]]), round("pn-neb1", [[0, tone(0.6, 0.18, 340, 24), 0.45], [1, tone(0.5, 0.16, 330, 24), 0]]),
        down("pn-giant", [[0, tone(0.84, 0.09, 65, 12)], [1, tone(0.66, 0.13, 25, 12)]]),
        round("pn-dusk", [[0, "#fff", 0.16], [0.45, space(0.2), 0], [0.78, space(0.14), 0.6], [1, space(0.08), 0.93]], { cx: 0.3, cy: 0.26, r: 0.86 }),
        round("pn-air-cold", [[0.5, own(0.78), 0.55], [1, own(0.7), 0]]), round("pn-air-warm", [[0.5, tone(0.75, 0.15, 45, 8), 0.45], [1, tone(0.7, 0.15, 45, 8), 0]]),
        down("pn-cold", [[0, tone(0.86, 0.08, 210, 40)], [1, tone(0.58, 0.12, 235, 40)]]), down("pn-warm", [[0, tone(0.76, 0.15, 55, 8)], [1, tone(0.54, 0.17, 30, 10)]]),
        round("pn-air", [[(big - 4) / (big + 58 * u), own(0.86), 0.85], [(big + 14 * u) / (big + 58 * u), own(0.7), 0.35], [1, own(0.6), 0]]),
        down("pn-ground", [[0, tone(0.36, 0.08, 300, 48)], [0.3, tone(0.23, 0.06, 290, 42)], [1, tone(0.1, 0.03, 285, 34)]]),
      ]),
      rect(0, 0, w, h, url("pn-space")),
      oval(w * 0.74, h * 0.3, w * 0.3 + 60, h * 0.55, url("pn-neb0"), drift(26, 5, 34, 8)), oval(w * 0.3, h * 0.62, w * 0.26 + 60, h * 0.5, url("pn-neb1"), drift(32, 14, -30, 6)), oval(w * 0.97, h * 0.75, w * 0.18 + 40, h * 0.5, url("pn-neb1"), drift(29, 2, 22, -8)),
      ...stars(random, { w, h, count: Math.min(230, (w * h) / 1900), color: "#fff", big: own(0.86) }),
      ...times(4, (i) => { const [sx, sy, s] = [w * [0.53, 0.88, 0.17, 0.77][i], h * [0.2, 0.62, 0.12, 0.72][i], (5 + random() * 4) * u]; return path(`M${n1(sx)} ${n1(sy - s)}Q${n1(sx)} ${n1(sy)} ${n1(sx + s)} ${n1(sy)}Q${n1(sx)} ${n1(sy)} ${n1(sx)} ${n1(sy + s)}Q${n1(sx)} ${n1(sy)} ${n1(sx - s)} ${n1(sy)}Q${n1(sx)} ${n1(sy)} ${n1(sx)} ${n1(sy - s)}z`, "#fff", { class: "cl-glow", style: beat(1.6 + i * 0.6, i, 0.25) }); }),
      ...times(3, (i) => line("M0 0l-90 34", "#fff", 1.7, { class: "cv-shoot", style: `--t:${8 + i * 3.5}s;--late:-${i * 4.4}s;--x:${n1(w * (0.6 + i * 0.22))}px;--y:${n1(h * (0.05 + i * 0.13))}px` })),
      // Au loin : une planète froide et une petite planète rouge.
      ...world("cold", cold.x, cold.y, 23 * u, [path(times(4, (i) => `M${n1(cold.x - 30 * u)} ${n1(cold.y + (i * 11 - 19) * u)}q${n1(15 * u)} ${n1((i % 2 ? 7 : -6) * u)} ${n1(30 * u)} 0t${n1(30 * u)} 0v${n1((3 + i) * u)}q${n1(-15 * u)} ${n1(5 * u)} ${n1(-30 * u)} 0t${n1(-30 * u)} 0z`).join(""), "#fff", { "fill-opacity": 0.4 })]),
      ...world("warm", small.x, small.y, 15 * u, [[-5, -4, 4.4], [5, 4, 3.4], [-3, 8, 2.6], [7, -6, 2.4]].flatMap(([dx, dy, s]) => crater(small.x + dx * u, small.y + dy * u, s * u, tone(0.68, 0.15, 42, 8), tone(0.46, 0.15, 28, 10)))),
      group([rocket], { class: "cl-go", style: go({ dx: w + 80, dy: -h * 0.62, t: 34, s: 0.86 }) }),
      // La géante.
      disc(x, y, r * 2.5, url("halo")),
      group([...ring(false), moon(2.45, 6.5 * u, 24, false), moon(1.78, 4 * u, 15, false)], turned),
      group([svg("clipPath", { id: "i42-cv-pn-disc" }, [disc(x, y, r, "#fff")]), group([disc(x, y, r, url("pn-giant")), ...bands, oval(x + r * 0.28, y + r * 0.3, r * 0.2, r * 0.1, tone(0.88, 0.08, 40, 20))], { "clip-path": "url(#i42-cv-pn-disc)" })], turned),
      disc(x, y, r, url("pn-dusk")),
      group([group([line(`M${n1(x - r * 1.55)} ${n1(y - r * 0.1)}A${n1(r * 1.55)} ${n1(r * 0.42)} 0 0 0 ${n1(x + r * 1.55)} ${n1(y - r * 0.1)}`, space(0.1), n1(r * 0.12), { "stroke-opacity": 0.4 })], { "clip-path": "url(#i42-cv-pn-disc)" }), ...ring(true), moon(2.45, 6.5 * u, 24, true), moon(1.78, 4 * u, 15, true)], turned),
      // Le monde où l'on se tient : son air éclairé, son sol et ses cratères.
      disc(ground.x, ground.y, big + 58 * u, url("pn-air")),
      path(`M0 ${n1(at(0))}${times(40, (i) => `L${n1((w * (i + 1)) / 40)} ${n1(at((w * (i + 1)) / 40))}`).join("")}V${h + 40}H0z`, url("pn-ground")),
      line(`M0 ${n1(at(0))}${times(40, (i) => `L${n1((w * (i + 1)) / 40)} ${n1(at((w * (i + 1)) / 40))}`).join("")}`, own(0.86), 2),
      ...rocks.flatMap(([px, py, s]) => [oval(px, py, s, s * 0.3, space(0.11)), oval(px, py + s * 0.1, s * 0.86, s * 0.21, space(0.3))]),
    ];
  };
})();
