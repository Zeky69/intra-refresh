// Paysages des bannières : outils communs (couleurs, reliefs, arbres, nuages, particules) et calculs de l'heure et de la saison.
// Les calculs se chargent aussi dans Node (tests/unit/paysages.test.mjs).
(() => {
  const I42 = globalThis.I42;
  const { clamp, hits } = I42.coverMath;
  const svg = (...parts) => I42.dom.svg(...parts);
  const n1 = (n) => n.toFixed(1);
  const times = (n, fn) => Array.from({ length: Math.max(0, Math.round(n)) }, (_, i) => fn(i));

  // ---------- Couleurs ----------
  // Une teinte naturelle [clarté, vivacité, angle], tirée vers la couleur de la personne sans changer sa clarté. part : de 0 à 100.
  // Le mélange tourne autour du cercle des teintes : même avec une couleur opposée, rien ne devient gris.
  // Un gris ou un blanc n'a pas de teinte (elle vaut 0, donc rose) : la teinte naturelle reste alors la seule.
  const tone = (l, c, h, part = 30) => {
    const own = `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${n1(h)})`;
    return part ? `color-mix(in oklch, ${own}, oklch(from var(--cv-accent) ${l.toFixed(3)} min(c, ${(c * 1.1 + 0.03).toFixed(3)}) calc(h * min(1, c * 25) + ${n1(h)} * (1 - min(1, c * 25)))) ${part}%)` : own;
  };
  // La couleur de la personne, à une autre clarté.
  const own = (l, turn = 0, c = "c") => `oklch(from var(--cv-accent) ${l} ${c} calc(h + ${turn}))`;
  const stops = (list) => list.map(([offset, color, opacity = 1]) => svg("stop", { offset, "stop-color": color, "stop-opacity": opacity }));
  const down = (id, list, more) => svg("linearGradient", { id: `i42-cv-${id}`, x1: 0, y1: 0, x2: 0, y2: 1, ...more }, stops(list));
  const round = (id, list, more) => svg("radialGradient", { id: `i42-cv-${id}`, ...more }, stops(list));
  const url = (id) => `url(#i42-cv-${id})`;

  // ---------- Formes de base ----------
  const path = (d, fill, more) => svg("path", { d, fill, ...more });
  const line = (d, stroke, width, more) => svg("path", { d, stroke, "stroke-width": width, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", ...more });
  const disc = (cx, cy, r, fill, more) => svg("circle", { cx: n1(cx), cy: n1(cy), r: n1(r), fill, ...more });
  const oval = (cx, cy, rx, ry, fill, more) => svg("ellipse", { cx: n1(cx), cy: n1(cy), rx: n1(rx), ry: n1(ry), fill, ...more });
  const rect = (x, y, width, height, fill, more) => svg("rect", { x: n1(x), y: n1(y), width: n1(Math.max(0, width)), height: n1(Math.max(0, height)), fill, ...more });
  const group = (kids, more) => svg("g", more, kids);
  const ball = (x, y, r) => `M${n1(x - r)} ${n1(y)}a${n1(r)} ${n1(r)} 0 1 1 ${n1(r * 2)} 0a${n1(r)} ${n1(r)} 0 1 1 ${n1(-r * 2)} 0z`;
  const soft = (points) => points.reduce((d, [x, y], i) => {
    if (!i) return `M${n1(x)} ${n1(y)}`;
    const next = points[i + 1];
    return next ? `${d}Q${n1(x)} ${n1(y)} ${n1((x + next[0]) / 2)} ${n1((y + next[1]) / 2)}` : `${d}L${n1(x)} ${n1(y)}`;
  }, "");
  const sharp = (points) => `M${points.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}`;

  // ---------- Mouvement (styles/effects/covers-lands.css) ----------
  // go : va d'un point à l'autre, « s » dit où il en est au départ (et sur l'image fixe).
  const go = ({ dx = 0, dy = 0, t, s = 0 }, more = "") => `--t:${n1(t)}s;--late:${n1(-t * s)}s;--s:${s.toFixed(2)};--dx:${n1(dx)}px;--dy:${n1(dy)}px;${more}`;
  // sway : balance autour d'un point.
  const sway = (x, y, angle, t, late = 0) => `--t:${n1(t)}s;--late:${n1(-late)}s;--a:${angle}deg;transform-origin:${n1(x)}px ${n1(y)}px`;
  const beat = (t, late = 0, low = 0.35) => `--t:${n1(t)}s;--late:${n1(-late)}s;--low:${low}`;
  // Une nappe de points ou de traits qui défile sans couture. Un seul tracé : presque rien à dessiner.
  function sheet(random, { w, h, count, size, color, dx = 0, t, long = 0, opacity = 1, up = false, alone = false }) {
    const tall = h + 40;
    const lean = dx / tall;
    let d = "";
    times(count, () => {
      const [x, y] = [-Math.abs(dx) + random() * (w + Math.abs(dx) * 2), random() * tall - 20];
      const mark = long ? `l${n1(lean * long)} ${n1(long)}` : "h.01";
      d += `M${n1(x)} ${n1(y)}${mark}M${n1(x - (up ? -dx : dx))} ${n1(y + (up ? tall : -tall))}${mark}`;
    });
    const node = line(d, color, n1(size), { "stroke-opacity": opacity, class: "cl-go", style: go({ dx: up ? -dx : dx, dy: up ? -tall : tall, t }) });
    // alone : posée directement dans le dessin, la nappe a sa propre feuille et glisse sans être repeinte.
    return alone ? I42.covers.lift(node, { x: -Math.max(0, dx), y: up ? 0 : -tall, w: w + Math.abs(dx), h: h + tall }) : node;
  }

  // ---------- Relief ----------
  // Une ligne brisée entre des points, de plus en plus fine.
  function crumble(random, points, rough, turns) {
    for (let turn = 0; turn < turns; turn++) {
      points = points.flatMap((a, i) => {
        const b = points[i + 1];
        if (!b) return [a];
        const far = Math.hypot(b[0] - a[0], b[1] - a[1]) * rough;
        return [a, [(a[0] + b[0]) / 2 + (random() - 0.5) * far * 0.5, (a[1] + b[1]) / 2 + (random() - 0.5) * far]];
      });
    }
    return points;
  }
  // Une montagne à deux versants : la lumière vient de « side » (-1 : la gauche). snow : jusqu'où descend la neige, de 0 à 1.
  function peak(random, { x, y, half, base, lit, dark, white, blue, snow = 0.35, side = -1 }) {
    const high = base - y;
    const flank = (dir) => crumble(random, [[x, y], [x + dir * half * (0.3 + random() * 0.12), y + high * (0.36 + random() * 0.1)], [x + dir * half, base]], 0.26, 4);
    const [left, right] = [flank(-1), flank(1)];
    const spine = crumble(random, [[x, y], [x + half * (random() * 0.16 - 0.02) * -side, y + high * 0.4], [x + half * 0.12 * -side, base]], 0.3, 4);
    const back = (points) => [...points].reverse();
    const shaded = side < 0 ? right : left;
    const under = y + high * snow;
    // Le bas de la neige : des langues qui descendent dans les creux.
    const cap = (edge) => {
      const a = edge.filter(([, py]) => py <= under), b = spine.filter(([, py]) => py <= under);
      if (a.length < 2 || b.length < 2) return "";
      const [from, to] = [a.at(-1), b.at(-1)];
      const teeth = times(7, (i) => [from[0] + ((to[0] - from[0]) * (i + 1)) / 8, under + (i % 2 ? -1 : 1) * high * (0.03 + random() * 0.08)]);
      return `${sharp([...a, ...teeth, ...back(b)])}z`;
    };
    return group([
      path(`${sharp([...back(left), ...right])}z`, lit),
      path(`${sharp([...spine, ...back(shaded)])}z`, dark),
      ...(white ? [path(cap(side < 0 ? left : right), white), path(cap(shaded), blue)] : []),
    ]);
  }
  // Une colline douce : at(x) donne sa hauteur, d son tracé jusqu'en bas.
  function hill(random, { w, y, high, long, floor }) {
    const [a, b, c] = [random() * 9, random() * 9, random() * 9];
    const at = (x) => y - high * (0.6 * Math.sin((x / long) * 6.28 + a) + 0.28 * Math.sin((x / long) * 14.1 + b) + 0.12 * Math.sin((x / long) * 27 + c));
    const step = Math.max(12, long / 26);
    return { at, d: `${soft(times(w / step + 3, (i) => [(i - 1) * step, at((i - 1) * step)]))}V${n1(floor)}H${n1(-step)}z` };
  }

  // ---------- Végétation, nuages, oiseaux ----------
  function pine(random, x, y, s, thin = 0.21) {
    const tiers = 6;
    const [right, left] = [[], []];
    times(tiers, (i) => {
      const half = s * thin * ((i + 1) / tiers) ** 0.85;
      const low = y - s + (s * 0.93 * (i + 1)) / tiers;
      right.push([x + half * (0.88 + random() * 0.24), low], [x + half * 0.42, low - s * 0.035]);
      left.push([x - half * (0.88 + random() * 0.24), low], [x - half * 0.42, low - s * 0.035]);
    });
    const foot = s * 0.022;
    return `${sharp([[x, y - s], ...right, [x + foot, y - s * 0.08], [x + foot, y + 2], [x - foot, y + 2], [x - foot, y - s * 0.08], ...left.reverse()])}z`;
  }
  // Un arbre qui se ramifie. Rend ses branches (une épaisseur par étage) et le bout des rameaux.
  function branches(random, { x, y, size, depth = 5, spread = 0.5, lean = 0 }) {
    const levels = times(depth, () => "");
    const tips = [];
    const grow = (px, py, angle, long, level) => {
      const [qx, qy] = [px + Math.sin(angle) * long, py - Math.cos(angle) * long];
      const bend = (random() - 0.5) * long * 0.3;
      levels[level] += `M${n1(px)} ${n1(py)}Q${n1((px + qx) / 2 + bend)} ${n1((py + qy) / 2)} ${n1(qx)} ${n1(qy)}`;
      if (level >= 2) tips.push([qx, qy, level]);
      if (level === depth - 1) return;
      const kids = level === 0 ? 3 : 2 + (random() < 0.35 ? 1 : 0);
      times(kids, (i) => grow(qx, qy, angle * 0.8 + ((i / (kids - 1)) * 2 - 1) * spread * (0.8 + random() * 0.45), long * (0.68 + random() * 0.14), level + 1));
    };
    grow(x, y, lean, size * 0.3, 0);
    return { levels, tips, wide: (level) => Math.max(0.8, size * 0.075 * 0.58 ** level) };
  }
  // Un nuage à fond plat.
  function cloud(random, x, y, s) {
    const count = 5 + Math.floor(random() * 3);
    const tops = times(count + 1, (i) => { const k = i / count; return [x - s + 2 * s * k, y - Math.sin(k * Math.PI) ** 0.8 * s * (0.3 + random() * 0.22)]; });
    tops[0][1] = tops[count][1] = y;
    return `M${n1(tops[0][0])} ${n1(y)}${tops.slice(1).map(([px, py], i) => { const r = Math.hypot(px - tops[i][0], py - tops[i][1]) * (0.52 + random() * 0.1); return `A${n1(r)} ${n1(r)} 0 0 1 ${n1(px)} ${n1(py)}`; }).join("")}z`;
  }
  // Des oiseaux : deux ailes qui battent.
  const bird = (x, y, s, color, t, late) => line(`M${n1(x - s)} ${n1(y - s * 0.25)}Q${n1(x - s * 0.45)} ${n1(y - s * 0.62)} ${n1(x)} ${n1(y)}Q${n1(x + s * 0.45)} ${n1(y - s * 0.62)} ${n1(x + s)} ${n1(y - s * 0.25)}`, color, n1(Math.max(1, s * 0.17)), { class: "cl-flap", style: `--t:${n1(t)}s;--late:${n1(-late)}s;transform-origin:${n1(x)}px ${n1(y)}px` });
  const stars = (random, { w, h, count, color, big }) => times(count, (i) => disc(random() * w, random() ** 1.3 * h, i % 9 ? 0.5 + random() * 0.7 : 1.5, i % 9 ? color : big ?? color, i % 3 ? { "fill-opacity": n1(0.35 + random() * 0.6) } : { class: "cv-twinkle", style: beat(2.5 + random() * 5, random() * 7) }));

  // ---------- Place ----------
  // Parmi des endroits possibles (rapports de largeur, puis de hauteur), le moins couvert par les textes et la photo. À égalité, le premier.
  function spot({ w, h, zones }, xs, ys, wide, tall = wide) {
    let best = null;
    for (const fx of xs) for (const fy of ys) {
      const [x, y] = [clamp(w * fx, wide * 0.5, w - wide * 0.5), h * fy];
      const covered = zones.reduce((sum, z) => sum + Math.max(0, Math.min(z.x + z.w + 34, x + wide / 2) - Math.max(z.x - 34, x - wide / 2)) * Math.max(0, Math.min(z.y + z.h + 26, y + tall / 2) - Math.max(z.y - 26, y - tall / 2)), 0);
      if (!best || covered < best.covered - 1) best = { x, y, covered };
    }
    return best;
  }

  // ---------- Heure et saison ----------
  const HOURS = [[0, "nuit"], [5.5, "nuit"], [7, "aube"], [9, "jour"], [17, "jour"], [19.5, "soir"], [21.5, "nuit"], [24, "nuit"]];
  // Entre quels moments on se trouve, et où : { from, to, part }.
  function momentOf(hour) {
    const at = Math.max(1, HOURS.findIndex(([h]) => h >= hour % 24));
    const [[h0, from], [h1, to]] = [HOURS[at - 1], HOURS[at]];
    return { from, to, part: ((hour % 24) - h0) / (h1 - h0) };
  }
  const seasonOf = (month) => ["hiver", "hiver", "printemps", "printemps", "printemps", "ete", "ete", "ete", "automne", "automne", "automne", "hiver"][month];
  // Deux teintes [clarté, vivacité, angle] mélangées sans passer par une couleur étrangère.
  function between(a, b, part) {
    const flat = ([l, c, h]) => [l, c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)];
    const [p, q] = [flat(a), flat(b)];
    const [l, x, y] = p.map((v, i) => v + (q[i] - v) * part);
    return [l, Math.hypot(x, y), ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360];
  }

  I42.lands = {
    n1, times, clamp, hits, tone, own, down, round, url, path, line, disc, oval, rect, group, ball, soft, sharp,
    go, sway, beat, sheet, crumble, peak, hill, pine, branches, cloud, bird, stars, spot, momentOf, seasonOf, between,
    // L'heure et le mois du dessin ; les tests les remplacent.
    now: () => { const date = new Date(); return { hour: date.getHours() + Math.floor(date.getMinutes() / 15) / 4, month: date.getMonth() }; },
  };
})();
