// Holy Graph : petits calculs de places. Une boîte est donnée par son milieu (x, y) et la moitié de ses côtés (w, h).
// Rien ici ne touche à la page : ce fichier, trunks.js, arrange.js et layout.js se chargent aussi dans Node pour les tests.
(() => {
  const G = I42.graph;
  if (!G) return;
  const CENTER = 3000;
  const CORE = 1000; // rayon du tronc commun

  const round = (value) => +value.toFixed(1);
  const away = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // Surface commune à deux boîtes, 0 si elles ne se touchent pas.
  const over = (a, b, gap = 0) => {
    const x = a.w + b.w + gap - Math.abs(a.x - b.x), y = a.h + b.h + gap - Math.abs(a.y - b.y);
    return x > 0 && y > 0 ? x * y : 0;
  };
  const boxOf = (spots, margin) => {
    const x0 = Math.min(...spots.map((s) => s.x - s.w)) - margin, x1 = Math.max(...spots.map((s) => s.x + s.w)) + margin;
    const y0 = Math.min(...spots.map((s) => s.y - s.h)) - margin, y1 = Math.max(...spots.map((s) => s.y + s.h)) + margin;
    return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
  };
  // Un trait passe-t-il sur cette boîte ?
  function crosses([a, b], box, gap = 4) {
    let from = 0, to = 1;
    for (const [p, d, mid, half] of [[a.x, b.x - a.x, box.x, box.w + gap], [a.y, b.y - a.y, box.y, box.h + gap]]) {
      if (Math.abs(d) < 0.001) { if (Math.abs(p - mid) > half) return false; continue; }
      const one = (mid - half - p) / d, two = (mid + half - p) / d;
      from = Math.max(from, Math.min(one, two));
      to = Math.min(to, Math.max(one, two));
    }
    return from < to;
  }
  // Écart entre un projet et un trait, et endroit du trait le plus proche (0 à 1).
  function beam(s, [a, b]) {
    const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((s.x - a.x) * dx + (s.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    return { t, x: s.x - a.x - t * dx, y: s.y - a.y - t * dy };
  }

  const inCore = (x, y) => Math.hypot(x - CENTER, y - CENTER) <= CORE + 0.5;
  // Un trait qui entre dans le tronc commun s'arrête à son bord.
  function cut([ax, ay], [bx, by]) {
    const dx = bx - ax, dy = by - ay, a = dx * dx + dy * dy, b = 2 * (dx * (ax - CENTER) + dy * (ay - CENTER));
    const t = (-b - Math.sqrt(Math.max(0, b * b - 4 * a * ((ax - CENTER) ** 2 + (ay - CENTER) ** 2 - CORE ** 2)))) / (2 * a);
    return [ax + t * dx, ay + t * dy];
  }

  Object.assign(G, { CENTER, CORE, round, away, over, boxOf, crosses, beam, inCore, cut });
})();
