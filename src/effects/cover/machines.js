// Bannières animées : machines (circuit, pluie de code, égaliseur, mosaïque, arcade, drapeau de la coalition).
// Mêmes règles que lights.js, qui prête ses outils ; le mouvement est dans styles/effects/covers-lights.css.
(() => {
  const I42 = globalThis.I42;
  const { $, $$, svg } = I42.dom;
  const { clamp, randomOf, roomFor, hits } = I42.coverMath;
  const { draw, lift } = I42.covers;
  const { INK, BASE, GOLD, n1, times, hue, deep, linear, radial, url, moves, at, spot, dots } = I42.coverKit;
  const rect = (x, y, width, height, fill, more) => svg("rect", { x: n1(x), y: n1(y), width: n1(Math.max(0, width)), height: n1(Math.max(0, height)), fill, ...more });
  const line = (d, stroke, width, more) => svg("path", { d, stroke, "stroke-width": width, ...more });

  // ---------- Circuit : des pistes partent d'une puce, des impulsions les parcourent ----------
  draw.circuit = (d, { w, h, zones }) => {
    const random = randomOf(`${d.login} circuit`);
    const best = spot(zones, w, h, { w: 170, h: 130 });
    const size = clamp(best.size * 0.6, 62, 96);
    const [cx, cy, half, gap] = [best.x, best.y, size / 2, size / 7];
    const tracks = [];
    // Un faisceau de pistes parallèles : il part d'un côté de la puce, puis se décale en biais, toujours ensemble.
    const bus = (side, starts, drift) => {
      const jogs = times(5, (i) => [half + 60 + i * w * 0.13 + random() * w * 0.06, drift(i)]);
      const end = side > 0 ? w - cx : cx;
      starts.forEach(({ d: lead, x, y, long }, rank) => {
        let [px, py, path, length] = [x, y, lead, long];
        const stop = random() < 0.38 ? end * (0.35 + random() * 0.6) : end + 10;
        for (const [far, dy] of jogs) {
          const turn = far + (dy * (rank - starts.length / 2) > 0 ? -1 : 1) * Math.abs(rank - starts.length / 2) * 4.5;
          if (turn + Math.abs(dy) > stop || !dy) continue;
          path += `H${n1(cx + side * turn)}l${n1(side * Math.abs(dy))} ${n1(dy)}`;
          length += turn - px + Math.abs(dy) * 1.414;
          px = turn + Math.abs(dy); py += dy;
        }
        length += Math.max(0, stop - px);
        tracks.push({ d: `${path}H${n1(cx + side * stop)}`, length, end: stop < end ? [cx + side * stop, py] : null });
      });
    };
    for (const side of [1, -1]) {
      bus(side, times(6, (i) => { const y = cy + (i - 2.5) * gap; return { d: `M${n1(cx + side * half)} ${n1(y)}`, x: half, y, long: 0 }; }), (i) => (i % 2 ? 1 : -1) * (i > 0 ? 14 + random() * 12 : 0));
      for (const up of [-1, 1]) {
        bus(side, times(3, (i) => {
          const [x, rise] = [(2.5 - i) * gap, half + 10 + i * 10];
          return { d: `M${n1(cx + side * x)} ${n1(cy + up * half)}V${n1(cy + up * rise)}l${side * 9} ${up * 9}`, x: x + 9, y: cy + up * (rise + 9), long: rise - half + 13 };
        }), () => up * (10 + random() * 26));
      }
    }
    const pins = times(6, (i) => (i - 2.5) * gap).flatMap((n) => [[n, -half - 4], [n, half + 4], [-half - 4, n], [half + 4, n]]);
    const cells = times(16, (i) => [-size * 0.18 + (i % 4) * size * 0.12, -size * 0.18 + Math.floor(i / 4) * size * 0.12]);
    const part = (x, y, a, b) => at(x, y, [rect(-a / 2 - 3, -b / 2 + 2, a + 6, b - 4, GOLD, { "fill-opacity": 0.6, rx: 1 }), rect(-a / 2, -b / 2, a, b, deep(20, ".14"), { rx: 2, stroke: hue(0), "stroke-opacity": 0.5 }), line(`M${-a / 2 + 4} ${-b / 2 + 4}h${a - 8}`, INK, 1, { "stroke-opacity": 0.35 })]);
    const pulse = ({ d: path, length }, i) => {
      const long = 26 + (i % 4) * 14;
      // Le mouvement est sur chaque trait, pas sur leur groupe : le navigateur garde alors leurs couleurs calculées d'une image à l'autre.
      const { class: name, style } = moves(`cm-pulse${i % 3 ? "" : " cm-back"}`, 2.6 + length / 210, random() * 9, `--long:${long};--far:${n1(-length - 10)};stroke-dasharray:${long} ${n1(length + 400)}`);
      return [[i % 2 ? 30 : 0, ".75", 7, { "stroke-opacity": 0.28 }], [i % 2 ? 40 : 10, ".93", 2.4]].map(([turn, light, wide, more]) => line(path, hue(turn, light), wide, { "stroke-linecap": "round", class: name, style, ...more }));
    };
    return [
      svg("defs", {}, [
        linear("board", [[0, hue(10, ".3", "min(c, .07)")], [1, deep(35, ".17")]], { x2: 1, y2: 1 }), radial("chip-glow", [[0, hue(0, ".78"), 0.6], [1, hue(10), 0]]),
        linear("chip", [[0, deep(10, ".34")], [1, deep(20, ".13")]], { x2: 1, y2: 1 }), linear("die", [[0, hue(45, ".9")], [1, hue(-10, ".62")]], { x2: 1, y2: 1 }),
      ]),
      rect(0, 0, w, h, url("board")), dots(times((w / 26) * (h / 26), (i) => [13 + (i % Math.round(w / 26)) * 26, 13 + Math.floor(i / Math.round(w / 26)) * 26]), 2, hue(0, ".6"), { "stroke-opacity": 0.22 }),
      line(tracks.map((t) => t.d).join(""), BASE, 6, { "stroke-opacity": 0.35 }), line(tracks.map((t) => t.d).join(""), hue(0, ".55"), 2.6, { "stroke-linejoin": "round" }),
      ...[[11, hue(8, ".68")], [5, deep(20, ".16")]].map(([wide, color]) => dots(tracks.flatMap(({ end }) => (end ? [end] : [])), wide, color)),
      ...tracks.flatMap(pulse),
      ...[[w * 0.965, h * 0.12, 34, 18], [w * 0.955, h * 0.9, 24, 12], [w * 0.03, h * 0.1, 30, 16], [w * 0.05, h * 0.93, 26, 12], [w * 0.74, h * 0.955, 24, 10]].map((spec) => part(...spec)),
      at(cx, cy, [
        svg("circle", { r: n1(size * 1.7), fill: url("chip-glow"), ...moves("cl-breath", 2.6) }),
        svg("path", { d: pins.map(([x, y]) => `M${n1(x - 3)} ${n1(y - 3)}h6v6h-6z`).join(""), fill: GOLD }),
        rect(-half, -half, size, size, url("chip"), { rx: 6, stroke: hue(0, ".7"), "stroke-width": 1.4 }),
        rect(-size * 0.29, -size * 0.29, size * 0.58, size * 0.58, deep(0, ".1"), { rx: 4, stroke: hue(0), "stroke-opacity": 0.6 }),
        ...times(4, (k) => svg("path", { d: cells.filter((_, i) => (i * 7 + Math.floor(i / 4)) % 4 === k).map(([x, y]) => `M${n1(x - size * 0.045)} ${n1(y - size * 0.045)}h${n1(size * 0.09)}v${n1(size * 0.09)}h${n1(-size * 0.09)}z`).join(""), fill: url("die"), ...moves("cl-blink", 0.9 + k * 0.45, k) })),
        svg("circle", { cx: n1(-half + 8), cy: n1(-half + 8), r: 2.4, fill: INK, "fill-opacity": 0.6 }),
      ]),
    ];
  };

  // ---------- Pluie de code : des mots du C qui tombent, sur trois profondeurs ----------
  const WORDS = ["malloc", "while", "return", "NULL", "struct", "write", "free", "fork", "pipe", "int", "char*", "void", "static", "sizeof", "0x2a", "42", "argv", "open", "read", "const"];
  draw.matrice = (d, { w, h }) => {
    const random = randomOf(`${d.login} code`);
    const pick = (list) => list[Math.floor(random() * list.length)];
    // Une traînée : un seul texte, une lettre par ligne ; le dégradé la fait naître du noir, la dernière lettre brille.
    const stream = (x, y, size, paint) => {
      const [letters, wanted] = [[], 9 + Math.floor(random() * 12)];
      while (letters.length < wanted) letters.push(...(random() < 0.62 ? pick(WORDS) : times(3, () => pick([..."{}[]();*&<>=+-/%#!?:0123456789"]))));
      const head = letters.pop();
      const write = (chars, from, fill) => { const node = svg("text", { x: chars.map(() => n1(x)).join(" "), y: chars.map((_, i) => n1(from + i * size)).join(" "), "font-size": size, "text-anchor": "middle", fill }); node.textContent = chars.join(""); return node; };
      const end = y + letters.length * size;
      return [svg("ellipse", { cx: n1(x), cy: n1(end - size * 0.35), rx: size * 1.3, ry: size * 1.5, fill: url("code-head") }), write(letters, y, url(paint)), write([head], end, INK)];
    };
    // Un groupe tient dans sa tranche de largeur, sur sa propre feuille : elle glisse sans que les lettres soient redessinées.
    const layer = ({ size, groups, each, seconds, paint, opacity }) => {
      const step = size * 1.15;
      const columns = Math.ceil(w / step);
      const loop = h + size * 24;
      const order = times(groups, (g) => times(columns / groups, (i) => Math.floor((g / groups) * columns) + i).sort(() => random() - 0.5));
      return times(groups, (g) => {
        const drops = times(each, (i) => stream((order[g][i % order[g].length] + 0.5) * step, ((i + random() * 0.6) / each) * loop, size, paint)).flat();
        const id = `i42-cv-drops${size}-${g}`;
        const kids = svg("g", { class: "i42-cover-code", "font-weight": 700, opacity }, [svg("g", { id }, drops), svg("use", { href: `#${id}`, y: n1(-loop) })]);
        const [from, to] = [Math.min(...order[g]) * step - size, (Math.max(...order[g]) + 1) * step + size];
        return lift(svg("g", moves("cm-fall", seconds * (0.75 + random() * 0.6), random() * 30, `--dy:${n1(loop)}px`), [kids]), { x: from, y: -loop, w: to - from, h: loop + h });
      });
    };
    return [
      svg("defs", {}, [
        linear("code-sky", [[0, deep(10, ".1")], [0.7, deep(10, ".17")], [1, hue(0, ".32", "min(c, .08)")]]), radial("code-head", [[0, hue(0, ".85"), 0.36], [1, hue(0), 0]]),
        linear("code-far", [[0, hue(20, ".55"), 0], [1, hue(20, ".62")]]), linear("code-mid", [[0, hue(0, ".62"), 0.05], [0.4, hue(0, ".72"), 0.9], [1, hue(0, ".9")]]), linear("code-near", [[0, hue(-10, ".7"), 0], [1, hue(0, ".9")]]),
      ]),
      rect(0, 0, w, h, url("code-sky")),
      ...layer({ size: 10, groups: 8, each: 9, seconds: 24, paint: "code-far", opacity: 0.8 }),
      ...layer({ size: 16, groups: clamp(Math.round(w / 90), 5, 18), each: 6, seconds: 13, paint: "code-mid", opacity: 1 }),
      ...layer({ size: 25, groups: clamp(Math.round(w / 190), 3, 9), each: 2, seconds: 8, paint: "code-near", opacity: 0.9 }),
    ];
  };

  // ---------- Égaliseur : des colonnes de diodes et leur reflet ----------
  draw.egaliseur = (d, { w, h, zones }) => {
    const random = randomOf(`${d.login} beat`);
    const best = spot(zones, w, h, { w: 220, h: 150 });
    const count = clamp(Math.round(w / 24), 18, 56);
    const [pitch, ground] = [w / count, h * 0.8];
    const near = (x, center, wide) => Math.exp(-(((x - center) / wide) ** 2));
    const bars = times(count, (i) => {
      const x = (i + 0.5) * pitch;
      const loud = 0.5 + 0.5 * Math.max(near(x, best.x, w * 0.13), near(x, w * 0.97, w * 0.07), near(x, w * 0.06, w * 0.08), 0.5 * near(x, w * 0.38, w * 0.1));
      const [tall, wide] = [Math.min(h, 420) * 0.74 * loud * (0.8 + random() * 0.2), pitch * 0.68];
      return at(x, ground, [svg("g", moves(`cm-beat cm-beat${i % 4}`, 1.5 + random() * 1.3, i * 0.17 + random() * 0.5), [
        rect(-wide / 2, -tall, wide, tall, url("eq-bar")), rect(-wide / 2, -tall, wide, 4, INK), rect(-wide / 2, 3, wide, tall * 0.32, url("eq-mirror")),
      ])]);
    });
    return [
      svg("defs", {}, [
        radial("eq-glow", [[0, hue(20, ".72"), 0.55], [1, hue(20), 0]]),
        linear("eq-bar", [[0, hue(75, ".78")], [0.35, hue(35, ".76")], [1, hue(-5, ".62")]]), linear("eq-mirror", [[0, hue(0, ".62"), 0.5], [1, hue(20, ".6"), 0]]),
      ]),
      rect(0, 0, w, h, deep(20, ".13")),
      ...[[best.x, 1], [w * 0.97, 0.8], [w * 0.05, 0.7]].map(([x, k], i) => svg("ellipse", { cx: n1(x), cy: n1(ground), rx: n1(300 * k), ry: n1(h * 0.75 * k), fill: url("eq-glow"), ...moves("cl-breath", 0.95 + i * 0.4) })),
      ...bars,
      // Les fentes entre les diodes : fixes, les colonnes glissent derrière.
      line(times(h / 8 + 1, (i) => `M0 ${n1(ground - i * 8 - 1)}H${n1(w)}`).join(""), deep(20, ".13"), 2.4), line(times((h - ground) / 8 + 1, (i) => `M0 ${n1(ground + 7 + i * 8)}H${n1(w)}`).join(""), deep(20, ".13"), 2.4),
      line(`M0 ${n1(ground + 1)}H${n1(w)}`, hue(10, ".85"), 1.4, { "stroke-opacity": 0.8 }),
    ];
  };

  // ---------- Mosaïque : des carreaux de faïence qui se retournent, l'onde part du vide entre les textes ----------
  const FACES = {
    // Chaque face : fond, puis [tracé, couleur]. Dessinées sur 100 × 100, centrées.
    a: (turn) => [deep(turn + 15, ".3"), [
      [times(4, (i) => { const [x, y] = [[-50, -50], [50, -50], [50, 50], [-50, 50]][i]; return `M${x} ${y}m-34 0a34 34 0 1 0 68 0a34 34 0 1 0-68 0`; }).join(""), hue(turn, ".58")],
      [times(4, (i) => { const [x, y] = [[-50, -50], [50, -50], [50, 50], [-50, 50]][i]; return `M${x} ${y}m-20 0a20 20 0 1 0 40 0a20 20 0 1 0-40 0`; }).join(""), hue(turn + 45, ".84")],
      ["M0-46Q10-10 46 0Q10 10 0 46Q-10 10-46 0Q-10-10 0-46z", hue(turn, ".8")], ["M0-19L19 0L0 19L-19 0z", deep(turn + 15, ".24")], ["M-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0", INK],
    ]],
    b: (turn) => [hue(turn + 45, ".66"), [
      ["M-50-50Q-8-42 0 0Q-42-8-50-50zM50-50Q42-8 0 0Q8-42 50-50zM50 50Q8 42 0 0Q42 8 50 50zM-50 50Q-42 8 0 0Q-8 42-50 50z", hue(turn + 45, ".87", "min(c, .05)")],
      ["M0-50L13-27L0-14L-13-27zM0 50L13 27L0 14L-13 27zM-50 0L-27 13L-14 0L-27-13zM50 0L27 13L14 0L27-13z", hue(turn - 10, ".42")], ["M-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0", hue(turn + 20, ".86")],
    ]],
  };
  draw.mosaique = (d, { w, h, zones }) => {
    const best = spot(zones, w, h, { w: 200, h: 150 });
    const rows = Math.max(2, Math.round(h / Math.max(92, Math.sqrt((w * h) / 42))));
    const size = h / rows;
    const columns = Math.ceil(w / size);
    const [left, loop, far] = [(w - columns * size) / 2, 12, Math.hypot(w, h)];
    const face = (name, turn, id) => { const [back, shapes] = FACES[name](turn); return svg("g", { id: `i42-cv-${id}` }, [rect(-48.5, -48.5, 97, 97, back, { rx: 4 }), svg("g", { "clip-path": url("tile-cut") }, shapes.map(([path, fill]) => svg("path", { d: path, fill }))), rect(-48.5, -48.5, 97, 97, url("tile-shine"), { rx: 4 }), line("M-46-47H46", INK, 1.6, { "stroke-opacity": 0.4 })]); };
    const tile = (name, i, late, on) => svg("g", moves(`cm-${name}${on ? " cm-on" : ""}`, loop, late), [svg("use", { href: `#i42-cv-tile-${name}${i}` })]);
    return [
      svg("defs", {}, [
        svg("clipPath", { id: "i42-cv-tile-cut" }, [rect(-48.5, -48.5, 97, 97, "#fff", { rx: 4 })]), linear("tile-shine", [[0, "#fff", 0.22], [0.48, "#fff", 0.03], [0.5, "#000", 0.02], [1, "#000", 0.3]], { x2: 1, y2: 1 }),
        face("a", 0, "tile-a0"), face("a", 30, "tile-a1"), face("b", 0, "tile-b0"), face("b", -45, "tile-b1"),
      ]),
      rect(0, 0, w, h, deep(20, ".12")),
      ...times(rows * columns, (n) => {
        const [col, row] = [n % columns, Math.floor(n / columns)];
        const [x, y, kind] = [left + (col + 0.5) * size, (row + 0.5) * size, (col + row) % 2];
        const late = loop - (Math.hypot(x - best.x, y - best.y) / far) * 7.5;
        return svg("g", { transform: `translate(${n1(x)} ${n1(y)}) scale(${(size / 100).toFixed(3)})` }, [tile("a", kind, late), tile("b", kind, late, (col * 3 + row * 5) % 7 < 3)]);
      }),
    ];
  };

  // ---------- Arcade : un vaisseau, des astéroïdes, des insectes de code et des pièces, en gros pixels ----------
  const SPRITES = {
    ship: "..aa/..aaa/ddaaaal/daaaaaallss/iaaaaaaallsslll/daaaaaallss/ddaaaal/..aaa/..aa",
    rock: "..rrrr/.rrqrrrr/rrqqrrrrr/rrqrrrdrr/rrrrrddrr/rdrrrrrrt/rddrrrrtt/.rdrrttt/...tttt",
    bug: "......hhh.hhh/.....hhhhhhh/......hhhhh/..ssssssss/.siissbssbss/.sibssbssbssss/..ssssbssbss/....b..b..b",
    coin: "..ggg/.ghhgg/ghggggg/ghgkkgg/ghgkkgg/ghggggg/.gggkk/..ggg",
    boom: "g....h....g/.g..h...g/...h.i.h/..g.iii.g/.h.iihii.h/h.iihhhii.h/.h.iihii.h/..g.iii.g/...h.i.h/.g...h..g/g....h....g",
    heart: ".pp.pp/ppppppp/pipppppp/.ppppp/..ppp/...p",
  };
  const PIXELS = {
    a: hue(0, ".7"), l: hue(0, ".88"), d: hue(0, ".48"), i: INK, b: BASE, s: hue(-60, ".72"), g: GOLD, h: "oklch(.95 .09 95)", k: "oklch(.66 .13 65)",
    r: hue(30, ".58", "min(c, .05)"), q: hue(30, ".76", "min(c, .05)"), t: hue(30, ".38", "min(c, .05)"), p: "oklch(.68 .2 18)",
  };
  // Un dessin en lettres devient un tracé par couleur, centré sur (0, 0).
  function sprite(name, px) {
    const rows = SPRITES[name].split("/");
    const wide = Math.max(...rows.map((row) => row.length));
    const paths = {};
    rows.forEach((row, y) => { for (const run of row.matchAll(/([a-z])\1*/g)) paths[run[1]] = `${paths[run[1]] ?? ""}M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`; });
    return svg("g", { transform: `scale(${px}) translate(${-wide / 2} ${-rows.length / 2})` }, Object.entries(paths).map(([key, path]) => svg("path", { d: path, fill: PIXELS[key] })));
  }
  const DIGITS = { 0: "75557", 1: "26227", 2: "71747", 3: "71717", 4: "55711", 5: "74717", 6: "74757", 7: "71111", 8: "75757", 9: "75717", S: "74717", C: "74447", O: "75557", R: "75765", E: "74747" };
  const spell = (text, x, y, px, fill) => svg("path", { fill, d: [...text].flatMap((char, n) => [...DIGITS[char]].flatMap((bits, row) => times(3, (col) => (bits & (4 >> col) ? `M${x + (n * 4 + col) * px} ${y + row * px}h${px}v${px}h${-px}z` : "")))).join("") });
  draw.arcade = (d, { w, h, zones }) => {
    const random = randomOf(`${d.login} arcade`);
    const best = spot(zones, w, h, { w: 260, h: 130 });
    const [px, low] = [clamp(Math.round(Math.min(h / 72, w / 100)), 3, 5), Math.min(h, 330)];
    const snap = (n) => Math.round(n / px) * px;
    const reach = clamp((best.wide - 16 * px) / 2, 56, 116);
    const [shipX, foeX, lane, drop, loop] = [snap(best.x - reach), snap(best.x + reach), snap(best.y - Math.min(best.size * 0.2, 34)), snap(Math.min(best.size * 0.4, 68)), 7];
    const move = (name, late = 0, more = "") => moves(`cm-${name}`, loop, late, more);
    // Un duel : un tir, l'explosion, la pièce ramassée.
    const duel = (foe, y, late) => [
      at(foeX, y, [svg("g", move("foe", late, `--dx:${snap(w * 0.3)}px`), [sprite(foe, px)])]),
      at(shipX + 9 * px, y, [svg("path", { d: `M0 ${-px / 2}h${5 * px}v${px}h${-5 * px}z`, fill: PIXELS.h, ...move("bolt", late, `--dx:${foeX - shipX - 13 * px}px`) })]),
      at(foeX, y, [svg("g", move("boom", late), [sprite("boom", px)]), svg("g", move("coin", late, `--dx:${shipX - foeX + 8 * px}px`), [sprite("coin", px)])]),
    ];
    const long = snap(Math.max(w, 480));
    const hills = (base, high, step, seconds, fill) => {
      const steps = Math.floor(long / (step * px));
      const tops = times(steps, (i) => snap(base - high * (0.5 + 0.3 * Math.sin((i / steps) * 25.13) + 0.2 * Math.sin((i / steps) * 69.1 + 1)) - random() * px * 1.5));
      const width = long / steps;
      return svg("path", { d: `M0 ${h}${times(steps * 2, (i) => `V${tops[i % steps]}h${n1(width)}`).join("")}V${h}z`, fill, ...moves("cl-slide", seconds, 0, `--dx:${-long}px`) });
    };
    const [cx, cy, r] = [w * 0.985, h * 0.98, Math.round(low * 0.4 / px)];
    // La planète : trois disques décalés vers la lumière, et des cratères.
    const disc = (key, dx, dy, part, clip = r) => svg("path", { fill: PIXELS[key], d: times(r * 2 + 1, (i) => {
      const y = i - r;
      const [out, own] = [clip * clip - y * y, (r * part) ** 2 - (y - dy * r) ** 2].map((n) => Math.round(Math.sqrt(Math.max(0, n))));
      const [from, to] = [Math.max(-out, Math.round(dx * r) - own), Math.min(out, Math.round(dx * r) + own)];
      return own && to > from ? `M${snap(cx) + from * px} ${snap(cy) + y * px}h${(to - from) * px}v${px}h${(from - to) * px}z` : "";
    }).join("") });
    const planet = [disc("d", 0, 0, 1), disc("a", -0.2, -0.16, 0.96), disc("l", -0.34, -0.3, 0.6), disc("a", -0.55, -0.2, 0.13), disc("a", -0.18, -0.5, 0.1), disc("d", -0.1, 0.1, 0.17), disc("d", -0.62, 0.3, 0.1)];
    const stars = times(3, (k) => { const path = times(20, () => [random() * long, random() * h * 0.86]).flatMap(([x, y]) => [0, long].map((more) => `M${snap(x) + more} ${snap(y)}h${k > 1 ? px : 2}v${k > 1 ? px : 2}h${k > 1 ? -px : -2}z`)).join(""); return svg("path", { d: path, fill: k === 1 ? PIXELS.l : INK, "fill-opacity": 0.35 + k * 0.22, ...moves("cl-slide", 60 - k * 20, k * 7, `--dx:${-long}px`) }); });
    // Le score vient du niveau. Il se pose dans un coin ou un vide sans texte ni acteur, sinon il n'est pas dessiné.
    const over = (node) => Object.assign(node, { above: true });
    const busy = [...zones, { x: w - 190, y: 62, w: 190, h }, { x: shipX - 50, y: lane - 30, w: foeX - shipX + 100, h: drop + 60 }];
    const empty = roomFor(busy, w, h, { w: 84, h: 48 }, { gap: 10, enough: 1 });
    const corner = [[w - 96, 14], [14, 12]].find(([x, y]) => !hits(zones, x, y, 84, 48, 4)) ?? (empty.scale >= 1 && [empty.x + (empty.w - 84) / 2, Math.round(empty.y)]);
    const score = corner && svg("g", { transform: `translate(${Math.round(corner[0])} ${corner[1]})` }, [spell("SCORE", 0, 0, 3, PIXELS.l), spell(String(Math.round((d.level ?? 0.42) * 1000)).padStart(6, "0").slice(-6), 0, 21, 3, INK), ...times(3, (i) => at(7 + i * 18, 46, [sprite("heart", 2)]))]);
    return [
      svg("defs", {}, [linear("arcade-sky", [[0, deep(30, ".13")], [0.6, hue(40, ".22", "min(c, .08)")], [1, hue(-20, ".36", "min(c, .12)")]])]),
      rect(0, 0, w, h, url("arcade-sky")), ...stars, ...planet,
      hills(h * 0.97, low * 0.2, 5, 46, hue(20, ".32", "min(c, .1)")), hills(h * 1.01, low * 0.12, 3, 24, hue(0, ".45", "min(c, .12)")),
      ...times(3, (i) => at(0, snap(h * [0.2, 0.62, 0.42][i]), [svg("g", moves("cl-slide", 26 + i * 9, i * 13, `--from:${w + 60}px;--dx:-60px`), [svg("g", moves("cm-tumble", 6 + i * 2), [sprite("rock", px - 1)])])])),
      at(Math.min(w * 0.955, w - 12 * px), Math.min(h * 0.42, 190), [svg("g", moves("cm-march", 4), times(4, (i) => at((i % 2) * 13 * px * 0.8 - 5 * px, Math.floor(i / 2) * 11 * px * 0.8, [sprite("bug", px * 0.75)])))]),
      ...duel("rock", lane, 0), ...duel("bug", lane + drop, loop / 2),
      over(at(shipX, lane, [svg("g", move("ship", 0, `--dy:${drop}px`), [
        svg("path", { d: `M${-7.5 * px} ${-1.5 * px}h${-3 * px}v${px}h${-2 * px}v${px}h${2 * px}v${px}h${3 * px}z`, fill: GOLD, ...moves("cm-flame", 0.24) }), sprite("ship", px),
      ])])),
      ...(score ? [over(score)] : []),
    ];
  };

  // ---------- Drapeau : celui de la coalition, en bandes verticales qui suivent la même vague ----------
  // L'écusson du site, sans ses identifiants, avec la place qu'il occupe dans son propre dessin.
  function emblem() {
    const found = $(".profile-banner .coalition-flag--icon");
    const source = found?.matches("svg") ? found : $("svg", found ?? document.createElement("i"));
    if (!source) return null;
    let box = source.getBBox();
    if (!box.width || !box.height) box = source.viewBox.baseVal; // pas affiché : la taille annoncée suffit
    if (!box?.width || !box.height) return null;
    const copy = source.cloneNode(true);
    for (const node of $$("[id], style, script", copy)) { if (node.matches("style, script")) node.remove(); else node.removeAttribute("id"); }
    return { nodes: [...copy.childNodes], box };
  }
  draw.drapeau = (d, { w, h, zones }) => {
    const best = spot(zones, w, h, { w: 170, h: 150 });
    const own = I42.fx.more("coverColor") ? "" : $(".profile-banner .coalition-flag--flag")?.style.fill || I42.page.bannerColor();
    const cloth = (light, more = "c") => `oklch(from ${own || "var(--cv-accent)"} ${light} ${more} h)`;
    const [main, count] = ["clamp(.46, l, .64)", clamp(Math.round(w / 28), 22, 48)];
    const [left, right, top, bottom] = [Math.min(16, w * 0.02), w * 0.985, h * 0.075, h * 0.925];
    const [step, long, loop] = [(right - left) / count, clamp(w * 0.34, 260, 470), 5.5];
    const icon = emblem();
    const size = Math.min(best.size * 1.02, h * 0.62, 190);
    const mark = icon && svg("g", { id: "i42-cv-emblem", fill: "#fff", transform: `translate(${n1(best.x)} ${n1(best.y)}) scale(${(size / Math.max(icon.box.width, icon.box.height)).toFixed(4)}) translate(${n1(-icon.box.x - icon.box.width / 2)} ${n1(-icon.box.y - icon.box.height / 2)})` }, icon.nodes);
    // Le tissu d'abord, l'écusson ensuite : pas de couture visible entre deux bandes.
    const strips = (what) => times(count, (i) => {
      const [x, part] = [left + (i + 0.5) * step, (i + 0.5) / count];
      const swing = 2 + Math.min(h, 340) * 0.045 * (0.35 + 0.65 * part);
      const lean = (Math.atan((swing * 6.283) / long) * 180) / Math.PI;
      if (what === "mark" && Math.abs(x - best.x) > (size + step) / 2 + 2) return [];
      return at(x, 0, [svg("g", moves("cm-wave", loop, loop * (1 - ((x / long) % 1)), `--a:${n1(swing)}px;--k:${n1(lean)}deg;--y:${n1(-swing * Math.sin((x / long) * 6.283))}px;--s:${n1(-lean * Math.cos((x / long) * 6.283))}deg`), what === "mark" ? [svg("g", { "clip-path": url("strip") }, [svg("use", { href: "#i42-cv-emblem", x: n1(-x) })])] : [
        rect(-step / 2 - 0.7, top, step + 1.4, bottom - top, url("cloth")), line(`M${n1(-step / 2 - 0.7)} ${n1(top + 8)}h${n1(step + 1.4)}M${n1(-step / 2 - 0.7)} ${n1(bottom - 8)}h${n1(step + 1.4)}`, "#fff", 1.6, { "stroke-opacity": 0.35 }),
      ])]);
    });
    // Les plis : des ombres qui avancent à la vitesse de la vague.
    const folds = (id, wide, seconds, slant) => svg("g", { transform: `skewX(${slant})` }, [svg("g", moves("cl-slide", seconds, 0, `--dx:${n1(wide)}px`), times(Math.ceil((w + h) / wide) + 2, (i) => rect((i - 1) * wide - 40, 0, wide + 0.5, h, url(id))))]);
    return [
      svg("defs", {}, [
        svg("clipPath", { id: "i42-cv-strip" }, [rect(-step / 2 - 0.7, 0, step + 1.4, h, "#fff")]), ...(mark ? [mark] : []),
        linear("flag-sky", [[0, cloth(".13", "min(c, .03)")], [1, cloth(".24", "min(c, .05)")]]), linear("cloth", [[0, cloth(`calc(${main} + .07)`)], [0.6, cloth(main)], [1, cloth(`calc(${main} - .1)`)]]),
        linear("fold", [[0, "#000", 0.02], [0.22, "#000", 0.5], [0.4, "#000", 0.08], [0.55, "#fff", 0.16], [0.72, "#000", 0], [1, "#000", 0.02]], { x2: 1, y2: 0 }), linear("crease", [[0, "#000", 0], [0.4, "#000", 0.2], [0.55, "#fff", 0.1], [0.7, "#000", 0], [1, "#000", 0]], { x2: 1, y2: 0 }),
        linear("pole", [[0, "oklch(.5 .02 80)"], [0.4, "oklch(.93 .03 90)"], [1, "oklch(.42 .02 70)"]], { x2: 1, y2: 0 }),
      ]),
      rect(0, 0, w, h, url("flag-sky")), ...strips("cloth"), ...(mark ? strips("mark").flat() : []), folds("fold", long, loop, -9), folds("crease", long * 0.62, loop * 0.8, 7),
      rect(left - 7, 0, 8, h, url("pole"), { rx: 3 }),
    ];
  };
})();
