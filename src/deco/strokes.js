// Dessin et autocollants : les calculs, sans page (traits, gomme, place libre dans la bannière). Se charge aussi dans Node.
(() => {
  const I42 = (globalThis.I42 ??= {});

  // ---------- Dessin ----------
  const LIMITS = { strokes: 80, numbers: 400, total: 12000 }; // total : un dessin partagé doit rester sous la taille acceptée par le serveur
  function toLine([x, y], [ax, ay], [bx, by]) {
    const [dx, dy] = [bx - ax, by - ay];
    const t = dx || dy ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))) : 0;
    return Math.hypot(x - ax - t * dx, y - ay - t * dy);
  }
  // Retire les points qui ne changent pas la forme (Douglas et Peucker), sans récursion.
  function simplify(points, tolerance) {
    const kept = new Set([0, points.length - 1]);
    const todo = [[0, points.length - 1]];
    while (todo.length) {
      const [from, to] = todo.pop();
      let [far, at] = [tolerance, 0];
      for (let i = from + 1; i < to; i++) {
        const gap = toLine(points[i], points[from], points[to]);
        if (gap > far) [far, at] = [gap, i];
      }
      if (at) { kept.add(at); todo.push([from, at], [at, to]); }
    }
    return points.filter((_, i) => kept.has(i));
  }
  const mille = (value, size) => Math.max(0, Math.min(1000, Math.round((value / size) * 1000)));
  // Points en pixels -> [x, y, x, y…] en millièmes de la bannière, au plus LIMITS.numbers.
  function strokeOf(points, width, height) {
    let list = points;
    for (let tolerance = 0.8; ; tolerance *= 1.6) {
      list = simplify(points, tolerance);
      if (list.length * 2 <= LIMITS.numbers) break;
    }
    if (list.length < 2) list = [list[0], list[0]];
    const flat = list.flatMap(([x, y]) => [mille(x, width), mille(y, height)]);
    if (flat.length === 4 && flat[0] === flat[2] && flat[1] === flat[3]) flat[2] += flat[2] < 1000 ? 1 : -1; // un point : un trait très court, à bouts ronds
    return flat;
  }
  // Le même trait, lissé : chaque point devient le sommet d'une courbe entre deux milieux.
  function curve(p) {
    const at = (i) => [p[i * 2], p[i * 2 + 1]];
    const count = p.length / 2;
    let path = `M${at(0).join(" ")}`;
    for (let i = 1; i < count - 1; i++) {
      const [[x, y], [nx, ny]] = [at(i), at(i + 1)];
      path += `Q${x} ${y} ${(x + nx) / 2} ${(y + ny) / 2}`;
    }
    return `${path}L${at(count - 1).join(" ")}`;
  }
  // Le trait passe-t-il à moins de « reach » pixels de ce point ?
  function touches({ p }, [x, y], width, height, reach) {
    const at = (i) => [(p[i] / 1000) * width, (p[i + 1] / 1000) * height];
    for (let i = 0; i + 3 < p.length; i += 2) if (toLine([x, y], at(i), at(i + 2)) <= reach) return true;
    return false;
  }
  const isFull = (strokes) => strokes.length >= LIMITS.strokes || strokes.reduce((sum, { p }) => sum + p.length, 0) > LIMITS.total - LIMITS.numbers;

  // ---------- Place libre ----------
  // La place la plus proche de « near » où un rectangle [largeur, hauteur] ne touche aucune des boîtes { x, y, w, h }. null s'il n'y en a pas.
  // Les places essayées sont alignées sur les boîtes : le résultat tombe toujours au bord de quelque chose.
  function freeSpot(area, boxes, [w, h], near, gap = 12) {
    const inside = (list, max) => [...new Set(list.map(Math.round))].filter((v) => v >= gap && v + max[0] <= max[1] - gap);
    const xs = inside([gap, area.w - gap - w, ...boxes.flatMap((b) => [b.x, b.x + b.w + gap, b.x - gap - w, b.x + b.w - w])], [w, area.w]);
    const ys = inside([gap, area.h - gap - h, ...boxes.flatMap((b) => [b.y, b.y + b.h + gap, b.y - gap - h, b.y + (b.h - h) / 2])], [h, area.h]);
    // À distance égale, une étiquette alignée sur une autre chose paraît rangée ; ailleurs, elle flotte.
    const starts = new Set([near, ...boxes].map((b) => Math.round(b.x)));
    const middles = new Set([near, ...boxes].map((b) => Math.round(b.y + (b.h - h) / 2)));
    const apart = (from, size, start, length) => Math.max(0, start - (from + size), from - (start + length));
    let best = null;
    for (const x of xs) {
      for (const y of ys) {
        const cost = apart(x, w, near.x, near.w) + 2 * apart(y, h, near.y, near.h) + Math.abs(x - near.x) / 50 + (starts.has(x) ? 0 : 20) + (middles.has(y) ? 0 : 14);
        if (best && cost >= best.cost) continue;
        // Un pixel de tolérance : les places sont arrondies.
        if (boxes.some((b) => x + 1 < b.x + b.w + gap && b.x + 1 < x + w + gap && y + 1 < b.y + b.h + gap / 2 && b.y + 1 < y + h + gap / 2)) continue;
        best = { x, y, cost };
      }
    }
    return best && { x: best.x, y: best.y, w, h };
  }

  I42.profileMath = { LIMITS, simplify, strokeOf, curve, touches, isFull, freeSpot };
})();
