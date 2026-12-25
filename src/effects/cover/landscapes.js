// Bannières dessinées : crêtes, ville, ciel de projets et spectre.
// Chaque dessin reçoit d (data.js) et la place { w, h, zones }, en pixels, et rend des nœuds SVG.
(() => {
  const I42 = globalThis.I42;
  const { svg } = I42.dom;
  const { clamp, randomOf, hits } = I42.coverMath;
  const { draw, weeksOf, daysOf } = I42.covers;
  const [INK, ACCENT, BASE] = ["var(--cv-ink)", "var(--cv-accent)", "var(--cv-base)"];
  const n1 = (n) => n.toFixed(1);
  const times = (n, fn) => Array.from({ length: Math.max(0, n) }, (_, i) => fn(i));
  const ease = (t) => t * t * (3 - 2 * t);

  // ---------- Crêtes : une ligne par semaine, un sommet par jour ----------
  draw.cretes = (d, { w, h }) => {
    const weeks = weeksOf(d, 16);
    const sums = weeks.map((week) => week.reduce((a, b) => a + b, 0));
    const best = sums.indexOf(Math.max(...sums));
    const random = randomOf(`${d.login} ridges`);
    const top = h * 0.3;
    const step = (h * 0.98 - top) / (weeks.length - 1);
    const high = Math.min(h * 0.34, 150) / 11; // pixels par heure
    const gap = Math.max(3, w / 300);
    return weeks.map((week, row) => {
      const [a, b, c] = [random() * 9, random() * 9, random() * 9];
      const shift = (random() - 0.5) * 0.5;
      const at = (day) => week[clamp(day, 0, 6)] ?? 0;
      const points = times(Math.ceil(w / gap) + 2, (i) => {
        const x = i * gap;
        const k = (x / w) * 7 - 0.5 + shift;
        const day = Math.floor(k);
        // Les sommets restent pointus : la courbe passe vite d'un jour à l'autre.
        const hours = Math.min(14, at(day) + (at(day + 1) - at(day)) * ease(clamp(k - day, 0, 1)));
        const edge = ease(clamp(x / (w * 0.1), 0, 1)) * ease(clamp((w - x) / (w * 0.06), 0, 1));
        const rough = 0.72 + 0.2 * Math.sin(x * 0.058 + a) + 0.13 * Math.sin(x * 0.131 + b) + 0.08 * Math.sin(x * 0.29 + c);
        return `${n1(x)} ${n1(top + row * step - edge * hours * high * rough - 1.6 * Math.sin(x * 0.021 + a))}`;
      });
      const line = `M${points.join("L")}`;
      const strong = row === best;
      return svg("g", {}, [
        svg("path", { d: `${line}V${h + 9}H0z`, fill: strong ? "url(#i42-cv-glow)" : BASE }),
        svg("path", {
          d: line, fill: "none", "stroke-linejoin": "round", stroke: strong ? ACCENT : INK,
          "stroke-width": strong ? 2.4 : 1.2, "stroke-opacity": strong ? 1 : n1(0.22 + (row / weeks.length) * 0.4),
        }),
      ]);
    });
  };

  // ---------- Ville : un immeuble par projet validé, sa hauteur est la note ----------
  // La lune se remplit comme le niveau en cours.
  function moon(d, { w, h }, zones) {
    const r = clamp(h * 0.11, 15, 32);
    const places = [0.945, 0.9, 0.85, 0.78, 0.7, 0.6, 0.5, 0.35].flatMap((x) => [0.27, 0.4, 0.17].map((y) => [Math.min(w * x, w - r - 14), Math.max(r + 14, Math.min(h, 420) * y)]));
    const [x, y] = places.find(([px, py]) => !hits(zones, px - r, py - r, r * 2, r * 2, 14)) ?? places[0];
    const part = d.level === null ? 1 : Math.max(0.06, d.level % 1);
    const side = Math.abs(1 - 2 * part) * r;
    return [
      svg("circle", { cx: x, cy: y, r: r * 2.6, fill: "url(#i42-cv-halo)" }),
      svg("circle", { cx: x, cy: y, r, fill: ACCENT, "fill-opacity": 0.2 }),
      svg("path", { d: `M${x} ${y - r}A${r} ${r} 0 0 1 ${x} ${y + r}A${n1(side)} ${r} 0 0 ${part < 0.5 ? 0 : 1} ${x} ${y - r}`, fill: ACCENT }),
    ];
  }
  // Toits : plat, en marches, pente, antenne, dôme.
  const ROOFS = [
    (x, y, w) => `M${x} ${y}h${w}`,
    (x, y, w) => `M${x} ${y + 9}h${w * 0.2}v-9h${w * 0.6}v9h${w * 0.2}`,
    (x, y, w) => `M${x} ${y + 15}L${x + w} ${y}`,
    (x, y, w) => `M${x} ${y}h${w * 0.5 - 1.5}v-20h3v20h${w * 0.5 - 1.5}`,
    (x, y, w) => `M${x} ${y + 11}q${w / 2} -22 ${w} 0`,
  ];
  function building(random, { x, w, tall, h, fill, lit, name }) {
    const y = h - tall;
    const cols = Math.max(2, Math.floor((w - 12) / 11));
    const inner = (w - (cols * 11 - 5)) / 2;
    const windows = { on: "", off: "" };
    for (let row = 0; row < Math.floor((tall - 30) / 15); row++) {
      for (let col = 0; col < cols; col++) windows[random() < lit ? "on" : "off"] += `M${n1(x + inner + col * 11)} ${n1(y + 24 + row * 15)}h6v8h-6z`;
    }
    return svg("g", {}, [
      svg("path", { d: `${ROOFS[Math.floor(random() * ROOFS.length)](x, y, w)}V${h + 2}H${x}z`, fill }),
      svg("path", { d: windows.off, fill: BASE, "fill-opacity": 0.45 }),
      svg("path", { d: windows.on, fill: random() < 0.6 ? ACCENT : INK, "fill-opacity": 0.92 }),
      ...(name ? [svg("title", {}, [name])] : []),
    ]);
  }
  draw.ville = (d, place) => {
    const { w, h } = place;
    const random = randomOf(`${d.login} city`);
    const ground = Math.min(h, 420);
    const far = [];
    for (let x = -10; x < w; x += 26 + random() * 34) far.push(`M${n1(x)} ${h + 2}V${n1(h - ground * (0.2 + random() * 0.38))}h${n1(24 + random() * 26)}V${h + 2}z`);
    const wide = clamp(w / 20, 38, 62);
    const slots = Math.ceil(w / (wide + 7));
    const list = d.projects.slice(-slots);
    // Les projets sont répartis sur toute la largeur ; entre eux, des immeubles sans nom et sans lumière.
    // Peu de projets : ils se regroupent vers la droite.
    const pace = Math.min(3, (slots - 2.2) / Math.max(1, list.length - 1));
    const first = Math.max(0.6, (slots - 1.6 - pace * (list.length - 1)) * 0.72);
    const taken = new Map(list.map((p, i) => [Math.round(first + i * pace), p]));
    const boxes = [];
    const near = times(slots, (i) => {
      const p = taken.get(i);
      const x = i * (wide + 7) + random() * 6 - 4;
      const size = wide - 5 + random() * 9;
      const tall = ground * (p ? 0.2 + clamp((p.mark - 60) / 65, 0, 1) * 0.5 : 0.13 + random() ** 2 * 0.24);
      if (p) boxes.push({ x, y: h - tall - 20, w: size, h: tall + 20 });
      const tint = p ? 26 + random() * 14 : 13 + random() * 5;
      return building(random, { x, w: size, tall, h, fill: `color-mix(in oklab, ${INK} ${n1(tint)}%, ${BASE})`, lit: p ? 0.4 + Math.min(3, p.stars) * 0.13 : 0.05, name: p?.name });
    });
    const stars = times(Math.round((w * h) / 5200), () => svg("circle", { cx: n1(random() * w), cy: n1(random() * h * 0.6), r: n1(0.5 + random() * 0.8), fill: INK, "fill-opacity": n1(0.2 + random() * 0.5) }));
    return [...stars, ...moon(d, place, [...place.zones, ...boxes]), svg("path", { d: far.join(""), fill: INK, "fill-opacity": 0.09 }), ...near];
  };

  // ---------- Ciel de projets : reliés dans l'ordre où ils ont été validés ----------
  draw.astres = (d, { w, h, zones }) => {
    const random = randomOf(`${d.login} sky`);
    const dust = times(Math.round((w * h) / 1500), () => {
      const x = random() * w;
      const near = (random() + random() + random()) / 3; // une bande plus dense, comme la Voie lactée
      return svg("circle", { cx: n1(x), cy: n1(random() < 0.55 ? h * (0.95 - (x / w) * 0.75) + (near - 0.5) * h * 0.9 : random() * h), r: n1(0.4 + random() ** 3 * 1.5), fill: INK, "fill-opacity": n1(0.2 + random() * 0.6) });
    });
    const pole = { x: w * 0.8, y: h * 1.25 };
    const rings = times(9, (i) => svg("circle", { cx: pole.x, cy: pole.y, r: n1((i + 1) * Math.max(w, h) * 0.105), fill: "none", stroke: INK, "stroke-opacity": 0.09, "stroke-width": 1, ...(i % 2 ? { "stroke-dasharray": "2 7" } : {}) }));
    const rays = times(12, (i) => { const a = Math.PI + (i * Math.PI) / 11; const r = Math.max(w, h) * 1.1; return `M${n1(pole.x)} ${n1(pole.y)}L${n1(pole.x + Math.cos(a) * r)} ${n1(pole.y + Math.sin(a) * r)}`; });

    const upright = h > w; // sur téléphone, le chemin descend au lieu d'aller vers la droite
    const room = upright ? h - 70 : w - 110;
    // Peu de projets : le chemin continue en pointillé, avec les étoiles qui restent à gagner.
    const done = d.projects.slice(-clamp(Math.floor(room / 62), 4, 18));
    const list = [...done, ...times(7 - done.length, () => ({ name: "", mark: 0, stars: 0 }))];
    // Le chemin commence après la photo.
    const start = upright ? 0 : Math.max(0, ...zones.filter((z) => z.solid && z.x < w * 0.2).map((z) => z.x + z.w - 20));
    const points = list.map((p, i) => {
      const along = 0.02 + ((i + 0.5) / list.length) * 0.96;
      const size = p.name.length * 6.1 + 4;
      let best = null;
      for (let turn = 0; turn < 40; turn++) {
        const across = random();
        const x = upright ? 50 + across * (w - 100) : start + 55 + along * (room - start) + ((random() - 0.5) * 0.6 * room) / list.length;
        const y = upright ? 35 + along * room : 26 + across * (h - 66);
        const label = p.name && x - size / 2 > 6 && x + size / 2 < w - 6 && !hits(zones, x - size / 2, y - 8, size, 32, 5);
        const score = (label ? 2 : 0) + (hits(zones, x - 7, y - 7, 14, 14, 8) ? 0 : hits(zones, x - 7, y - 7, 14, 14, 26) ? 1 : 2.5);
        if (!best || score > best.score) best = { x, y, label, score, p, above: score >= 1 && !hits(zones, x - 7, y - 7, 14, 14, 8) };
      }
      return best;
    });
    // Deux noms ne se couvrent jamais : le plus récent garde le sien.
    const written = [];
    for (const one of [...points].reverse()) {
      const size = one.p.name.length * 6.1 + 4;
      const box = { x: one.x - size / 2, y: one.y + 7, w: size, h: 16 };
      if (one.label && !hits(written, box.x, box.y, box.w, box.h, 4) && !points.some((o) => o !== one && hits([box], o.x - 6, o.y - 6, 12, 12))) written.push({ ...box, one });
    }
    const path = (part) => (part.length > 1 ? `M${part.map((p) => `${n1(p.x)} ${n1(p.y)}`).join("L")}` : "");
    const link = { fill: "none", stroke: ACCENT, "stroke-width": 1.5, "stroke-linejoin": "round", "stroke-linecap": "round" };
    return [
      ...rings, svg("path", { d: rays.join(""), stroke: INK, "stroke-opacity": 0.06, fill: "none" }), ...dust,
      svg("path", { d: path(points.slice(0, done.length)), ...link, "stroke-opacity": 0.85 }),
      svg("path", { d: path(points.slice(Math.max(0, done.length - 1))), ...link, "stroke-opacity": 0.45, "stroke-dasharray": "0.1 6" }),
      ...points.map(({ x, y, p, above }, i) => {
        const put = (nodes) => Object.assign(svg("g", {}, nodes), { above });
        if (i >= done.length) return put([svg("circle", { cx: n1(x), cy: n1(y), r: 4, fill: BASE, stroke: INK, "stroke-width": 1.3, "stroke-opacity": 0.6 })]);
        const last = i === done.length - 1;
        const strong = p.mark > 100 || last;
        const r = strong ? 5 : 3.4;
        return put([
          ...(strong ? [svg("circle", { cx: n1(x), cy: n1(y), r: 20, fill: "url(#i42-cv-halo)" })] : []),
          svg("circle", { cx: n1(x), cy: n1(y), r: r + 3.5, fill: BASE }),
          svg("circle", { cx: n1(x), cy: n1(y), r, fill: strong ? ACCENT : INK }),
          ...(last ? [svg("circle", { cx: n1(x), cy: n1(y), r: 10.5, fill: "none", stroke: ACCENT, "stroke-width": 1.5 })] : []),
        ]);
      }),
      ...written.map(({ one }) => Object.assign(svg("text", { x: n1(one.x), y: n1(one.y + 20), "text-anchor": "middle", "font-size": 11, "font-weight": 500, fill: INK, "fill-opacity": 0.82 }, [one.p.name]), { above: true })),
    ];
  };

  // ---------- Spectre : un trait par jour, les deux dernières semaines en couleur ----------
  draw.spectre = (d, { w, h }) => {
    const count = clamp(Math.floor(w / 11), 42, 119);
    const days = daysOf(d, count);
    const pitch = w / count;
    const thick = Math.max(2.5, pitch * 0.46);
    const middle = h * 0.52;
    const scale = Math.min(h * 0.86, 330) / 13;
    // Derrière : la même onde, lissée sur une semaine.
    const soft = days.map((_, i) => { const part = days.slice(Math.max(0, i - 3), i + 4); return part.reduce((a, b) => a + b, 0) / part.length; });
    const edge = (sign, grow) => soft.map((v, i) => `${n1((i + 0.5) * pitch)} ${n1(middle + sign * (v * scale * grow + 5))}`);
    const wave = (grow, opacity) => svg("path", { d: `M0 ${middle}L${edge(-1, grow).join("L")}L${w} ${middle}L${edge(1, grow).reverse().join("L")}z`, fill: ACCENT, "fill-opacity": opacity, "stroke-linejoin": "round" });
    const bars = { ink: "", accent: "" };
    days.forEach((v, i) => {
      const size = Math.max(thick, Math.min(14, v) * scale);
      bars[i >= count - 14 ? "accent" : "ink"] += `M${n1((i + 0.5) * pitch)} ${n1(middle - (size - thick) / 2)}v${n1(Math.max(0.01, size - thick))}`;
    });
    const line = (path, color, opacity) => svg("path", { d: path, stroke: color, "stroke-width": n1(thick), "stroke-linecap": "round", "stroke-opacity": opacity, fill: "none" });
    return [wave(0.95, 0.1), wave(0.6, 0.12), line(bars.ink, INK, 0.5), line(bars.accent, ACCENT, 1)];
  };
})();
