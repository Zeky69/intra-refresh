// Fonds vivants : les calculs, sans page (hasard, contraste, ciel, relief, jeu de la vie). Se charge aussi dans Node (tests/unit/).
(() => {
  const I42 = (globalThis.I42 ??= {});

  // Une suite de nombres entre 0 et 1, toujours la même pour une même graine : l'image ne change pas d'une page à l'autre.
  const random = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // ---------- Contraste (couleurs [r, g, b] de 0 à 255) ----------
  const linear = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const gamma = (v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
  const light = ([r, g, b]) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const mix = (a, b, part) => a.map((v, i) => v + (b[i] - v) * part);
  // L'opacité la plus forte d'un trait posé sur le fond, pour qu'un texte écrit par-dessus se lise encore (contraste d'au moins « ratio »).
  function strongest(text, bg, color, ratio = 4.5, most = 0.5) {
    let [low, high] = [0, most];
    if (contrast(text, mix(bg, color, high)) >= ratio) return high;
    for (let i = 0; i < 12; i++) { const mid = (low + high) / 2; if (contrast(text, mix(bg, color, mid)) >= ratio) low = mid; else high = mid; }
    return low;
  }

  // ---------- Ciel ----------
  const SKY = [
    [0, [11, 15, 28], [20, 27, 46]], [5.5, [26, 33, 56], [74, 67, 88]], [7.5, [70, 96, 124], [194, 154, 134]], [12, [92, 140, 176], [169, 196, 210]],
    [17, [84, 122, 156], [196, 178, 150]], [19.5, [47, 53, 84], [160, 103, 95]], [21.5, [18, 23, 41], [40, 41, 74]], [24, [11, 15, 28], [20, 27, 46]],
  ];
  // Les deux teintes du ciel à cette heure (de 0 à 24) : en haut, en bas.
  function sky(hour) {
    const at = Math.max(1, SKY.findIndex(([h]) => h >= hour));
    const [from, to] = [SKY[at - 1], SKY[at]];
    const part = (hour - from[0]) / (to[0] - from[0]);
    return [mix(from[1], to[1], part), mix(from[2], to[2], part)];
  }
  // La même teinte, ramenée à la clarté voulue : le texte de la page garde son contraste.
  function shade(color, wanted) {
    const parts = color.map(linear), now = light(color);
    if (now >= wanted) return parts.map((v) => gamma((v * wanted) / now));
    const white = (wanted - now) / (1 - now);
    return parts.map((v) => gamma(v + (1 - v) * white));
  }

  // ---------- Relief et jeu de la vie ----------
  const relief = (x, y, t) => Math.sin(x * 0.0085 + t * 0.09) + Math.cos(y * 0.011 - t * 0.07)
    + Math.sin((x + y) * 0.0062 + t * 0.05) * 0.9 + Math.cos((x - y * 1.4) * 0.0098 - t * 0.04) * 0.6;

  // Un tour de l'automate de Conway sur une grille dont les bords se rejoignent. Rend la nouvelle grille.
  function life(grid, nx, ny) {
    const next = new Uint8Array(nx * ny);
    for (let j = 0; j < ny; j++) {
      const up = ((j + ny - 1) % ny) * nx, row = j * nx, down = ((j + 1) % ny) * nx;
      for (let i = 0; i < nx; i++) {
        const l = i ? i - 1 : nx - 1, r = i + 1 < nx ? i + 1 : 0;
        const near = grid[up + l] + grid[up + i] + grid[up + r] + grid[row + l] + grid[row + r] + grid[down + l] + grid[down + i] + grid[down + r];
        next[row + i] = near === 3 || (near === 2 && grid[row + i]) ? 1 : 0;
      }
    }
    return next;
  }

  I42.bgMath = { random, light, contrast, strongest, sky, shade, relief, life };
})();
