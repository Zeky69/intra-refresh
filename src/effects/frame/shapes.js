// Cadres de photo : les dessins, dans un carré de 120. Chaque cadre rend ce qui va derrière la photo (back), ce qui tourne (spin) et ce qui passe devant (front).
// d : { level, projects, done, total, login, campus, color, icon }. Une donnée inconnue vaut null, et le cadre s'en passe.
// La place de la photo dans chaque cadre est dans styles/effects/frames.css.
(() => {
  const I42 = globalThis.I42;
  const ACC = "var(--i-accent)", INK = "var(--i-ink)", ON = "var(--f-on)";
  const times = (n, fn) => Array.from({ length: Math.max(0, n) }, (_, i) => fn(i));
  const round = (n) => Number(n.toFixed(2));

  // ---------- Calculs ----------
  // Un point sur un cercle, 0° en haut, dans le sens des aiguilles.
  const at = (degrees, r, x = 60, y = 60) => {
    const a = ((degrees - 90) * Math.PI) / 180;
    return [round(x + r * Math.cos(a)), round(y + r * Math.sin(a))];
  };
  const polygon = (sides, r) => times(sides, (i) => at((i * 360) / sides, r).join(",")).join(" ");
  // Ce qui est fait du niveau en cours, sur 100.
  const partOf = (level) => (typeof level === "number" ? Math.round((level - Math.floor(level + 1e-6)) * 100) : 0);
  // Bord de timbre : des demi-cercles creusés, à intervalles égaux.
  function perforated(x, y, w, h, nx, ny, r) {
    const side = (n, length, dx, dy) => {
      const step = length / n, flat = step / 2 - r;
      return times(n, () => `l${round(dx * flat)} ${round(dy * flat)}a${r} ${r} 0 0 0 ${round(dx * 2 * r)} ${round(dy * 2 * r)}l${round(dx * flat)} ${round(dy * flat)}`).join("");
    };
    return `M${x} ${y}${side(nx, w, 1, 0)}${side(ny, h, 0, 1)}${side(nx, w, -1, 0)}${side(ny, h, 0, -1)}z`;
  }
  // Roue dentée : le tour extérieur, puis le trou.
  function gear(teeth, low, high, hole) {
    const turn = 360 / teeth;
    const edge = times(teeth, (i) => [[-0.3, low], [-0.19, high], [0.19, high], [0.3, low]].map(([a, r]) => at((i + a) * turn, r).join(" ")).join("L")).join("L");
    return `M${edge}zM60 ${60 - hole}a${hole} ${hole} 0 1 0 .1 0z`;
  }

  // ---------- Briques ----------
  const s = (tag, attributes, children) => I42.dom.svg(tag, attributes, children);
  const path = (d, attributes) => s("path", { d, ...attributes });
  const line = (d, width, stroke = ACC, more) => path(d, { fill: "none", stroke, "stroke-width": width, "stroke-linecap": "round", "stroke-linejoin": "round", ...more });
  const ring = (r, width, stroke, more) => s("circle", { cx: 60, cy: 60, r, fill: "none", stroke, "stroke-width": width, ...more });
  const dot = ([cx, cy], r, fill, more) => s("circle", { cx, cy, r, fill, ...more });
  const write = (x, y, size, text, more) => s("text", { x, y, "font-size": size, fill: "#26241f", ...more }, [String(text)]);
  const arc = (r, width, part) => (part > 0 ? [ring(r, width, ACC, { pathLength: 100, "stroke-dasharray": `${part} 100`, "stroke-linecap": "round", transform: "rotate(-90 60 60)" })] : []);
  const star = (x, y, r, more) => path(`M${times(10, (i) => at(i * 36, i % 2 ? r * 0.45 : r, x, y).join(" ")).join("L")}z`, { fill: ACC, ...more });
  // Les points d'une orbite : un par projet en cours, régulièrement espacés.
  const planets = (d, r, size) => times(Math.min(8, d.projects ?? 0), (i) => dot(at((i * 360) / Math.min(8, d.projects), r), i ? size * 0.78 : size, i ? INK : ACC));
  // Deux branches, une paire de feuilles par milestone : pleine quand il est validé. Nombre inconnu : toutes pareilles.
  function laurels(d, r = 50) {
    const count = Math.max(5, Math.min(8, d.total ?? 6));
    const known = typeof d.done === "number";
    const step = 112 / (count - 1);
    const stem = [at(184, r), at(292, r)];
    return [0, 1].map((side) => s("g", side ? { transform: "translate(120 0) scale(-1 1)" } : {}, [
      line(`M${stem[0].join(" ")}A${r} ${r} 0 0 1 ${stem[1].join(" ")}`, 1.6),
      ...times(count, (i) => {
        const a = 190 + i * step, [x, y] = at(a, r);
        return path("M0 1C4.500-5 4.500-12 0-18-6-13-6-5 0 1z", { fill: ACC, opacity: known ? (i < d.done ? 1 : 0.3) : 0.75, transform: `translate(${x} ${y}) rotate(${round(a + 62)})` });
      }),
    ]));
  }
  const corners = (lower = true) => line(`M4 26V12q0-8 8-8h14M94 4h14q8 0 8 8v14${lower ? "M116 94v14q0 8-8 8H94M26 116H12q-8 0-8-8V94" : ""}`, 4);
  const levelTag = (d) => (d.level === null ? [] : [
    s("rect", { class: "small", x: 40, y: 102, width: 40, height: 17, rx: 8.5, fill: ACC }),
    write(60, 114.6, 12, d.level.toFixed(2), { "text-anchor": "middle", "font-weight": 750, fill: ON }),
  ]);
  const PAPER = "#f4f1e8";
  // Un texte de timbre ou de polaroid rapetisse au lieu d'être coupé.
  const fit = (text, width, size) => Math.min(size, round(width / Math.max(1, String(text).length * 0.56)));

  // ---------- Les douze cadres ----------
  const SHAPES = {
    niveau: (d) => ({
      back: [ring(54, 5, INK, { "stroke-opacity": 0.24 }), ...arc(54, 5, partOf(d.level))],
      front: levelTag(d),
    }),
    viseur: (d) => ({ back: [corners()] }),
    hexagone: (d) => ({
      back: [
        s("polygon", { points: polygon(6, 57), fill: "none", stroke: ACC, "stroke-width": 3.5, "stroke-linejoin": "round" }),
        s("polygon", { points: polygon(6, 50.5), fill: "none", stroke: INK, "stroke-opacity": 0.5, "stroke-width": 1.2 }),
      ],
    }),
    timbre: (d) => ({
      back: [
        path(perforated(7, 3, 106, 114, 10, 11, 3), { fill: PAPER }),
        write(17, 107, fit(d.campus || "42", d.level === null ? 86 : 47, 11), d.campus || "42", { "font-weight": 700 }),
        ...(d.level === null ? [] : [write(103, 107.500, 13, d.level.toFixed(2), { "text-anchor": "end", "font-weight": 800 })]),
      ],
    }),
    orbite: (d) => ({
      back: [ring(54, 1.5, INK, { "stroke-opacity": 0.34 })],
      spin: planets(d, 54, 5.6),
    }),
    disque: (d) => ({
      spin: [
        s("circle", { cx: 60, cy: 60, r: 59, fill: "#0b0b0c", stroke: "#fff", "stroke-opacity": 0.2, "stroke-width": 0.8 }),
        ...times(8, (i) => ring(55.500 - i * 3, 0.8, "#fff", { "stroke-opacity": 0.15 })),
        path("M60 60 24 13A59 59 0 0 1 48 2zM60 60l36 47a59 59 0 0 1-24 11z", { fill: "#fff", opacity: 0.1 }),
        ring(31, 4, ACC),
      ],
    }),
    blason: (d) => ({
      back: [
        path("M60 3 112 15v44c0 30-22 48-52 58C30 107 8 89 8 59V15z", { fill: d.color || "var(--i-seed)" }),
        line("M60 9 106.500 19.700V59c0 26-19 42.500-46.500 51.700C32.500 101.500 13.500 85 13.500 59V19.700z", 1.4, "#fff", { "stroke-opacity": 0.5 }),
      ],
      icon: true,
    }),
    lauriers: (d) => ({
      back: laurels(d),
    }),
    engrenage: (d) => ({
      spin: [path(gear(12, 50.500, 59, 42), { fill: ACC, "fill-rule": "evenodd" })],
    }),
    polaroid: (d) => ({
      back: [
        s("rect", { x: 9, y: 3, width: 102, height: 114, rx: 3, fill: "#f6f4ee" }),
        write(60, 108, fit(d.login || "42", 88, 15), d.login || "42", { "text-anchor": "middle", "font-weight": 650, "font-style": "italic" }),
      ],
    }),
    ecran: (d) => ({
      back: [
        path("M14 2h92q8 0 8 8v92q0 6-6 6H12q-6 0-6-6V10q0-8 8-8z", { fill: "#d8d3c4" }),
        path("M14 108h92v7q0 4-4 4H18q-4 0-4-4z", { fill: "#bdb7a6" }),
        s("rect", { x: 17, y: 11, width: 86, height: 75, rx: 8, fill: "#3a3933" }),
        line("M68 97h30", 3, "#3a3933"),
        dot([21, 97], 2.2, "var(--i-seed)"),
      ],
    }),
    pixel: (d) => ({
      back: [path("M24 0h72v8h8v8h8v8h8v72h-8v8h-8v8h-8v8H24v-8h-8v-8H8v-8H0V24h8v-8h8V8h8zM28 10v8h-8v8h-8v68h8v8h8v8h64v-8h8v-8h8V26h-8v-8h-8v-8z", { fill: ACC, "fill-rule": "evenodd" })],
    }),
    // Sans cadre choisi, « Growing frame » en fabrique un, qui gagne une pièce par milestone.
  };

  I42.frames = { SHAPES, math: { at, polygon, partOf, perforated, gear, fit } };
})();
