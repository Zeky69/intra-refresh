// Holy Graph : place ce qui entoure le tronc commun (branches, piles de piscines) et lui donne de l'air. Aucun accès à la page.
(() => {
  const G = I42.graph;
  if (!G) return;
  const { CENTER, CORE, over, beam } = G;
  const GROW = [1.42, 230]; // agrandissement autour du tronc commun, et recul vers lui

  // Bouts des traits de la requête : un projet, le bord du tronc commun, un point sur un autre trait, ou un simple croisement.
  function tie(paths, spots, core) {
    const loose = [];
    const at = ([x, y]) => {
      const spot = spots.reduce((best, s) => { const d = Math.hypot(s.x - x, s.y - y); return d <= 55 && d < (best?.d ?? 99) ? { s, d } : best; }, null);
      if (spot) return spot.s;
      const same = loose.find((one) => Math.hypot(one.x0 - x, one.y0 - y) < 22);
      if (same) return same;
      const d = Math.hypot(x - CENTER, y - CENTER);
      const knot = { x, y, x0: x, y0: y, w: 8, h: 8, r: 8, knot: true };
      loose.push(knot);
      if (core && d < CORE + 100) Object.assign(knot, { fixed: true, x: CENTER + ((x - CENTER) / d) * CORE, y: CENTER + ((y - CENTER) / d) * CORE });
      return knot;
    };
    const lines = paths.map(({ points }) => points.map(at));
    // Un trait qui part du milieu d'un autre y reste accroché.
    for (const knot of loose) if (!knot.fixed) lines.forEach((ends, i) => {
      if (knot.on || ends.includes(knot) || ends.length !== 2) return;
      const [[ax, ay], [bx, by]] = paths[i].points;
      const t = ((knot.x0 - ax) * (bx - ax) + (knot.y0 - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2);
      if (t > 0.03 && t < 0.97 && Math.hypot(ax + t * (bx - ax) - knot.x0, ay + t * (by - ay) - knot.y0) < 14) knot.on = { ends, t };
    });
    return { lines, knots: loose.filter((one) => !one.fixed) };
  }

  // Rectangles que le site empile (Django, RoR, Symfony…) : ils restent un seul bloc, alignés et de même largeur.
  function pile(spots) {
    const piles = [];
    for (const s of spots.filter((one) => one.corner).sort((a, b) => a.y - b.y)) {
      const last = piles.find((all) => Math.abs(all.at(-1).x - s.x) < 20 && s.y - all.at(-1).y < 80);
      if (last) last.push(s); else piles.push([s]);
    }
    return piles.filter((all) => all.length > 1).map((all) => {
      const w = Math.max(...all.map((s) => s.w));
      const gap = 7;
      const h = all.reduce((sum, s) => sum + s.h, 0) + (gap * (all.length - 1)) / 2;
      let y = -h;
      const body = {
        x: all.reduce((sum, s) => sum + s.x, 0) / all.length, y: (all[0].y + all.at(-1).y) / 2,
        w, h, slab: true, corner: all[0].corner, all,
      };
      for (const s of all) { s.w = w; s.pile = body; s.down = y + s.h; y += s.h * 2 + gap; }
      return body;
    });
  }

  // Vraies branches : tout ce que les traits relient, y compris par un croisement ou un même départ sur le bord,
  // et les piscines que le site pose sur un trait.
  function gather(spots, lines, piles) {
    const up = new Map();
    const root = (one) => { let top = one; while (up.has(top)) top = up.get(top); return top; };
    const join = (a, b) => { const x = root(a), y = root(b); if (x !== y) up.set(x, y); };
    for (const ends of lines) ends.forEach((end) => { join(end, ends[0]); if (end.on) join(end, end.on.ends[0]); });
    for (const ends of lines) for (const s of spots) if (!ends.includes(s) && ends.length === 2 && s.corner) {
      const { x, y } = beam(s, ends);
      if (Math.hypot(x, y) < 26) { join(s, ends[0]); s.held = [...(s.held ?? []), ends]; }
    }
    for (const body of piles) {
      for (const s of body.all) join(s, body);
      body.held = body.all.flatMap((s) => [...(s.held ?? []), ...lines.filter((ends) => ends.includes(s))]);
    }
    const groups = new Map();
    for (const one of new Set([...spots, ...piles, ...lines.flat()])) {
      const top = root(one);
      if (!groups.has(top)) groups.set(top, { all: [], dx: 0, dy: 0, n: 0 });
      one.branch = groups.get(top);
      one.branch.all.push(one);
    }
    for (const [end] of lines) end.branch.tied = true;
    return [...groups.values()];
  }

  // Donne de l'air sans rien étirer : le dessin du site est agrandi pareil dans tous les sens, les ronds gardent leur taille.
  // Si deux branches se gênent, elles s'écartent d'un bloc ; à l'intérieur, chaque trait garde sa direction et sa longueur.
  function breathe(every, piles, knots, lines, branches, core, fixed) {
    const spots = [...every.filter((s) => !s.pile), ...piles];
    const [grow, back] = core ? GROW : [1.12, 0];
    const all = [...spots, ...knots.filter((one) => !one.on)];
    const pairs = lines.filter((ends) => ends.length === 2);
    const avoid = pairs.flatMap((ends) => spots.flatMap((s) => {
      if (ends.includes(s) || s.held?.includes(ends)) return [];
      const { x, y } = beam(s, ends);
      const d = Math.hypot(x, y);
      return d < 12 || d > 420 ? [] : [[s, ends]];
    }));
    for (const s of all) {
      const dx = s.x - CENTER, dy = s.y - CENTER, k = grow - back / (Math.hypot(dx, dy) || 1);
      s.x = CENTER + dx * k;
      s.y = CENTER + dy * k;
      s.low = s.tag ? s.tag.h + 4.5 : 0;
      s.box = { of: s, x: s.x, y: s.y + s.low, w: Math.max(s.w, s.tag?.w ?? 0), h: s.h + s.low };
    }
    const seat = () => {
      for (const s of all) { s.x = s.box.x; s.y = s.box.y - s.low; }
      for (const { x, y, all: inside } of piles) for (const s of inside) { s.x = x; s.y = y + s.down; }
      for (const knot of knots) if (knot.on) {
        const [a, b] = knot.on.ends;
        knot.x = a.x + (b.x - a.x) * knot.on.t;
        knot.y = a.y + (b.y - a.y) * knot.on.t;
      }
    };
    seat();
    const loose = (one) => (one.box ? 1 : 0);
    const shape = lines.flatMap((ends) => ends.slice(1).map((b, i) => ({ a: ends[i], b, x: b.x - ends[i].x, y: b.y - ends[i].y })))
      .filter(({ a, b }) => loose(a) + loose(b));
    const push = (s, dx, dy, whole) => {
      if (!whole) { s.box.x += dx; s.box.y += dy; return; }
      s.branch.dx += dx; s.branch.dy += dy; s.branch.n++;
    };
    const heavy = (s) => Math.sqrt(s.branch.all.length);
    const row = all.map((s) => s.box);
    for (let pass = 0; pass < 800; pass++) {
      const blocks = pass < 260; // les branches bougent d'un bloc
      const soft = pass < 480; // puis les projets un par un, retenus par leurs traits ; enfin on s'assure que rien ne se touche
      let hits = 0;
      if (soft) for (const [s, ends] of avoid) {
        const { t, x, y } = beam(s, ends);
        if (t <= 0.02 || t >= 0.98) continue;
        const d = Math.hypot(x, y) || 1;
        const lack = (Math.abs(x) * s.box.w + Math.abs(y) * s.box.h) / d + 16 - d;
        if (lack <= 0) continue;
        const own = ends[0].branch === s.branch;
        if (own && blocks) continue;
        push(s, (x / d) * lack * 0.4, (y / d) * lack * 0.4, !own && blocks);
      }
      // Un rectangle ne cache pas l'endroit où deux traits se rejoignent.
      if (soft && !blocks) for (const s of spots) if (s.corner) for (const knot of knots) {
        const x = s.w + 22 - Math.abs(knot.x - s.x);
        if (x > 0 && Math.abs(knot.y - s.y) < s.h + 14) s.box.x += x * 0.4 * (s.x >= knot.x ? 1 : -1);
      }
      row.sort((a, b) => a.y - a.h - (b.y - b.h));
      for (let i = 0; i < row.length; i++) for (let j = i + 1; j < row.length; j++) {
        const a = row[i], b = row[j];
        if (b.y - b.h > a.y + a.h + 24) break;
        const x = a.w + b.w + 24 - Math.abs(a.x - b.x), y = a.h + b.h + 20 - Math.abs(a.y - b.y);
        if (x <= 0 || y <= 0) continue;
        hits++;
        const whole = blocks && a.of.branch !== b.of.branch;
        if (blocks && !whole) continue;
        const share = whole ? heavy(b.of) / (heavy(a.of) + heavy(b.of)) : 0.5;
        const far = x < y ? [(x + 0.6) * (a.x < b.x || (a.x === b.x && i % 2) ? 1 : -1), 0] : [0, (y + 0.6) * (a.y <= b.y ? 1 : -1)];
        push(a.of, -far[0] * share, -far[1] * share, whole);
        push(b.of, far[0] * (1 - share), far[1] * (1 - share), whole);
      }
      if (core) for (const s of all) {
        const { box } = s;
        const d = Math.hypot(box.x - CENTER, box.y - CENTER) || 1;
        const near = Math.hypot(Math.max(0, Math.abs(box.x - CENTER) - box.w), Math.max(0, Math.abs(box.y - CENTER) - box.h));
        const lack = Math.max(CORE + 40 - near, fixed.some((one) => over(box, one, 22)) ? 14 : 0);
        if (lack > 0) { hits++; push(s, ((box.x - CENTER) / d) * lack, ((box.y - CENTER) / d) * lack, blocks); }
      }
      if (blocks) for (const one of branches) {
        if (one.n) for (const s of one.all) if (s.box) { s.box.x += (one.dx / one.n) * 0.7; s.box.y += (one.dy / one.n) * 0.7; }
        one.dx = one.dy = one.n = 0;
      } else if (soft) for (const { a, b, x, y } of shape) {
        const sum = loose(a) + loose(b), dx = (b.x - a.x - x) * 0.22 / sum, dy = (b.y - a.y - y) * 0.22 / sum;
        if (a.box) { a.box.x += dx; a.box.y += dy; }
        if (b.box) { b.box.x -= dx; b.box.y -= dy; }
      }
      seat();
      if (!hits && !soft) break;
    }
  }

  Object.assign(G, { tie, pile, gather, breathe });
})();
