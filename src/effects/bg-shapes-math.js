// Fonds vivants « formes » : les calculs, sans page (couleurs cousines, nuages, contours, chute des briques). Se charge aussi dans Node (tests/unit/).
(() => {
  const I42 = globalThis.I42;
  const { random } = I42.bgMath;

  // ---------- Couleurs cousines, en oklch ----------
  const linear = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const gamma = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
  function toLch(rgb) {
    const [r, g, b] = rgb.map(linear);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const x = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, y = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(x, y), Math.atan2(y, x)];
  }
  function fromLch(light, chroma, hue) {
    const x = Math.cos(hue) * chroma, y = Math.sin(hue) * chroma;
    const l = (light + 0.3963377774 * x + 0.2158037573 * y) ** 3, m = (light - 0.1055613458 * x - 0.0638541728 * y) ** 3, s = (light - 0.0894841775 * x - 1.291485548 * y) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  }
  // La même couleur, tournée de « turn » degrés et éclaircie de « lift » (0 à 1). Un gris reste gris.
  function cousin(rgb, turn = 0, lift = 0) {
    const [light, chroma, hue] = toLch(rgb);
    const l = Math.max(0.05, Math.min(0.98, light + lift));
    let c = chroma, out = [];
    // Hors de ce qu'un écran sait montrer : on baisse la saturation, la teinte reste juste.
    for (let i = 0; i < 24; i++, c *= 0.88) { out = fromLch(l, c, hue + (turn * Math.PI) / 180); if (out.every((v) => v > -0.002 && v < 1.002)) break; }
    return out.map((v) => Math.round(gamma(Math.max(0, Math.min(1, v)))));
  }

  // Le sens où tourner pour aller vers le violet par le plus court : du turquoise au bleu, du rouge au rose, du jaune à l'orange.
  const side = (rgb) => (Math.sin((300 * Math.PI) / 180 - toLch(rgb)[2]) < 0 ? -1 : 1);

  // ---------- Nuages ----------
  // Un bruit doux, entre 0 et 1, fait de plusieurs couches de plus en plus fines.
  function clouds(seed) {
    const r = random(seed), table = Float32Array.from({ length: 4096 }, r);
    const at = (i, j) => table[((j & 63) << 6) | (i & 63)];
    const one = (x, y) => {
      const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
      const top = at(i, j) + (at(i + 1, j) - at(i, j)) * u, low = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * u;
      return top + (low - top) * v;
    };
    return (x, y, layers = 4) => {
      let sum = 0, size = 0.5, all = 0;
      for (let n = 0; n < layers; n++) { sum += one(x, y) * size; all += size; size *= 0.5; const next = x * 1.6 + y * 1.2 + 11; y = y * 1.6 - x * 1.2 + 7; x = next; }
      return sum / all;
    };
  }
  const smooth = (from, to, v) => { const p = Math.max(0, Math.min(1, (v - from) / (to - from))); return p * p * (3 - 2 * p); };

  // ---------- Contours d'un champ ----------
  // Bords (haut, droite, bas, gauche) que la ligne relie dans une case, selon ses coins au-dessus du niveau.
  const WAYS = [[], [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2], [2, 3], [2, 0], [0, 1, 2, 3], [2, 1], [1, 3], [1, 0], [0, 3], []];
  // Les boucles fermées où le champ (nx × ny valeurs) passe « level », en cases. Son bord doit rester sous le niveau.
  function loops(field, nx, ny, level) {
    const next = new Map(), place = new Map();
    const cut = (from, to) => (level - from) / (to - from);
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const at = j * nx + i, a = field[at], b = field[at + 1], c = field[at + nx + 1], d = field[at + nx];
      const way = WAYS[(a > level) | ((b > level) << 1) | ((c > level) << 2) | ((d > level) << 3)];
      if (!way.length) continue;
      const edges = [at * 2, (at + 1) * 2 + 1, (at + nx) * 2, at * 2 + 1];
      const spot = (side) => (side === 0 ? [i + cut(a, b), j] : side === 1 ? [i + 1, j + cut(b, c)] : side === 2 ? [i + cut(d, c), j + 1] : [i, j + cut(a, d)]);
      for (let n = 0; n < way.length; n += 2) { next.set(edges[way[n]], edges[way[n + 1]]); place.set(edges[way[n]], spot(way[n])); }
    }
    const found = [];
    for (const start of next.keys()) {
      if (!place.has(start)) continue;
      const loop = [];
      for (let edge = start; place.has(edge); edge = next.get(edge)) { loop.push(place.get(edge)); place.delete(edge); }
      if (loop.length > 2) found.push(loop);
    }
    return found;
  }

  // ---------- Briques ----------
  // Des pièces de trois à six cases, dessinées pour cette page.
  const PIECES = ["11/10", "111", "111/101", "010/111/010", "110/011/001", "1111/1001", "100/111/001", "11/11/10", "111/010/010", "10/11/01/01", "1", "11"]
    .map((rows) => rows.split("/").flatMap((row, j) => [...row].flatMap((cell, i) => (cell === "1" ? [[i, j]] : []))));
  const SPEED = 2.8, EVERY = 1, REST = 85, VANISH = 1.2;
  // Un tas dans une grille de nx colonnes et ny lignes. turn(dt) fait avancer d'un peu ; pieces : { cells, x, y, tone, still, hit (heure où elle s'est posée), gone (0 à 1) }.
  function heap(nx, ny, seed = 5) {
    const r = random(seed), grid = new Uint8Array(nx * ny), self = { pieces: [], clock: 0, turn, grid, nx, ny };
    let clock = 0, due = 0, count = 0;
    const full = (x, y) => x < 0 || x >= nx || y >= ny || (y >= 0 && grid[y * nx + x] > 0);
    const blocked = (cells, x, y) => cells.some(([i, j]) => full(x + i, y + j));
    const mark = ({ cells, x, y }, value) => { for (const [i, j] of cells) if (y + j >= 0) grid[(y + j) * nx + x + i] = value; };
    const wide = (cells) => Math.max(...cells.map(([i]) => i)) + 1;
    // La meilleure place parmi quelques-unes tirées au hasard : le plus bas possible, sans laisser de trou.
    function drop() {
      let cells = PIECES[Math.floor(r() * PIECES.length)], best = null;
      const from = r() < 0.16 ? 0 : Math.floor(r() * nx); // un peu plus souvent à gauche : la marge y est libre
      for (let n = 0; n < 48; n++) {
        if (n % 12 === 0) { const tall = Math.max(...cells.map(([, j]) => j)); cells = cells.map(([i, j]) => [tall - j, i]); }
        const room = nx - wide(cells), x = Math.min(room, (from + (n % 12)) % Math.max(1, room + 1));
        if (self.pieces.some((p) => !p.still && p.y < 2 && p.x < x + wide(cells) && x < p.x + wide(p.cells))) continue; // la place d'une autre qui vient de partir
        let y = 0;
        while (!blocked(cells, x, y + 1)) y++;
        const holes = cells.filter(([i, j]) => !full(x + i, y + j + 1) && !cells.some(([a, b]) => a === i && b === j + 1)).length;
        const depth = cells.reduce((sum, [, j]) => sum + j, 0) / cells.length, score = y + depth - holes * 2.2 + r() * 0.4;
        if (!best || score > best.score) best = { score, x, y, cells };
      }
      if (best && best.y > ny * 0.45) self.pieces.push({ cells: best.cells, x: best.x, y: -4, tone: count++ % 5, still: false, since: 0, hit: -9, gone: 0 });
    }
    function turn(dt) {
      self.clock = clock += dt;
      due -= dt * (nx / 72);
      if (due <= 0) { due += EVERY; drop(); }
      for (const piece of self.pieces) {
        if (piece.still) {
          if (clock - piece.since > REST) piece.gone = Math.min(1, (clock - piece.since - REST) / VANISH);
          else if (!piece.cells.some(([i, j]) => full(piece.x + i, piece.y + j + 1) && !piece.cells.some(([a, b]) => a === i && b === j + 1))) { mark(piece, 0); piece.still = false; }
          if (piece.gone === 1) mark(piece, 0);
          continue;
        }
        const row = Math.floor(piece.y), y = piece.y + SPEED * dt;
        if (Math.floor(y) >= row && blocked(piece.cells, piece.x, Math.floor(y) + 1)) { piece.y = Math.floor(y); piece.still = true; piece.since ||= clock; piece.hit = clock; mark(piece, 1); } else piece.y = y;
      }
      self.pieces = self.pieces.filter(({ gone }) => gone < 1);
    }
    return self;
  }

  Object.assign(I42.bgMath, { cousin, side, clouds, smooth, loops, heap });
})();
