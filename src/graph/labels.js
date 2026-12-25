// Holy Graph : la forme de chaque projet et la place de son nom, dedans ou à côté.
// Les ronds restent où le site les met. Le nom se pose là où il ne couvre rien.
(() => {
  const G = I42.graph;
  if (!G) return;
  const S = G.state;
  const { long, over, crosses, stateOf } = G;
  const SIZE = { s: 0.74, m: 1, l: 1.2 };
  const TEXT = { s: 31, m: 36, l: 42 };
  const SIGNS = {
    done: "M-.62 .05 L-.19 .49 L.63 -.41",
    fail: "M-.46 -.46 L.46 .46 M.46 -.46 L-.46 .46",
    in_progress: "M0 -.72 A.72 .72 0 0 1 0 .72 Z",
  };
  const SIDES = [[0, 1], [0, -1], [0.35, 1], [-0.35, 1], [0.35, -1], [-0.35, -1], [1, 0], [-1, 0]];

  // Coupe un nom en lignes qui tiennent dans une largeur : aux espaces, après « _ » ou « - », et dans un rond avant une majuscule.
  function wrap(name, size, width, tight) {
    const out = [""];
    const words = name.replace(/\s+/g, " ").match(/[^ _-]*[ _-]+|[^ _-]+/g) ?? [name];
    for (const piece of tight ? words.flatMap((word) => word.split(/(?<=[a-z])(?=[A-Z])/)) : words) {
      if (out.at(-1) && long((out.at(-1) + piece).trim(), size) > width) out.push(piece); else out[out.length - 1] += piece;
    }
    return out.map((line) => line.trim()).filter(Boolean);
  }

  // Forme d'un projet : w et h sont la moitié de sa largeur et de sa hauteur.
  function outline(spot, inner) {
    const { look } = S;
    const { form, kind } = spot.p;
    const k = SIZE[look.circles];
    const inside = look.names === "in";
    const pill = form === "exam" || kind === "rush";
    if (form === "module") spot.r = inside ? Math.min(38, 36 * k) : Math.min(28, 25 * k);
    else if (inside) spot.r = form === "big" ? 100 : 72 + (k - 1) * (k > 1 ? 24 : 40);
    else spot.r = (form === "big" ? 75 : inner ? 48 : { exam: 56, big_project: 50, part_time: 90 }[kind] ?? 40) * k; // mêmes proportions que le site
    // Rectangles du site : 180 × 60 pour une piscine, 120 × 60 pour un examen du tronc commun ou un rush.
    spot.slab = !inner && (kind === "piscine" || kind === "rush") && look.names !== "off";
    if (spot.slab) {
      const size = TEXT[look.text] * 0.92;
      const icon = heart(spot.p) ? size * 1.1 : 0;
      const text = spot.p.name;
      Object.assign(spot, {
        r: 34, text: [text], size, step: 0, icon,
        w: long(text, size) / 2 + 24 + icon / 2, h: 36 * k, corner: kind === "rush" ? 31 * k : 12,
      });
      return;
    }
    const flat = form !== "module" && (kind === "piscine" ? [90, inside ? 40 : 31] : pill ? (inside ? [94, 43] : [62, 32]) : null);
    [spot.w, spot.h] = flat ? flat.map((side) => side * (inside ? 1 : k)) : [spot.r, spot.r];
    spot.corner = !flat ? 0 : kind === "piscine" ? 12 : spot.h * 0.86; // 0 : un rond
  }
  // Ce qui se dessine au milieu de la forme : un signe, une note ou rien.
  function heart(p) {
    const { look } = S;
    const state = stateOf(p);
    if (look.sign === "none") return null;
    if (look.sign === "mark" && p.mark !== null && state !== "in_progress") return { text: String(p.mark) };
    return look.sign === "icon" || state === "in_progress" ? (SIGNS[state] ? { path: SIGNS[state] } : null) : null;
  }

  // Nom dans la forme : la plus grande taille qui y tient.
  function inscribe(spot) {
    const { w, h, corner } = spot;
    const room = (y) => (corner ? (Math.abs(y) < h ? w * 2 - 22 : 0) : 2 * Math.sqrt(Math.max(0, h * h - y * y)) - 9);
    for (const top of heart(spot.p) && !corner ? [true, false] : [false]) {
      for (let size = TEXT[S.look.text]; size >= (top ? 19 : 15); size--) {
        let best = null;
        for (let width = w * 2; width > size; width -= 6) {
          const text = wrap(spot.p.name, size, width, true);
          if (best && text.length > best.text.length) break;
          const step = size * 1.04;
          if (corner && text.length * step > h * 2 - 8) continue;
          const first = top
            ? Math.max(-h * 0.24 + size * 0.75, size * 0.36 + h * (text.length > 1 ? 0.16 : 0.06) - ((text.length - 1) * step) / 2)
            : size * 0.35 - ((text.length - 1) * step) / 2;
          // Lignes de longueurs proches : la dernière coupe qui tient est la plus équilibrée.
          const fits = text.every((line, i) => { const y = first + i * step; return long(line, size) <= Math.min(room(y), room(y - size * 0.72)); });
          if (fits) best = { text, size, first, step, top };
        }
        if (best) return Object.assign(spot, best);
      }
    }
    return Object.assign(spot, { text: wrap(spot.p.name, 15, w * 1.6, true), size: 15, first: 5, step: 16, top: false });
  }

  // Nom à côté de la forme.
  function caption(spot, size, width = 7.6) {
    spot.size = size;
    spot.text = wrap(spot.p.name, size, size * width);
    // Pas de bout de nom seul sur sa ligne (« 42_ », « 1 »), ni trois lignes si deux suffisent.
    if (spot.text.length > 1 && (spot.text.length > 2 || spot.text.some((line) => line.length < 4))) {
      const wider = wrap(spot.p.name, size, size * (width + 2));
      if (wider.length < spot.text.length) spot.text = wider;
    }
    spot.step = size * 1.1;
    spot.tag = { w: Math.max(...spot.text.map((line) => long(line, size))) / 2 + 3, h: (spot.text.length * spot.step) / 2 };
    return { size, text: spot.text, step: spot.step, tag: spot.tag };
  }
  const beside = (spot, [dx, dy], tag = spot.tag) => ({
    ...tag,
    x: spot.x + dx * (spot.w + tag.w + 9) + (dy && dx ? -dx * (spot.w * 0.9 + 9) : 0),
    y: spot.y + dy * (spot.h + tag.h + 7),
  });
  const under = (spot) => beside(spot, SIDES[0]);

  // Les ronds ne bougent plus : le nom va dessous, ou du côté le plus libre s'il couvrirait un voisin ou un trait.
  function settle(spots, taken, size, sizes = [1], lines = []) {
    for (const s of spots) {
      s.forms = sizes.flatMap((k, i) => (i ? [7.6, 5] : [7.6])
        .map((width) => ({ ...caption(s, size * k, width), cost: i * 1500 + (width < 7 ? 200 : 0) })));
      Object.assign(s, s.forms[0]);
      s.tag = under(s);
      const close = (one) => Math.abs(one.x - s.x) < one.w + s.w + size * 13 && Math.abs(one.y - s.y) < one.h + s.h + size * 4.5;
      s.near = taken.filter((one) => one !== s && close(one));
      s.lines = lines.filter((line) => crosses(line, { x: s.x, y: s.y, w: s.w + size * 8, h: s.h + size * 4 }));
    }
    for (const s of spots) s.rivals = spots.filter((one) => one !== s && Math.abs(one.x - s.x) < size * 22 && Math.abs(one.y - s.y) < size * 11);
    for (let pass = 0; pass < 5; pass++) for (const s of spots) {
      let best = Infinity;
      let next = null;
      for (const form of s.forms) {
        if (form.cost >= best) break;
        SIDES.forEach((side, i) => {
          const tag = beside(s, side, form.tag);
          let cost = form.cost + i * 60;
          for (const one of s.near) { const hit = over(tag, one, 6); if (hit) cost += 4000 + hit * 6; }
          for (const one of s.rivals) { const hit = over(tag, one.tag, 6); if (hit) cost += 2500 + hit * 4; }
          for (const line of s.lines) if (crosses(line, tag)) cost += 700;
          if (cost < best) { best = cost; next = { ...form, tag }; }
        });
      }
      Object.assign(s, next);
    }
  }

  Object.assign(G, { TEXT, outline, heart, inscribe, caption, under, settle });
})();
