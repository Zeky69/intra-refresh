// Bannières dessinées : signature, carte d'embarquement, code source, trame et pochoir.
// Même règle que landscapes.js : fn(d, { w, h, zones }) rend des nœuds SVG, en pixels.
(() => {
  const I42 = globalThis.I42;
  const { svg } = I42.dom;
  const { clamp, randomOf, roomFor, hits, campusCode, sourceOf } = I42.coverMath;
  const { draw } = I42.covers;
  const [INK, ACCENT, BASE] = ["var(--cv-ink)", "var(--cv-accent)", "var(--cv-base)"];
  const n1 = (n) => n.toFixed(1);
  const times = (n, fn) => Array.from({ length: Math.max(0, n) }, (_, i) => fn(i));

  // ---------- Signature : des tuiles tirées du login ----------
  // Chaque tuile dépend de sa place depuis la droite : le motif reste le même quand la fenêtre change de largeur.
  const TILES = [
    (s) => `M0 0A${s} ${s} 0 0 1 ${s} ${s}H0z`,
    (s) => `M0 0H${s}A${s} ${s} 0 0 1 0 ${s}z`,
    (s) => `M${s / 2} 0A${s / 2} ${s / 2} 0 0 1 ${s / 2} ${s}z`,
    (s) => `M0 0H${s}L0 ${s}z`,
    (s) => `M${s * 0.17} ${s / 2}a${s * 0.33} ${s * 0.33} 0 1 0 ${s * 0.66} 0a${s * 0.33} ${s * 0.33} 0 1 0 ${-s * 0.66} 0`,
    (s) => `M0 0A${s} ${s} 0 0 1 ${s} ${s}H${s * 0.62}A${s * 0.62} ${s * 0.62} 0 0 0 0 ${s * 0.38}z`,
  ];
  draw.signature = (d, { w, h }) => {
    const size = h / clamp(Math.round(h / 68), 2, 12);
    return times(Math.round(h / size), (row) => times(Math.ceil(w / size), (col) => {
      const random = randomOf(`${d.login} ${col} ${row}`);
      const [turn, tile, mood, light] = [Math.floor(random() * 4), Math.floor(random() * TILES.length), random(), random()];
      const paint = mood < 0.2 ? [ACCENT, 0.95] : mood < 0.38 ? [ACCENT, 0.34] : [INK, 0.06 + light * 0.2];
      return svg("path", {
        d: TILES[tile](size), fill: paint[0], "fill-opacity": paint[1].toFixed(2),
        transform: `translate(${n1(w - (col + 1) * size)} ${n1(row * size)}) rotate(${turn * 90} ${size / 2} ${size / 2})`,
      });
    })).flat();
  };

  // ---------- Carte d'embarquement vers le prochain milestone ----------
  const TICKET = { w: 560, h: 184 };
  const STUB = { w: 330, h: 62 }; // la version courte, pour la bannière la plus basse
  const paper = ({ w, h }, cut, notch, r) => svg("path", { d: `M${r} 0H${cut - notch}a${notch} ${notch} 0 0 0 ${notch * 2} 0H${w - r}a${r} ${r} 0 0 1 ${r} ${r}V${h - r}a${r} ${r} 0 0 1-${r} ${r}H${cut + notch}a${notch} ${notch} 0 0 0-${notch * 2} 0H${r}a${r} ${r} 0 0 1-${r}-${r}V${r}A${r} ${r} 0 0 1 ${r} 0z`, fill: INK });
  const perforation = (cut, from, to) => svg("path", { d: `M${cut} ${from}V${to}`, stroke: BASE, "stroke-opacity": 0.55, "stroke-width": 2, "stroke-dasharray": "0.1 7", "stroke-linecap": "round" });
  // Le trajet : une ligne de points et un avion.
  const flight = (x, y, long) => [
    svg("path", { d: `M${x} ${y}h${long}`, stroke: "var(--cv-deep)", "stroke-width": 2.5, "stroke-dasharray": "0.1 8", "stroke-linecap": "round" }),
    svg("path", { d: `M${x + long * 0.6} ${y}l-9-17h5l15 14h14q6 0 6 3t-6 3h-14l-15 14h-5z`, fill: "var(--cv-deep)" }),
  ];
  const write = (x, y, size, content, more = {}) => svg("text", { x, y, "font-size": size, fill: BASE, ...more }, [content]);
  const dateOf = (trip) => (trip.date ? I42.format.shortDate(new Date(trip.date)) : "Open");
  const stub = (d) => [
    paper(STUB, 246, 6, 11), perforation(246, 14, STUB.h - 10),
    write(16, 43, 34, campusCode(d.campus), { "font-weight": 780, "letter-spacing": "-1" }), ...flight(100, 31, 70), write(180, 43, 34, d.trip.code, { "font-weight": 780, "letter-spacing": "-1" }),
    write(259, 26, 12, "Date", { "fill-opacity": 0.72 }), write(259, 45, 15, dateOf(d.trip), { "font-weight": 650 }),
  ];
  function ticket(d) {
    const { trip } = d;
    const random = randomOf(`${d.login} ticket`);
    const cut = 432; // la ligne à détacher
    const field = (x, label, value) => [write(x, 140, 14, label, { "fill-opacity": 0.72 }), write(x, 164, 18, value, { "font-weight": 650 })];
    const from = d.campus || "Campus";
    const short = (text, max) => (text.length > max ? text.split(/[\s-]/)[0].slice(0, max) : text);
    const bars = [];
    for (let y = 22; y < 132;) { const thick = 1.4 + Math.floor(random() * 3) * 1.5; bars.push(`M${cut + 24} ${n1(y)}h54v${n1(Math.min(thick, 134 - y))}h-54z`); y += thick + 2 + random() * 1.6; }
    return [
      paper(TICKET, cut, 9, 14), perforation(cut, 18, TICKET.h - 14),
      write(24, 30, 14, "From", { "fill-opacity": 0.72 }), write(300, 30, 14, "To", { "fill-opacity": 0.72 }),
      write(22, 78, 52, campusCode(d.campus), { "font-weight": 780, "letter-spacing": "-1.5" }), write(298, 78, 52, trip.code, { "font-weight": 780, "letter-spacing": "-1.5" }),
      write(24, 103, 16, short(from, 22)), write(300, 103, 16, short(trip.name, 16)),
      ...flight(150, 58, 118),
      svg("path", { d: `M24 118H${cut - 24}`, stroke: BASE, "stroke-opacity": 0.2 }),
      ...field(24, "Passenger", d.login), ...field(182, "Date", dateOf(trip)), ...field(276, "Seat", d.seat || "Any"), ...(d.level === null ? [] : field(362, "Level", d.level.toFixed(2))),
      svg("path", { d: bars.join(""), fill: BASE }),
      write(cut + 24, 164, 18, `42 ${trip.code}`, { "font-weight": 700 }),
    ];
  }
  draw.billet = (d, { w, h, zones }) => {
    const random = randomOf(`${d.login} waves`);
    const [a, b] = [random() * 6, 0.7 + random() * 0.7];
    // Le fond des vrais billets : des vagues fines qui se croisent.
    const waves = times(26, (i) => {
      const k = i / 25 - 0.5;
      const points = times(Math.ceil(w / 12) + 1, (j) => {
        const x = j * 12;
        const swell = Math.sin((x / 300) * b + a) * 0.5 + Math.sin(x / 190 + a * 2) * 0.28;
        return `${x} ${n1(h * (0.5 + k * 1.15 * Math.cos((x / 420) * b + a)) + swell * h * 0.3)}`;
      });
      return svg("path", { d: `M${points.join("L")}`, fill: "none", stroke: i % 5 ? INK : ACCENT, "stroke-width": 1, "stroke-opacity": i % 5 ? 0.17 : 0.6 });
    });
    let [shape, make, room] = [TICKET, ticket, roomFor(zones, w, h, TICKET, { gap: 14, enough: 0.85 })];
    if (room.scale < 0.4) [shape, make, room] = [STUB, stub, roomFor(zones, w, h, STUB, { gap: 12, enough: 1 })];
    const scale = Math.min(shape === STUB ? 1 : 1.25, room.scale);
    if (scale < 0.6 && shape === STUB) return waves;
    const [x, y] = [room.x + room.w - shape.w * scale, room.y + (room.h - shape.h * scale) / 2];
    return [...waves, Object.assign(svg("g", { transform: `translate(${n1(x)} ${n1(y)}) scale(${scale.toFixed(3)})` }, make(d)), { above: true })];
  };

  // ---------- Code source ----------
  const WORDS = /("[^"]*"|<[^>]*>|\b\d[\d.]*\b|#include|\b(?:int|void|while|return|t_student)\b)/;
  const colored = (line) => line.split(WORDS).filter(Boolean).map((part) => {
    const value = /^["\d]/.test(part);
    return svg("tspan", value ? { fill: ACCENT } : WORDS.test(part) ? { "font-weight": 700 } : { "fill-opacity": 0.78 }, [part]);
  });
  const LINE = 1.45; // hauteur d'une ligne, en tailles de texte
  draw.code = (d, { w, h, zones }) => {
    const lines = sourceOf(d);
    const long = Math.max(...lines.map(([tab, text]) => tab * 4 + text.length)) * 0.602 + 3;
    const spot = (x, y, size, className, nodes) => svg("g", { transform: `translate(${n1(x)} ${n1(y)})`, "font-size": n1(size), fill: INK, class: `i42-cover-code ${className}` }, nodes);
    const indent = (tab, size) => n1(tab * 4 * 0.602 * size);
    const page = (x, y, size, from, count) => spot(x + size * 3, y, size, "", lines.slice(from, from + count).flatMap(([tab, text], i) => [
      svg("text", { x: n1(-size * 1.3), y: n1((i + 0.85) * size * LINE), "text-anchor": "end", "fill-opacity": 0.42 }, [String(from + i + 1)]),
      ...(text ? [svg("text", { x: indent(tab, size), y: n1((i + 0.85) * size * LINE) }, colored(text))] : []),
    ]));

    // Tout le fichier s'il y a la place, sinon les lignes qui parlent de la personne, comme dans une fenêtre d'éditeur.
    const roomOf = (count) => roomFor(zones, w, h, { w: long * 11.5, h: count * 11.5 * LINE }, { gap: 14, enough: 1.05 });
    const first = 4; // après l'accolade
    let [room, from] = [roomOf(lines.length), 0];
    if (room.scale < 0.95) [room, from] = [roomOf(5), first];
    if (room.scale < 0.8) [room, from] = [roomOf(3), first + 2];
    const size = Math.min(17, 11.5 * room.scale);
    const count = Math.min(lines.length - from, Math.floor(room.h / (size * LINE)));
    const text = size < 9 ? page(w - long * Math.min(13, w / long), 10, Math.min(13, w / long), 0, lines.length)
      : Object.assign(page(room.x + room.w - long * size, room.y + (room.h - count * size * LINE) / 2, size, from, count), { above: true, area: room });

    // Derrière, en très grand, sur toute la largeur : les mêmes lignes, puis les projets et leurs notes.
    const big = h > w ? h / 21 : Math.min(h / 5.4, w / 26);
    const column = (x, list) => spot(x, big * 0.2, big, "ghost", list.map((line, i) => svg("text", { x: 0, y: n1((i + 0.8) * big * 1.3), "font-weight": 700 }, colored(line))));
    const about = lines.slice(first).filter(([, line]) => line).map(([, line]) => line);
    const marks = [...d.projects].reverse().slice(0, 14).map((p) => `{ "${p.name}", ${p.mark} },`);
    const ghost = svg("g", { opacity: 0.17 }, h > w ? [column(big * 0.4, [...marks, ...about])] : [column(-big * 0.3, about), column(w * 0.62, marks.length ? marks : about.slice(3))]);
    return [ghost, text];
  };

  // ---------- Trame : des lumières en points d'imprimerie, la plus grande suit le niveau ----------
  draw.trame = (d, { w, h }) => {
    const random = randomOf(`${d.login} dots`);
    const large = 0.5 + ((d.level ?? 3) % 1) * 0.35;
    const lights = [[w * (0.74 + random() * 0.14), h * (0.7 + random() * 0.4), Math.max(Math.min(h, w * 0.8) * 1.1, 250) * (0.75 + large * 0.5), 1], ...times(Math.ceil(w / 420), (i) => [i * 420 + random() * 300, h * random(), h * (0.45 + random() * 0.4), 0.62])];
    const step = 11;
    const dots = { ink: "", accent: "" };
    // Grille tournée de 45 degrés, comme sur le papier journal.
    for (let row = 0; row * step * 0.5 < h + step; row++) {
      for (let x = row % 2 ? step / 2 : 0; x < w + step; x += step) {
        const y = row * step * 0.5;
        const main = lights.map(([lx, ly, size, force]) => Math.max(0, 1 - Math.hypot(x - lx, (y - ly) * 1.15) / size) * force);
        const value = Math.min(1, main.reduce((a, b) => a + b, 0) + 0.06 + 0.05 * Math.sin(x / 70 + y / 40));
        const r = Math.sqrt(value) * step * 0.405;
        if (r < 0.7) continue;
        dots[main[0] > 0.24 + random() * 0.2 ? "accent" : "ink"] += `M${n1(x - r)} ${n1(y)}a${n1(r)} ${n1(r)} 0 1 0 ${n1(r * 2)} 0a${n1(r)} ${n1(r)} 0 1 0 ${n1(-r * 2)} 0`;
      }
    }
    return [svg("path", { d: dots.ink, fill: INK, "fill-opacity": 0.3 }), svg("path", { d: dots.accent, fill: ACCENT })];
  };

  // ---------- Pochoir : le login en lettres géantes, coupées par le cadre ----------
  draw.pochoir = (d, { w, h }) => {
    const random = randomOf(`${d.login} spray`);
    const upright = h > w;
    const word = svg("text", { x: 0, y: 0, "font-weight": 850, "font-size": 200, fill: "url(#i42-cv-spray)", class: "i42-cover-word" }, [d.login]);
    const cuts = svg("path", { stroke: BASE, "stroke-width": 7, fill: "none" });
    const letters = svg("g", {}, [word, cuts]);
    const spray = times(Math.round((w * h) / 1100), () => {
      const away = random() ** 0.6;
      return svg("circle", { cx: n1(random() * w), cy: n1(h * away), r: n1(0.4 + random() ** 4 * 2.6), fill: ACCENT, "fill-opacity": n1(0.15 + random() * 0.45) });
    });
    // Une fois dans la page : la taille exacte des lettres, puis les ponts du pochoir, un par lettre.
    letters.fit = () => {
      const long = word.getComputedTextLength();
      if (!long) return;
      const [width, height] = upright ? [h * 1.02, w] : [w * 1.01, h];
      const grow = Math.min(width / long, (height * 1.5) / 145);
      const base = upright ? 145 * grow * 0.94 : height * 1.02 + Math.max(0, 145 * grow - height) * 0.1;
      letters.setAttribute("transform", `${upright ? `translate(${w} 0) rotate(90)` : ""} translate(${n1(width - long * grow)} ${n1(base)}) scale(${grow.toFixed(3)})`);
      cuts.setAttribute("stroke-width", n1(Math.max(3, 7 / grow)));
      cuts.setAttribute("d", times(word.getNumberOfChars(), (i) => {
        const box = word.getExtentOfChar(i);
        return `M${n1(box.x + box.width / 2)} -180V60`;
      }).join(""));
    };
    return [...spray, letters];
  };
})();
