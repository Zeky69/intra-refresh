// Bannières en 3D : la matière d'un design de effects/signature/ sur toute la bannière (papier, kintsugi, papillons).
// Une seule toile, gardée quand la bannière est redessinée. Elle dort hors de l'écran et une fois figée ; une machine lente reçoit une image
// moins fine. Sans carte graphique : un dessin simple dans le même esprit.
(() => {
  const I42 = globalThis.I42;
  const { el, svg } = I42.dom;
  const { clamp, seedOf, randomOf, roomFor } = I42.coverMath;
  const { covers } = I42;
  const MOST = 1.3e6; // pixels : au-delà, l'œil ne voit plus la différence. En dessous, un peu plus fin que l'écran : les bords restent lisses
  const PACE = { papier: 20, kintsugi: 24, papillons: 30, dragon: 24, eclats: 30, deferlante: 30, armure: 30, kitsune: 30, anime: 30, manga: 30, baleine: 30 }; // images par seconde : une lumière qui glisse en demande moins qu'une aile

  // ---------- Sans carte graphique ----------
  const n1 = (n) => n.toFixed(1), times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  const tone = (light, colour = "c") => `oklch(from var(--cv-accent) ${light} ${colour} h)`;
  const plain = {
    baleine(d, { w, h }, room) {
      const x = clamp(room.x, 0.55, 0.82) * w, sea = h * 0.70, u = h * 0.5, skin = d.accent ?? "#3b74cf", random = randomOf(`${d.login} whale`);
      const at = (a, b) => `${n1(x + a * u)} ${n1(h * 0.36 - b * u)}`, girl = x - h * 0.62;
      const sky = [["#1d1450", 0], ["#51297f", 0.16], ["#a13c92", 0.32], ["#f0607f", 0.46], ["#ffa27a", 0.58]].map(([fill, y]) => svg("rect", { y: n1(h * y), width: w, height: n1(h - h * y), fill }));
      const cloud = (i) => { const a = (i < 5 ? i * 0.09 : 0.78 + (i - 5) * 0.07) * w, r = h * (0.08 + random() * 0.10); return svg("circle", { cx: n1(a), cy: n1(sea - r * 0.4), r: n1(r), fill: i % 2 ? "#7a3d8f" : "#a24f98" }); };
      return [...sky, ...times(40, () => svg("circle", { cx: n1(random() * w), cy: n1(random() * h * 0.3), r: n1(0.6 + random()), fill: "#fff2dc" })), svg("circle", { cx: n1(x), cy: n1(h * 0.52), r: n1(h * 0.24), fill: "#ffe6b8" }), ...times(9, cloud),
        svg("rect", { y: n1(sea), width: w, height: n1(h - sea), fill: "#5a2a72" }), ...times(16, (i) => svg("rect", { x: n1(random() * w), y: n1(sea + (h - sea) * (0.05 + i / 17)), width: n1(w * (0.03 + random() * 0.10)), height: n1(1 + i * 0.25), rx: 2, fill: i % 3 ? "#ff9a86" : "#7fd0e6", opacity: 0.7 })),
        svg("path", { d: `M${at(-0.95, 0)}C${at(-0.70, 0.30)} ${at(-0.10, 0.40)} ${at(0.45, 0.14)}C${at(0.62, 0.06)} ${at(0.74, 0.08)} ${at(0.84, 0.16)}L${at(0.96, 0.44)}L${at(0.94, 0.14)}L${at(1.16, -0.02)}C${at(0.90, 0)} ${at(0.70, -0.08)} ${at(0.40, -0.06)}C${at(0, -0.22)} ${at(-0.60, -0.24)} ${at(-0.95, 0)}z`, fill: skin, stroke: "#0c0a30", "stroke-width": n1(h * 0.012) }),
        svg("path", { d: `M${at(-0.92, -0.03)}C${at(-0.60, -0.08)} ${at(-0.20, -0.06)} ${at(0.20, -0.09)}C${at(-0.10, -0.21)} ${at(-0.60, -0.23)} ${at(-0.92, -0.03)}z`, fill: "#d9cdf2" }), svg("path", { d: `M${at(-0.38, -0.06)}C${at(-0.20, -0.20)} ${at(0, -0.36)} ${at(0.16, -0.44)}C${at(0.02, -0.22)} ${at(-0.10, -0.10)} ${at(-0.22, -0.04)}z`, fill: skin, stroke: "#0c0a30", "stroke-width": n1(h * 0.010) }),
        svg("circle", { cx: n1(x - 0.56 * u), cy: n1(h * 0.36 + 0.05 * u), r: n1(h * 0.012), fill: "#0c0a30" }), ...[[-0.5, 0.12], [-0.3, 0.2], [-0.12, 0.12], [0.05, 0.18], [0.22, 0.08], [0.4, 0.07]].map(([a, b]) => svg("circle", { cx: n1(x + a * u), cy: n1(h * 0.36 - b * u), r: n1(h * 0.009), fill: "#fff2c8" })),
        svg("path", { d: `M${n1(girl - h * 0.2)} ${n1(h * 0.79)}Q${n1(girl)} ${n1(h * 0.95)} ${n1(girl + h * 0.22)} ${n1(h * 0.77)}Q${n1(girl)} ${n1(h * 0.88)} ${n1(girl - h * 0.2)} ${n1(h * 0.79)}z`, fill: "#3b1a4c" }), svg("path", { d: `M${n1(girl - h * 0.035)} ${n1(h * 0.80)}L${n1(girl - h * 0.012)} ${n1(h * 0.68)}H${n1(girl + h * 0.014)}L${n1(girl + h * 0.032)} ${n1(h * 0.80)}zM${n1(girl - h * 0.008)} ${n1(h * 0.80)}h${n1(h * 0.016)}v${n1(h * 0.07)}h${n1(-h * 0.016)}z`, fill: "#cdb2e6" }), svg("circle", { cx: n1(girl), cy: n1(h * 0.655), r: n1(h * 0.020), fill: "#2c1c63" })];
    },
    anime(d, { w, h }, room) {
      const random = randomOf(`${d.login} dusk`), x = clamp(room.x + 0.04, 0.5, 0.85) * w, floor = h * 0.83, u = h * 0.46, lit = d.accent ?? "#a6f0ff";
      const dome = ([a, b, r], i) => { const cx = x + a * h, cy = h - b * h, q = r * h; return svg("g", {}, [svg("circle", { cx: n1(cx), cy: n1(cy), r: n1(q), fill: i % 2 ? "#3d4a79" : "#333f6c" }), svg("path", { d: `M${n1(cx - q * 0.42)} ${n1(cy - q * 0.91)}A${n1(q)} ${n1(q)} 0 0 1 ${n1(cx + q * 0.91)} ${n1(cy + q * 0.42)}Q${n1(cx + q * 0.42)} ${n1(cy - q * 0.36)} ${n1(cx - q * 0.42)} ${n1(cy - q * 0.91)}z`, fill: "#e0b6a6" })]); };
      let town = `M0 ${h}V${n1(h * 0.86)}`; for (let a = 0; a < w;) { const b = 14 + random() * 34; town += `V${n1(h * (0.80 + random() * 0.09))}H${n1(a += b)}`; }
      const at = (list) => `M${list.map(([a, b]) => `${n1(x + a * u)} ${n1(floor - b * u)}`).join("L")}z`; // la silhouette : 1 = sa taille, pieds en (0, 0), le bras levé vers la comète
      const body = [[-0.13, 0], [-0.07, 0], [-0.05, 0.22], [0.02, 0.21], [0.02, 0], [0.09, 0], [0.09, 0.24], [0.17, 0.30], [0.28, 0.27], [0.20, 0.40], [0.10, 0.62], [0.13, 0.50], [0.16, 0.51], [0.13, 0.76], [0.09, 0.83], [0.05, 0.86], [0.06, 0.90], [0.14, 0.92], [0.09, 0.95], [0.17, 0.98], [0.08, 0.99], [0.12, 1.03], [0.02, 1.03], [-0.04, 1.0], [-0.055, 0.94], [-0.035, 0.86], [-0.09, 0.83], [-0.32, 1.03], [-0.37, 1.04], [-0.34, 0.98], [-0.12, 0.74], [-0.09, 0.62], [-0.10, 0.24]];
      const [cx, cy] = [x - h * 0.62, h * 0.24];
      return [svg("rect", { width: w, height: h, fill: "#0f2a50" }), ...times(5, (i) => { let band = `M0 ${n1(h * (0.34 + i * 0.09))}`; for (let a = 0; a < w; a += 90) band += `q45 ${n1((random() - 0.5) * h * 0.05)} 90 ${n1(Math.sin(a * 0.01 + i) * 2)}`; return svg("path", { d: `${band}V${h}H0z`, fill: ["#1a3f66", "#2a5a78", "#4f7d8d", "#93a5a6", "#cdb0a4"][i], opacity: 0.45 }); }), ...times(60, () => svg("circle", { cx: n1(random() * w), cy: n1(random() * h * 0.6), r: n1(0.5 + random() * 0.8), fill: "#fff3d6", opacity: 0.8 })),
        ...[[0.62, 0.74, 0.27], [0.34, 0.46, 0.22], [0.86, 0.42, 0.28], [0.56, 0.26, 0.26], [0.12, 0.22, 0.18], [-0.5, 0.2, 0.2], [-0.8, 0.16, 0.16]].map(dome),
        svg("path", { d: `M${n1(cx)} ${n1(cy)}L${n1(cx + h * 0.95)} ${n1(cy - h * 0.40)}L${n1(cx + h * 0.90)} ${n1(cy - h * 0.30)}z`, fill: lit, opacity: 0.85 }), svg("path", { d: `M${n1(cx)} ${n1(cy)}L${n1(cx + h * 0.7)} ${n1(cy - h * 0.28)}L${n1(cx + h * 0.66)} ${n1(cy - h * 0.235)}z`, fill: "#fff" }), svg("circle", { cx: n1(cx), cy: n1(cy), r: n1(h * 0.018), fill: "#fff" }),
        svg("path", { d: `${town}V${h}z`, fill: "#0c1730" }), svg("path", { d: `M${n1(x - h * 0.2)} ${h}V${n1(floor)}H${w}V${h}z`, fill: "#070d1f" }), svg("path", { d: at(body), fill: "#070d1f", stroke: "#070d1f", "stroke-width": 2, "stroke-linejoin": "round" })];
    },
    manga(d, { w, h }, room) {
      const random = randomOf(`${d.login} manga`), x = Math.max(room.x * w, w * 0.55), cut = (at) => `M${n1(at + h * 0.15)} -4L${n1(at - h * 0.15)} ${h + 4}`, rain = times(70, () => { const a = w * 0.42 + random() * w * 0.62, b = random() * h, l = h * (0.1 + random() * 0.25); return `M${n1(a)} ${n1(b)}l${n1(-l * 0.2)} ${n1(l)}`; }).join(""), r = h * 0.3;
      return [svg("rect", { width: w, height: h, fill: "#0b0a0c" }), svg("circle", { cx: n1(x), cy: n1(h * 0.42), r: n1(r), fill: "none", stroke: "#f4efe4", "stroke-width": n1(r * 0.24), "stroke-dasharray": `${n1(r * 5.4)} ${n1(r * 0.9)}`, "stroke-linecap": "round" }), svg("path", { d: `M${n1(x - r * 1.7)} ${n1(h * 0.30)}Q${n1(x)} ${n1(h * 0.44)} ${n1(x + r * 1.9)} ${n1(h * 0.62)}Q${n1(x)} ${n1(h * 0.38)} ${n1(x - r * 1.7)} ${n1(h * 0.30)}z`, fill: tone(0.55) }), svg("path", { d: rain, stroke: "#f4efe4", "stroke-opacity": 0.55, "stroke-width": 1.2 }), svg("path", { d: cut(x - h * 0.62) + cut(x + h * 0.62), stroke: "#f4efe4", "stroke-width": 7 })];
    },
    dragon(d, { w, h }, room) {
      const random = randomOf(`${d.login} scales`), step = h / 9, [x, y] = [room.x * w, room.y * h], r = h * 0.2, colour = d.accent ?? "#d98a2b";
      const scale = (i, j) => { const a = (i + (j % 2) / 2) * step * 1.7, b = j * step * 0.8, lit = 0.10 + random() * 0.09, near = Math.max(0, 1 - Math.hypot(a - x, b - y) / h);
        return svg("path", { d: `M${n1(a)} ${n1(b - step)}C${n1(a + step * 1.3)} ${n1(b - step)} ${n1(a + step)} ${n1(b + step * 0.5)} ${n1(a)} ${n1(b + step)}C${n1(a - step)} ${n1(b + step * 0.5)} ${n1(a - step * 1.3)} ${n1(b - step)} ${n1(a)} ${n1(b - step)}z`, fill: `oklch(${n1((lit + near * 0.06) * 100)}% .012 55)`, stroke: `oklch(${n1((lit + 0.10 + near * 0.12) * 100)}% .045 60)`, "stroke-width": 1 }); };
      const rows = times(13, (j) => times(Math.ceil(w / step / 1.7) + 1, (i) => scale(i, 12 - j))).flat(), lid = `M${n1(x - r * 1.9)} ${n1(y)}Q${n1(x)} ${n1(y - r * 1.7)} ${n1(x + r * 1.9)} ${n1(y)}Q${n1(x)} ${n1(y + r * 1.5)} ${n1(x - r * 1.9)} ${n1(y)}z`;
      return [svg("rect", { width: w, height: h, fill: "#08080a" }), ...rows, svg("path", { d: lid, fill: colour, stroke: "#050505", "stroke-width": n1(r * 0.16) }), svg("ellipse", { cx: n1(x), cy: n1(y), rx: n1(r * 0.13), ry: n1(r * 0.72), fill: "#050505" })];
    },
    eclats(d, { w, h }, room) {
      const random = randomOf(`${d.login} glass`), [x, y] = [room.x * w, room.y * h], glow = d.accent ?? "#ff7a35";
      const shard = (i) => { const a = random() * Math.PI * 2, far = h * (0.14 + 0.7 * random()), size = h * (0.03 + 0.09 * random()), many = 4 + (i % 3), at = times(many, (k) => { const b = (k + random() * 0.6) / many * Math.PI * 2, r = size * (0.6 + random() * 0.6); return `${n1(x + Math.cos(a) * far * 1.3 + Math.cos(b) * r)} ${n1(y + Math.sin(a) * far + Math.sin(b) * r)}`; }); return svg("path", { d: `M${at.join("L")}z`, fill: i % 3 ? "#17171c" : glow, "fill-opacity": i % 3 ? 1 : 0.55, stroke: glow, "stroke-opacity": 0.5, "stroke-width": 1 }); };
      return [svg("rect", { width: w, height: h, fill: "#070709" }), svg("circle", { cx: n1(x), cy: n1(y), r: n1(h * 0.10), fill: "#ffe2bd" }), ...times(46, shard)];
    },
    deferlante(d, { w, h }, room) {
      const x = room.x * w, sea = (i) => { const y = h * (0.52 + i * 0.12); let path = `M0 ${n1(y)}`; for (let a = 0; a < w + 20; a += 20) path += `L${a} ${n1(y + Math.sin(a * (0.012 - i * 0.002) + i * 2.1) * h * (0.015 + i * 0.012))}`; return svg("path", { d: `${path}V${h}H0z`, fill: `oklch(${28 - i * 4}% .045 220)`, stroke: "#8fc3cd", "stroke-opacity": 0.35 }); };
      return [svg("rect", { width: w, height: h, fill: "#0e1c29" }), svg("path", { d: `M${n1(x)} ${n1(h * 0.24)}L${n1(x - w * 0.4)} ${n1(h * 0.30)}V${n1(h * 0.44)}z`, fill: "#ffe9c0", opacity: 0.14 }), svg("path", { d: `M${n1(x - h * 0.03)} ${n1(h * 0.56)}L${n1(x - h * 0.018)} ${n1(h * 0.27)}H${n1(x + h * 0.018)}L${n1(x + h * 0.03)} ${n1(h * 0.56)}z`, fill: "#04090e" }), svg("circle", { cx: n1(x), cy: n1(h * 0.24), r: n1(h * 0.028), fill: "#fff0cf" }), ...times(4, sea)];
    },
    armure(d, { w, h }, room) {
      const random = randomOf(`${d.login} hull`), side = h / 2.6, lit = d.accent ?? "#ff7a2e";
      const panel = (i, j) => { const x = i * side * 1.5 - (j % 2) * side * 0.6, y = j * side, a = side * 1.44, b = side * 0.94, c = side * 0.16, tone_ = 19 + random() * 9; return svg("path", { d: `M${n1(x + c)} ${n1(y)}H${n1(x + a)}V${n1(y + b - c)}L${n1(x + a - c)} ${n1(y + b)}H${n1(x)}V${n1(y + c)}z`, fill: `oklch(${n1(tone_)}% .008 260)`, stroke: `oklch(${n1(tone_ + 14)}% .01 260)` }); };
      return [svg("rect", { width: w, height: h, fill: "#08090b" }), svg("ellipse", { cx: n1(room.x * w), cy: n1(room.y * h), rx: n1(h * 0.9), ry: n1(h * 0.6), fill: lit, opacity: 0.55 }), ...times(3, (j) => times(Math.ceil(w / side / 1.5) + 1, (i) => panel(i, j))).flat()];
    },
    kitsune(d, { w, h }, room) {
      const [x, y] = [room.x * w, h * 0.86], hill = (i) => { let path = `M0 ${n1(h * (0.56 + i * 0.1))}`; for (let a = 0; a < w + 24; a += 24) path += `L${a} ${n1(h * (0.56 + i * 0.1) + Math.sin(a * 0.007 + i * 2) * h * 0.05)}`; return svg("path", { d: `${path}V${h}H0z`, fill: ["#12163c", "#0b0e2a"][i] }); };
      const tail = (i) => { const a = (-86 + i * 21.5) * Math.PI / 180, l = h * (0.62 - Math.abs(i - 4) * 0.02), u = Math.sin(a), v = -Math.cos(a), s = h * 0.075, at = (f, g) => `${n1(x + u * l * f - v * s * g)} ${n1(y + v * l * f * 0.9 + u * s * g)}`; return svg("path", { d: `M${n1(x)} ${n1(y)}C${at(0.4, 0.9)} ${at(0.8, 1.1)} ${at(1, 0)}C${at(0.8, -0.8)} ${at(0.4, -0.5)} ${n1(x)} ${n1(y)}z`, fill: "#ece2cd", stroke: "#3a3f86" }); };
      return [svg("rect", { width: w, height: h, fill: "#070919" }), svg("circle", { cx: n1(x - h * 0.7), cy: n1(h * 0.34), r: n1(h * 0.15), fill: "#f0e6d0" }), ...times(2, hill), ...times(9, tail)];
    },
    papier(d, { w, h }, room) {
      const random = randomOf(`${d.login} paper`), hill = (i) => { const y = h * (0.28 + i * 0.17); let path = `M0 ${n1(y)}`; for (let x = 0; x < w; x += 14) path += `L${n1(x + 14)} ${n1(y + Math.sin(x * 0.006 + i * 2.3) * h * 0.09 + (random() - 0.5) * 5)}`; return `${path}V${h + 4}H0z`; };
      const sheet = (i) => svg("path", { d: hill(i), fill: tone(0.20 + i * 0.045, "min(c, .08)"), stroke: "#e9e2d3", "stroke-opacity": 0.8, "stroke-width": 2 });
      return [sheet(0), svg("circle", { cx: n1(room.x * w), cy: n1(h * 0.4), r: n1(h * 0.22), fill: "#d9cfb8" }), ...times(4, (i) => sheet(i + 1))];
    },
    kintsugi(d, { w, h }, room) {
      const random = randomOf(`${d.login} gold`), [x, y] = [room.x * w, room.y * h];
      const crack = (i) => { let [a, b, turn] = [x, y, (i / 9) * Math.PI * 2 + random() * 0.5], path = `M${n1(x)} ${n1(y)}`; for (let k = 0; k < 26; k++) { turn += (random() - 0.5) * 0.7; a += Math.cos(turn) * h * 0.14; b += Math.sin(turn) * h * 0.08; path += `L${n1(a)} ${n1(b)}`; } return path; };
      return [svg("rect", { width: w, height: h, fill: tone(0.21, "min(c, .06)") }), ...times(9, (i) => svg("path", { d: crack(i), stroke: "#c8942f", "stroke-width": n1(1.4 + random() * 2.4), "stroke-linejoin": "round" }))];
    },
    papillons(d, { w, h }, room) {
      const random = randomOf(`${d.login} morpho`), wing = "M0 0C10-22 30-34 46-32 52-22 42-6 36 2 40 14 30 24 22 24 10 24 2 10 0 2z";
      const one = (i) => { const k = i ? 0.35 + random() * 0.5 : 1.2, [x, y] = i ? [random() * w, h * (0.15 + random() * 0.6)] : [room.x * w, room.y * h];
        return svg("g", { transform: `translate(${n1(x)} ${n1(y)}) rotate(${n1(random() * 80 - 40)}) scale(${n1(k * 10) / 10})`, fill: tone(0.62, "max(c, min(.16, c * 8))"), stroke: "#05070d", "stroke-width": 3 }, [svg("path", { d: wing }), svg("path", { d: wing, transform: "scale(-1 1)" }), svg("path", { d: "M0-10V22", "stroke-width": 4, "stroke-linecap": "round" })]); };
      return [svg("ellipse", { cx: n1(room.x * w), cy: n1(room.y * h), rx: n1(w * 0.4), ry: n1(h * 0.9), fill: "url(#i42-cv-halo)" }), ...times(11, one)];
    },
  };

  // ---------- La toile ----------
  let live = null; // une bannière à la fois
  let broken = false;
  function open(name) {
    const design = I42.signature.all[name], canvas = el("canvas"), sheet = el("div", "i42-cover-3d", [canvas]);
    const G = I42.gl.open(canvas);
    if (!G) return null;
    const item = live = { name, sheet, design, scale: 1, slow: 0, seen: true, place: null, room: { x: 0.7, y: 0.45 }, seed: 1 };
    let run = null, s = null, unloop = null, t = 0, looked = 0;
    try { run = design.make(G, "cover"); } catch (error) { console.debug("Intra Refresh", name, error); G.close(); live = null; return null; }
    sheet.style.background = `color-mix(in oklab, ${design.cover} 22%, #05070c)`; // le temps que la matière soit prête

    function draw(now, ms, late) {
      if (!sheet.isConnected || !G.settled() || run.ready && !run.ready(I42.signature.pace())) return true;
      const { signature, fx } = I42, still = fx.still("cover");
      item.slow = late > 20 ? item.slow + 1 : Math.max(0, item.slow - 0.5);
      if (item.slow > 16 && item.scale > 0.5) { item.scale *= 0.8; item.slow = 0; }
      const ratio = Math.min(1.5, Math.sqrt(MOST / (item.w * item.h))) * item.scale, [w, h] = [Math.round(item.w * ratio), Math.round(item.h * ratio)];
      if (canvas.width !== w || canvas.height !== h) { Object.assign(canvas, { width: w, height: h }); G.size(w, h); }
      const { mouse } = fx, over = mouse.inside && !still;
      if (over && now - looked > 500) { looked = now; item.place = sheet.getBoundingClientRect(); } // pas à chaque image : le lire recalcule les styles
      const want = over && item.place ? { x: clamp((mouse.x - item.place.x) / item.place.width * 2 - 1, -1, 1), y: clamp(1 - (mouse.y - item.place.y) / item.place.height * 2, -1, 1) } : { x: 0, y: 0 };
      const look = s?.look ?? { x: 0, y: 0 }, ease = 1 - Math.exp(-ms / 260);
      t += (ms / 1000) * (fx.more("coverSpeed", 100) / 100);
      s = signature.scene(G, signature.tint("coverColor"), {
        kind: "cover", w, h, far: w, spot: { x: w / 2, y: h / 2, r: h / 2 }, unit: Math.min(item.h, 340, item.w * 0.62) * (h / item.h), room: item.room, seed: item.seed, t: still ? 3 : 3 + (t % 3000), dt: Math.min(ms, 50) / 1000,
        look: { x: look.x + (want.x - look.x) * ease, y: look.y + (want.y - look.y) * ease },
      });
      try { run(s); } catch (error) { console.debug("Intra Refresh", name, error); broken = true; item.close(); covers.again(); return false; }
      canvas.classList.add("on");
      if (still) { unloop = null; return false; }
      return true;
    }
    item.wake = () => { if (item.seen) unloop ??= I42.fx.loop(draw, PACE[name] ?? 30); };
    const watch = new IntersectionObserver((entries) => {
      item.seen = entries.at(-1).isIntersecting;
      if (item.seen) item.wake(); else { unloop?.(); unloop = null; }
    }, { rootMargin: "80px" });
    watch.observe(sheet);
    item.close = () => { if (live === item) live = null; watch.disconnect(); unloop?.(); unloop = null; G.close(); sheet.remove(); };
    canvas.addEventListener("webglcontextlost", () => { if (live !== item) return; broken = true; item.close(); covers.again(); });
    return item;
  }

  function paint(name, d, { w, h, zones }) {
    // Le plus beau se montre dans le vide de la bannière, à droite de préférence.
    const free = roomFor(zones, w, h, { w: h * 0.9, h: h * 0.62 }, { gap: 6, enough: 1 }), room = free.scale > 0.4 ? { x: (free.x + free.w / 2) / w, y: clamp((free.y + free.h / 2) / h, 0.25, 0.7) } : { x: 0.78, y: 0.45 };
    if (live && live.name !== name) live.close();
    const item = live ?? (broken ? null : open(name));
    if (!item) return plain[name](d, { w, h, zones }, room);
    Object.assign(item, { w, h, room, place: null, seed: seedOf(d.login) });
    item.wake();
    return [item.sheet];
  }
  for (const name of Object.keys(plain)) covers.draw[name] = (d, area) => paint(name, d, area);
  covers.close = () => live?.close();
  // Une couleur ou « figée » : la toile suit sans repartir de zéro.
  covers.wake = () => live?.wake();
})();
