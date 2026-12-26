// Bannières animées : lumières (nébuleuse, feux d'artifice, lampe à lave, encre, rubans).
// Dessinées une fois ; le mouvement est en CSS (styles/effects/covers-lights.css). Une classe « cv-m » par élément qui bouge.
(() => {
  const I42 = globalThis.I42;
  const { svg } = I42.dom;
  const { clamp, randomOf, roomFor } = I42.coverMath;
  const { draw } = I42.covers;
  const [INK, BASE] = ["var(--cv-ink)", "var(--cv-base)"];
  const n1 = (n) => n.toFixed(1);
  const times = (n, fn) => Array.from({ length: Math.max(0, Math.round(n)) }, (_, i) => fn(i));
  // La couleur choisie, tournée sur le cercle des teintes. Un gris reste presque gris ; un jaune tourne vers l'orange, jamais vers le vert.
  const WAY = "clamp(-.6, (max(h - 90, 90 - h) - 32) / 2, 1)";
  const hue = (degrees, light = "l", color = "min(c + min(.06, c * 8), max(c, .15))") => `oklch(from var(--cv-accent) ${light} ${color} calc(h + ${degrees} * ${WAY}))`;
  // Les fonds : presque noirs, tirés vers le bleu nuit, sans vert ni brun criard.
  const deep = (degrees, light) => `color-mix(in oklab, ${hue(degrees, light, "min(c, .07)")}, oklch(${light} .05 268) 50%)`;
  const stops = (list) => list.map(([offset, color, opacity = 1]) => svg("stop", { offset, "stop-color": color, "stop-opacity": opacity }));
  const radial = (id, list, more) => svg("radialGradient", { id: `i42-cv-${id}`, ...more }, stops(list));
  const linear = (id, list, more = { x2: 0, y2: 1 }) => svg("linearGradient", { id: `i42-cv-${id}`, ...more }, stops(list));
  const url = (id) => `url(#i42-cv-${id})`;
  const moves = (name, seconds, late = 0, more = "") => ({ class: `cv-m ${name}`, style: `--t:${n1(seconds)}s;--late:${n1(-late)}s;${more}` });
  const at = (x, y, kids, more = "") => svg("g", { transform: `translate(${n1(x)} ${n1(y)})${more}` }, kids);
  // Le vide où montrer le plus beau : son centre et sa taille.
  function spot(zones, w, h, shape) {
    const room = roomFor(zones, w, h, shape, { gap: 6, enough: 1 });
    return room.scale > 0.25 ? { x: room.x + room.w / 2, y: room.y + room.h / 2, size: Math.min(room.w, room.h), wide: room.w } : { x: w * 0.66, y: h * 0.5, size: h * 0.5, wide: h * 0.7 };
  }
  // Des points ronds en un seul tracé.
  const dots = (list, size, color, more) => svg("path", { d: list.map(([x, y]) => `M${n1(x)} ${n1(y)}h.01`).join(""), stroke: color, "stroke-width": size, "stroke-linecap": "round", ...more });

  // ---------- Nébuleuse : des nuages de gaz, des poussières sombres et un amas d'étoiles ----------
  // Un bruit fixe découpe chaque nuage ; il n'est calculé qu'une fois, seul le nuage entier dérive.
  const cloud = (id, seed, [fx, fy], octaves, [gain, cut], warp) => svg("filter", { id: `i42-cv-${id}`, x: 0, y: 0, width: 1, height: 1, "color-interpolation-filters": "sRGB" }, [
    svg("feTurbulence", { type: "fractalNoise", baseFrequency: `${fx} ${fy}`, numOctaves: octaves, seed, result: "n" }),
    svg("feDisplacementMap", { in: "n", in2: "n", scale: warp, xChannelSelector: "R", yChannelSelector: "G" }),
    svg("feColorMatrix", { values: `0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 ${gain} ${cut}`, result: "m" }),
    svg("feComposite", { in: "SourceGraphic", in2: "m", operator: "in" }),
  ]);
  draw.nebuleuse = (d, { w, h, zones }) => {
    const random = randomOf(`${d.login} nebula`);
    const seed = Math.floor(random() * 90);
    const { x, y } = spot(zones, w, h, { w: 200, h: 130 });
    const wide = { x: n1(-w * 0.06), y: n1(-h * 0.2), width: n1(w * 1.12), height: n1(h * 1.4) };
    const thin = (size) => +(size * 0.035 + 0.25).toFixed(2);
    const star = (size) => `M0 ${-size}Q${thin(size)} ${-thin(size)} ${size} 0Q${thin(size)} ${thin(size)} 0 ${size}Q${-thin(size)} ${thin(size)} ${-size} 0Q${-thin(size)} ${-thin(size)} 0 ${-size}z`;
    const sky = (n, big) => times(n, () => [random() * w, random() * h * big]);
    const cluster = times(34, () => { const [a, r] = [random() * 6.283, random() ** 1.7 * 120]; return [x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 0.8]; });
    return [
      svg("defs", {}, [
        linear("neb-far", [[0, hue(-48, ".5")], [0.3, hue(-22, ".55")], [0.55, hue(0, ".62")], [0.8, hue(60, ".58")], [1, hue(95, ".5")]], { x2: 1, y2: 0.3 }),
        radial("neb-heart", [[0, hue(45, ".92"), 1], [0.25, hue(35, ".78"), 0.95], [0.6, hue(-25, ".62"), 0.6], [1, hue(-40, ".5"), 0]]),
        radial("neb-glow", [[0, INK, 0.9], [0.12, hue(30, ".88"), 0.55], [0.45, hue(10, ".7"), 0.18], [1, hue(0), 0]]),
        cloud("neb-gas", seed, [0.0032, 0.0068], 5, [3.4, -1.35], 160),
        cloud("neb-wisp", seed + 7, [0.0055, 0.011], 6, [5, -2.3], 220),
        cloud("neb-dust", seed + 23, [0.006, 0.014], 5, [6, -3.05], 140),
      ]),
      svg("g", moves("cl-gas", 46, 9, `--dx:${n1(w * 0.02)}px;--dy:${n1(h * 0.05)}px`), [svg("rect", { ...wide, fill: url("neb-far"), "fill-opacity": 0.75, filter: url("neb-gas") })]),
      dots(sky(70, 1), 1.1, INK, { "stroke-opacity": 0.55 }),
      svg("g", moves("cl-gas", 34, 20, `--dx:${n1(-w * 0.025)}px;--dy:${n1(h * 0.04)}px`), [
        svg("g", { filter: url("neb-wisp") }, [
          svg("rect", { ...wide, fill: "none" }),
          svg("ellipse", { cx: n1(x), cy: n1(y), rx: n1(Math.max(w * 0.3, 260)), ry: n1(h * 0.95), fill: url("neb-heart") }),
          svg("ellipse", { cx: n1(w * 0.04), cy: n1(h * 0.7), rx: n1(w * 0.24), ry: n1(h * 0.8), fill: url("neb-heart"), "fill-opacity": 0.8 }),
          svg("ellipse", { cx: n1(w * 1.02), cy: n1(h * 0.3), rx: n1(w * 0.2), ry: n1(h * 0.9), fill: url("neb-heart") }),
        ]),
      ]),
      svg("ellipse", { cx: n1(x), cy: n1(y), rx: 190, ry: 130, fill: url("neb-glow"), ...moves("cl-breath", 7) }),
      svg("rect", { ...wide, fill: BASE, "fill-opacity": 0.8, filter: url("neb-dust") }),
      dots(cluster, 1.6, INK, { "stroke-opacity": 0.9 }),
      ...times(6, (i) => dots(sky(11, 1), 1.3 + (i % 3) * 0.6, i % 3 ? INK : hue(40, ".86"), moves("cl-blink", 3 + i * 0.9, i * 1.7))),
      ...[[x, y, 30], [x + 74, y - 38, 13], [x - 88, y + 30, 11], [w * 0.965, h * 0.24, 20], [w * 0.015 + 8, h * 0.13, 14], [w * 0.9, h * 0.9, 12]].map(([a, b, size], i) =>
        at(a, b, [svg("circle", { r: size * 0.8, fill: url("neb-glow") }), svg("path", { d: star(size), fill: i % 2 ? hue(40, ".92") : INK, ...moves("cl-spark", 4 + i * 1.1, i * 1.9) })])),
    ];
  };

  // ---------- Feux d'artifice : des fusées montent, éclatent et retombent au-dessus d'une ville ----------
  const GOLD = "oklch(.86 .13 82)";
  const round = (n, r, fn) => times(n, (i) => fn((i / n) * 6.283, r, i));
  const tip = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  // Chaque sorte rend [les traits, les étincelles] autour de (0, 0).
  const BURSTS = {
    chrysantheme: (r, color, random) => {
      const rays = round(44, r, (a) => [a + random() * 0.08, r * (0.72 + random() * 0.28)]);
      return [[svg("path", { d: rays.map(([a, far]) => `M${tip(a, far * 0.16).map(n1)}L${tip(a, far).map(n1)}`).join(""), stroke: color, "stroke-width": 1.9, "stroke-linecap": "round" })], rays.map(([a, far]) => tip(a, far * 1.04))];
    },
    pivoine: (r, color, random) => [[1, 0.74, 0.46].map((k, i) => dots(round(30 - i * 8, r * k, (a, far) => tip(a + random() * 0.12, far * (0.94 + random() * 0.1))), 4.4 - i * 0.7, i === 1 ? INK : color)), round(20, r, (a, far) => tip(a, far * 1.14))],
    saule: (r, color, random) => {
      const arms = round(26, r, (a) => [a, r * (0.6 + random() * 0.35)]);
      const arc = ([a, far]) => { const [x, y] = tip(a, far); return `M${n1(x * 0.12)} ${n1(y * 0.12)}Q${n1(x * 0.8)} ${n1(y * 0.9 - r * 0.12)} ${n1(x * 1.16)} ${n1(y * 0.55 + r * 0.62)}`; };
      return [[svg("path", { d: arms.map(arc).join(""), stroke: color, "stroke-width": 1.6, "stroke-linecap": "round" })], arms.map(([a, far]) => { const [x, y] = tip(a, far); return [x * 1.17, y * 0.55 + r * 0.66]; })];
    },
    anneau: (r, color) => [[
      svg("g", { transform: "rotate(-18) scale(1 .42)" }, [dots(round(34, r, tip), 4.6, INK)]), dots(round(20, r * 0.42, tip), 4, color), dots(round(10, r * 0.2, tip), 3.4, color),
    ], round(16, r * 0.62, tip)],
  };
  function skyline(w, h, random) {
    const most = Math.min(h, 420); // sur téléphone, la bannière est haute : la ville reste basse
    let [d, lamps] = [`M0 ${h}`, []];
    for (let x = -6; x < w;) {
      const [wide, high] = [14 + random() * 30, most * (0.05 + random() ** 2 * 0.17)];
      d += `V${n1(h - high)}h${n1(wide)}`;
      for (let y = h - high + 5; y < h - 3; y += 6) for (let c = x + 4; c < x + wide - 3; c += 6) if (random() < 0.32) lamps.push([c, y]);
      x += wide;
    }
    return [svg("path", { d: `${d}V${h}z`, fill: "oklch(from var(--cv-base) calc(l - .075) c h)" }), dots(lamps, 1.7, GOLD, { "stroke-opacity": 0.7 })];
  }
  draw.feux = (d, { w, h, zones }) => {
    const random = randomOf(`${d.login} fireworks`);
    const best = spot(zones, w, h, { w: 220, h: 150 });
    const [narrow, big, loop] = [w < 700, clamp(h * 0.36, 70, 130), 8.4];
    // [x, y, taille, sorte, teinte] ; l'ordre est celui des départs : un coup à droite, un coup à gauche.
    const list = [
      [best.x, best.y - 6, clamp(best.size * 0.62, 60, 130), "chrysantheme", 0], [w * 0.955, h * 0.36, big * 0.8, "pivoine", 70], [w * 0.09, h * 0.24, big * 0.75, "saule", null],
      [best.x + 34, best.y + 8, big * 0.75, "anneau", -60], [w * 0.4, h * 0.3, big, "chrysantheme", 40], [w * 0.86, h * 0.42, big, "saule", null], [best.x - 46, best.y, big * 0.7, "pivoine", 95], [w * 0.22, h * 0.45, big * 0.62, "anneau", 110],
    ].filter((_, i) => !narrow || i !== 4);
    const shells = list.map(([x, y, r, kind, turn], i) => {
      const color = turn === null ? GOLD : hue(turn, ".82", "max(c, min(.13, c * 8))");
      const paint = `burst${i}`;
      const [rays, sparks] = BURSTS[kind](r, url(paint), random);
      const late = loop - (i * loop) / list.length;
      return [
        svg("defs", {}, [radial(paint, [[0, INK, 0.1], [0.3, color, 0.55], [0.85, color, 1], [1, INK, 1]], { gradientUnits: "userSpaceOnUse", cx: 0, cy: 0, r: n1(r * 1.05) }), radial(`${paint}h`, [[0, "#fff", 0.85], [0.07, "#fff", 0.6], [0.2, color, 0.42], [1, color, 0]])]),
        at(x, y, [
          svg("circle", { r: n1(r * 2.1), fill: url(`flash${turn === null ? 1 : 0}`), ...moves("cl-flash", loop, late) }),
          svg("path", { d: "M0 0l-1.300 34h2.600z", fill: GOLD, ...moves("cl-rocket", loop, late, `--dy:${n1(h - y)}px`) }),
          svg("g", moves("cl-burst", loop, late), [svg("circle", { r: n1(r * 1.15), fill: url(`${paint}h`) }), ...rays]),
          svg("g", moves("cl-sparks", loop, late), [dots(sparks, 2.2, INK), dots(sparks.map(([a, b]) => [a * 0.82 + 3, b * 0.82 + 5]), 1.5, color)]),
        ]),
      ];
    });
    return [
      svg("defs", {}, [
        linear("feux-sky", [[0, deep(30, ".17")], [0.55, deep(30, ".25")], [1, hue(35, ".46", "min(c, .1)")]]),
        radial("flash0", [[0, hue(20, ".8"), 0.42], [1, hue(0), 0]]), radial("flash1", [[0, GOLD, 0.38], [1, GOLD, 0]]),
      ]),
      svg("rect", { width: w, height: h, fill: url("feux-sky") }), dots(times(50, () => [random() * w, random() * h * 0.7]), 1.2, INK, { "stroke-opacity": 0.4 }),
      ...shells.flat(), ...skyline(w, h, random),
    ];
  };

  // ---------- Lampe à lave : des gouttes chaudes montent, se déforment et rejoignent le haut ----------
  // Une forme molle : une boucle lisse autour d'une goutte ronde, ou de deux gouttes encore collées (split).
  function pebble(r, random, split) {
    const [n, p, q] = [12, random() * 6.283, random() * 6.283];
    const points = times(n, (i) => {
      const a = (i / n) * 6.283;
      const waist = split ? 0.62 + 0.62 * Math.abs(Math.sin(a)) ** 1.6 : 1;
      const [x, y] = tip(a, r * waist * (1 + 0.07 * Math.sin(2 * a + p) + 0.05 * Math.sin(3 * a + q)));
      return [x * (split ? 0.92 : 1), y * (split ? 1.3 : 1.12) + (split && y > 0 ? r * 0.12 : 0)];
    });
    const of = (i) => points[(i + n) % n];
    return `M${of(0).map(n1)}${points.map((_, i) => { const [a, b, c, e] = [of(i - 1), of(i), of(i + 1), of(i + 2)]; return `C${n1(b[0] + (c[0] - a[0]) / 6)} ${n1(b[1] + (c[1] - a[1]) / 6)} ${n1(c[0] - (e[0] - b[0]) / 6)} ${n1(c[1] - (e[1] - b[1]) / 6)} ${c.map(n1)}`; }).join("")}z`;
  }
  draw.lave = (d, { w, h, zones }) => {
    const random = randomOf(`${d.login} lava`);
    const best = spot(zones, w, h, { w: 180, h: 140 });
    const unit = clamp(h * 0.2, 40, 74);
    const drop = (x, r, seconds, late, fill, split) => at(x, 0, [svg("g", moves("cl-rise", seconds, late, `--from:${n1(h + r * 1.5)}px;--to:${n1(-r * 1.6)}px;--dx:${n1((random() - 0.5) * r * 1.4)}px`), [
      svg("g", moves("cl-wobble", 5 + random() * 4, random() * 9), [
        svg("path", { d: pebble(r, random, split), fill: url(fill) }),
        ...(fill === "lava" ? [svg("ellipse", { cx: n1(-r * 0.2), cy: n1(-r * 0.55), rx: n1(r * 0.55), ry: n1(r * 0.34), transform: `rotate(-24 ${n1(-r * 0.2)} ${n1(-r * 0.55)})`, fill: url("lava-shine") })] : []),
      ]),
    ])]);
    // Les nappes du haut et du bas ondulent lentement.
    const pool = (y, high, seconds, up, fill) => {
      const long = 340;
      const line = times(Math.ceil(w / long) + 2, () => `c60 0 70 ${n1(-high)} 130 ${n1(-high)}s80 ${n1(high * 1.3)} 120 ${n1(high * 1.3)}s50 ${n1(-high * 0.3)} 90 ${n1(-high * 0.3)}`).join("");
      return svg("path", { d: `M0 ${n1(y)}${line}V${up ? -9 : h + 9}H0z`, fill: url(fill), ...moves("cl-slide", seconds, 3, `--dx:${-long}px`) });
    };
    const columns = [best.x - unit * 0.7, w * 0.95, w * 0.08, best.x + unit * 1.3, w * 0.4, w * 0.8, w * 0.25, w * 0.55, w * 0.99, w * 0.01];
    const count = clamp(Math.round(w / 135), 6, 10);
    return [
      svg("defs", {}, [
        linear("lava-glass", [[0, deep(30, ".2")], [0.55, hue(25, ".3", "min(c, .09)")], [1, hue(35, ".5")]]),
        radial("lava", [[0, hue(62, ".93")], [0.3, hue(38, ".82")], [0.72, hue(0, ".66")], [1, hue(-32, ".5")]], { cx: 0.5, cy: 0.8, r: 0.85 }),
        radial("lava-far", [[0, hue(20, ".62"), 0.75], [0.6, hue(-10, ".5"), 0.5], [1, hue(-30, ".42"), 0]]),
        radial("lava-shine", [[0, INK, 0.5], [1, INK, 0]]), radial("lava-heat", [[0, hue(60, ".86"), 0.6], [1, hue(30, ".6"), 0]]),
        linear("lava-low", [[0, hue(30, ".78")], [1, hue(62, ".92")]]), linear("lava-high", [[0, hue(-40, ".42")], [1, hue(-14, ".6")]]),
      ]),
      svg("rect", { width: w, height: h, fill: url("lava-glass") }),
      ...times(5, (i) => drop(w * (0.12 + i * 0.2), unit * (1.7 + random() * 0.7), 38 + i * 5, i * 9.3, "lava-far")),
      ...times(3, (i) => svg("ellipse", { cx: n1([best.x, w * 0.95, w * 0.08][i]), cy: h, rx: n1(unit * 4), ry: n1(h * 0.62), fill: url("lava-heat"), ...moves("cl-breath", 6 + i * 2, i * 2) })),
      ...times(count, (i) => drop(columns[i], unit * (0.62 + ((i * 7) % 5) * 0.14), 17 + ((i * 5) % 7) * 2, i * 6.7 + 5, "lava", i % 3 === 0)),
      pool(h * 0.965, unit * 0.24, 26, false, "lava-low"), pool(h * 0.03, -unit * 0.22, 34, true, "lava-high"),
    ];
  };

  // ---------- Encre : des gouttes se déploient en voiles dans l'eau ----------
  // Un courant qui tourne sur lui-même : somme de vagues, sa pente donne la vitesse. Les fils voisins le suivent et forment des voiles.
  function current(random, size) {
    const waves = times(9, (i) => { const [a, k] = [random() * 6.283, (6.283 / size) * (0.55 + i * 0.32)]; return [Math.cos(a) * k, Math.sin(a) * k, random() * 6.283, 1 / (k * (1 + i * 0.22))]; });
    return (x, y) => waves.reduce(([u, v], [kx, ky, p, force]) => { const c = Math.cos(kx * x + ky * y + p) * force; return [u + c * ky, v - c * kx]; }, [0, 0]);
  }
  // Trois filets partent côte à côte dans le même courant : ils s'étirent, se plient et se croisent.
  function plume(h, width, random) {
    const [flow, steps, threads] = [current(random, h * 0.5), 58, 18];
    const pace = (h * 1.7) / steps;
    return [-0.36, 0.02, 0.34].map((shift, k) => {
      const lines = times(threads, (i) => {
        let [px, py] = [(shift + (i / (threads - 1) - 0.5) * 0.3) * width, -14];
        return times(steps, (s) => {
          const [u, v] = flow(px, py + k * 9);
          const free = Math.min(1, s / 16);
          px += u * pace * 0.66 * free; py += pace * (0.86 - free * 0.46) + v * pace * 0.62 * free;
          return `${n1(px)} ${n1(py)}`;
        });
      });
      return { sheets: times(threads - 1, (i) => `M${lines[i].join("L")}L${[...lines[i + 1]].reverse().join("L")}z`), hair: lines.map((line) => `M${line.join("L")}`).join("") };
    });
  }
  draw.encre = (d, { w, h, zones }) => {
    const random = randomOf(`${d.login} ink`);
    const best = spot(zones, w, h, { w: 200, h: 150 });
    const list = [[best.x, 0, 120], [w * 0.95, 60, 110], [w * 0.1, 95, 110], [w * 0.45, 40, 90], [w * 0.8, -25, 100], [w * 0.28, 130, 80]].slice(0, w < 700 ? 4 : 6);
    return [
      svg("defs", {}, [
        linear("ink-water", [[0, hue(20, ".4", "min(c, .08)")], [0.5, deep(25, ".26")], [1, deep(40, ".18")]]), ...list.map(([, turn], i) => radial(`mist${i}`, [[0, hue(turn, ".7"), 0.4], [1, hue(turn), 0]])), radial("ink-light", [[0, hue(0, ".8"), 0.34], [1, hue(0), 0]]),
        ...list.map(([, turn], i) => linear(`ink${i}`, [[0, hue(turn, ".9"), 1], [0.4, hue(turn, ".76"), 0.85], [0.72, hue(turn + 25, ".64"), 0.42], [0.97, hue(turn + 40, ".55"), 0]], { gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 0, y2: h })),
      ]),
      svg("rect", { width: w, height: h, fill: url("ink-water") }),
      ...times(3, (i) => svg("ellipse", { cx: n1(w * (0.2 + i * 0.32)), cy: 0, rx: n1(w * 0.18), ry: n1(h * 0.5), fill: url("ink-light"), ...moves("cl-breath", 8 + i * 2, i * 3) })),
      ...list.map(([x, , width], i) => {
        return at(x, 0, [svg("g", moves(i < 2 ? "cl-sway" : "cl-bloom", 21 + i * 3, i * 7.5), [
          svg("ellipse", { cx: 0, cy: n1(h * 0.36), rx: n1(width * 1.3), ry: n1(h * 0.46), fill: url(`mist${i}`) }),
          // Plus légère sur les bords : le voile se dissout dans l'eau.
          ...plume(h, width, random).flatMap(({ sheets, hair }) => [
            ...sheets.map((shape, k) => svg("path", { d: shape, fill: url(`ink${i}`), "fill-opacity": (0.62 * Math.sin((3.1416 * (k + 0.7)) / (sheets.length + 0.4)) ** 1.2).toFixed(2) })),
            svg("path", { d: hair, stroke: url(`ink${i}`), "stroke-width": 0.6, "stroke-opacity": 0.22 }),
          ]),
        ])]);
      }),
    ];
  };

  // ---------- Rubans : des bandes de soie qui se retournent en ondulant ----------
  // Une période de ruban, répétée : elle glisse d'une longueur exacte et recommence sans raccord.
  function ribbon(long, count, { y, swing, wide, phase, twist }) {
    const steps = 72;
    const turn = 6.283 / steps;
    const point = (s, side) => {
      const a = s * turn;
      const half = wide * Math.cos(a + twist);
      return [(s / steps) * long + side * wide * 0.5 * Math.sin(a + twist), y + swing * Math.sin(a + phase) + swing * 0.35 * Math.sin(2 * a + phase * 1.7) + side * half];
    };
    const line = (from, to, side) => times(to - from + 1, (i) => point(from + i, side).map(n1).join(" "));
    // Les endroits où le ruban se retourne : largeur nulle, deux fois par période.
    const first = Math.round((1.5708 - twist) / turn);
    return times(count * 2 + 2, (i) => {
      const [from, to] = [first + (i - 2) * (steps / 2), first + (i - 1) * (steps / 2)];
      return {
        front: i % 2 === 1, face: `M${line(from, to, 1).join("L")}L${line(from, to, -1).reverse().join("L")}z`,
        threads: [-0.72, -0.4, -0.1, 0.22, 0.5, 0.78].map((side) => `M${line(from, to, side).join("L")}`).join(""), edges: `M${line(from, to, 1).join("L")}M${line(from, to, -1).join("L")}`,
      };
    });
  }
  draw.rubans = (d, { w, h }) => {
    const random = randomOf(`${d.login} ribbons`);
    const [hues, most] = [[70, 25, 105, -20, 0], Math.min(h, 360)];
    const satin = (id, turn, [dark, mid, light]) => linear(id, [[0, hue(turn, dark)], [0.22, hue(turn, mid)], [0.42, hue(turn + 8, light)], [0.55, hue(turn, mid)], [0.8, hue(turn - 8, dark)], [1, hue(turn, mid)]], { x2: 1, y2: 0.25 });
    return [
      svg("defs", {}, [
        linear("silk-back", [[0, deep(20, ".27")], [1, deep(50, ".16")]], { x2: 1, y2: 1 }),
        ...hues.flatMap((turn, i) => [satin(`silk${i}`, turn, [".46", ".64", ".9"]), satin(`lining${i}`, turn - 25, [".26", ".36", ".5"])]),
      ]),
      svg("rect", { width: w, height: h, fill: url("silk-back") }),
      ...hues.map((_, i) => {
        const long = Math.max(420, w * (0.62 + ((i * 3) % 5) * 0.09));
        const shape = { y: 0, swing: most * (0.15 + random() * 0.1), wide: most * (0.1 + i * 0.022), phase: random() * 6.283, twist: random() * 6.283 };
        return at(0, h * (0.2 + ((i * 2) % 5) * 0.15), [svg("g", moves("cl-swell", 9 + i * 1.7, i * 3), [
          svg("g", moves("cl-slide", 34 - i * 3.5, i * 5, i % 2 ? `--from:${n1(-long)}px;--dx:0px` : `--dx:${n1(-long)}px`), ribbon(long, Math.ceil(w / long) + 1, shape).flatMap(({ front, face, threads, edges }) => [
            svg("path", { d: face, fill: url(front ? `silk${i}` : `lining${i}`) }),
            svg("path", { d: threads, stroke: front ? INK : BASE, "stroke-opacity": front ? 0.16 : 0.25, "stroke-width": 0.8 }), svg("path", { d: edges, stroke: INK, "stroke-opacity": front ? 0.5 : 0.16, "stroke-width": 0.9 }),
          ])),
        ])]);
      }),
    ];
  };

  // Les mêmes outils pour machines.js.
  I42.coverKit = { INK, BASE, GOLD, n1, times, hue, deep, linear, radial, url, moves, at, spot, dots, tip };
})();
