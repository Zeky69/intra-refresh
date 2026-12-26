// Fonds vivants, la nature : outils communs, puis ce qui tombe (pétales de cerisier, feuilles mortes). La toile vient de bg-lines.js.
(() => {
  const I42 = (globalThis.I42 ??= {});

  // ---------- Calculs, sans page (tests/unit/fonds-nature.test.mjs) ----------
  // La saison d'une date, dans l'hémisphère nord.
  const seasonOf = (date) => { const n = (date.getMonth() + 1) * 100 + date.getDate(); return n >= 1221 || n < 320 ? "hiver" : n < 621 ? "printemps" : n < 923 ? "ete" : "automne"; };
  // Un nombre entre 0 et 1, toujours le même pour un même n.
  const hash = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  // La même couleur, avec une autre teinte (degrés sur la roue des couleurs).
  function turn([r, g, b], by) {
    const top = Math.max(r, g, b), low = Math.min(r, g, b), span = top - low;
    if (!span) return [r, g, b];
    const hue = (top === r ? (g - b) / span : top === g ? 2 + (b - r) / span : 4 + (r - g) / span) + by / 60;
    return [5, 3, 1].map((at) => { const k = (((at + hue) % 6) + 6) % 6; return Math.round(top - span * Math.max(0, Math.min(1, k, 4 - k))); });
  }
  // La même teinte, plus franche : éclaircie ou assombrie, elle ne tourne pas au gris. Un gris reste gris.
  function vivid(color, part) {
    const top = Math.max(...color), low = Math.min(...color), less = low * part * Math.min(1, ((top - low) / (top || 1)) * 2.5);
    return color.map((v) => ((v - less) * 255) / (top - less || 1));
  }
  I42.nature = { seasonOf, hash, turn, vivid };
  const { fx, bgMath } = I42;
  if (!fx) return;

  // ---------- Couleurs ----------
  // tint(couleur, part, alpha) : la teinte amenée à la clarté que « pen » autorise, part de 0 (celle du fond) à 1 (la limite pour lire un texte posé dessus).
  // Les formes peuvent donc être pleines et se recouvrir : aucun mélange de deux teintes ne dépasse la limite.
  // warm([…]) : pareil pour des tons roux, tirés vers le doré sur un fond clair, où ils viraient au rose.
  // natural([…]) : ces couleurs-là, ou une famille de la couleur choisie par la personne pour son fond.
  const { random, light, shade } = bgMath;
  const mix = (a, b, part) => a.map((v, i) => v + (b[i] - v) * part);
  const WHITE = [255, 255, 255];
  function paints({ pen }) {
    const force = fx.more("bgForce", 100) / 100, [bg, ink, accent] = ["bg", "ink", "accent"].map(pen.rgb);
    const [paper, soft] = [light(bg), light(pen.rgb("soft"))];
    const limit = soft > paper ? Math.max(paper, (soft + 0.05) / pen.keep - 0.05) : Math.min(paper, (soft + 0.05) * pen.keep - 0.05);
    const tint = (color, part = 1, alpha = 1) => {
      const wanted = Math.max(0, Math.min(1, paper + (limit - paper) * part * Math.max(1, force)));
      const full = shade(soft < paper ? mix(vivid(color, 0.85), WHITE, 0.4) : vivid(color, 0.4), wanted);
      // Sur un fond clair, une couleur trop vive jurerait : ramenée vers le gris de même clarté.
      const most = (26 + 46 * Math.min(1, part)) * (pen.keep < 4 ? 2 : 1), span = Math.max(...full) - Math.min(...full), calm = soft < paper && span > most ? mix(shade(WHITE, wanted), full, most / span) : full;
      return `rgb(${mix(bg, calm, Math.min(1, force)).map(Math.round).join(" ")} / ${alpha})`;
    };
    const natural = (list) => (fx.more("bgColor") ? list.map((_, i) => mix(turn(accent, [0, 16, -16, 28, -28][i % 5]), ink, [0, 0.25, 0.1, 0.45, 0][i % 5])) : list);
    const warm = (list) => natural(soft < paper ? list.map((color) => turn(color, 9)) : list);
    return { tint, natural, warm, ink, accent, bg, light: soft < paper };
  }
  // Un fond qui prépare ses dessins une fois (make), à refaire quand la taille ou les couleurs changent.
  const scene = ({ make, draw, ...rest }) => fx.backdrop({
    ...rest, setup: (s) => { s.made = null; },
    draw: (s) => { if (s.made?.pen !== s.pen) s.made = { pen: s.pen, ...make(s, paints(s)) }; draw(s, s.made); },
  });
  // Un dessin fait à l'avance ; (0, 0) est au milieu, ou en haut à gauche avec corner.
  function sheet(w, h, paint, { corner = false, ratio = Math.min(2, devicePixelRatio || 1) } = {}) {
    const node = document.createElement("canvas"), ctx = node.getContext("2d");
    Object.assign(node, { width: Math.max(1, Math.ceil(w * ratio)), height: Math.max(1, Math.ceil(h * ratio)), wide: w, high: h });
    ctx.scale(ratio, ratio);
    if (!corner) ctx.translate(w / 2, h / 2);
    ctx.lineCap = ctx.lineJoin = "round";
    paint(ctx);
    return node;
  }
  function put(ctx, node, x, y, size = 1, angle = 0, flip = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(size * flip, size);
    ctx.drawImage(node, -node.wide / 2, -node.high / 2, node.wide, node.high);
    ctx.restore();
  }
  const circle = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
  const glow = (size, tint, color, part) => sheet(size, size, (ctx) => {
    const fill = ctx.createRadialGradient(0, 0, 0, 0, 0, size / 2);
    for (const [at, alpha] of [[0, 1], [0.12, 0.8], [0.3, 0.38], [0.6, 0.1], [1, 0]]) fill.addColorStop(at, tint(color, part, alpha));
    ctx.fillStyle = fill;
    ctx.fillRect(-size / 2, -size / 2, size, size);
  });
  const wrap = (value, size) => ((value % size) + size) % size;
  const many = (count, make) => Array.from({ length: count }, (_, i) => make(random(i * 13 + 5), i));
  const count = ({ w, h }, one, most) => Math.min(most, Math.round((w * h) / one));

  // ---------- Ce qui tombe ----------
  // Chaque objet se balance comme un pendule, dérive avec le vent et s'écarte de la souris.
  const drops = (n, kinds) => many(n, (r, i) => ({ x: r(), y: r(), near: 0.7 + r() * r() * 1, phase: r() * 6.283, beat: 0.7 + r() * 0.5, spin: (r() - 0.5) * 0.9, kind: Math.floor(r() * kinds), i }))
    .sort((a, b) => a.near - b.near);
  function fall({ ctx, w, h, t, mouse }, all, art, { speed = 30, wind = 14, sway = 26, tumble = 1 } = {}) {
    const breeze = t * wind + Math.sin(t * 0.21) * 60 + Math.sin(t * 0.47) * 22;
    for (const o of all) {
      const swing = t * o.beat + o.phase;
      let x = wrap(o.x * w + breeze * o.near + Math.sin(swing) * sway * o.near, w + 80) - 40;
      let y = wrap(o.y * h + t * speed * o.near - Math.cos(swing * 2) * sway * 0.28 * o.near, h + 80) - 40;
      const dx = x - mouse.x, dy = y - mouse.y, far = Math.hypot(dx, dy) || 1;
      if (far < 130) { const push = ((130 - far) / far) * 0.6 * mouse.on; x += dx * push; y += dy * push; }
      const flip = 1 - tumble * (0.5 + 0.5 * Math.sin(swing * 1.3 + o.i)) * 0.8;
      put(ctx, art[o.kind], x, y, o.near, o.phase + t * o.spin + Math.cos(swing) * 0.7, flip);
    }
  }

  // ---------- Pétales : un cerisier en fleur dans les deux coins du haut ----------
  const PINK = [[255, 120, 165], [255, 165, 195], [240, 80, 135], [255, 205, 220]];
  function petalShape(ctx, k = 1) {
    ctx.beginPath();
    ctx.moveTo(0, 9 * k);
    ctx.bezierCurveTo(-9 * k, 3 * k, -8.5 * k, -7 * k, -2.6 * k, -9.5 * k);
    ctx.lineTo(0, -6.6 * k);
    ctx.lineTo(2.6 * k, -9.5 * k);
    ctx.bezierCurveTo(8.5 * k, -7 * k, 9 * k, 3 * k, 0, 9 * k);
    ctx.fill();
  }
  const petalArt = (tint, colors) => colors.map((color, i) => sheet(24, 24, (ctx) => {
    const fill = ctx.createLinearGradient(0, 9, 0, -9);
    fill.addColorStop(0, tint(colors[(i + 2) % colors.length], 0.55));
    fill.addColorStop(1, tint(color, 1));
    ctx.fillStyle = fill;
    petalShape(ctx);
    ctx.strokeStyle = tint(color, 0.45, 0.8);
    ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -4); ctx.moveTo(0, 4); ctx.lineTo(-3, -4); ctx.moveTo(0, 4); ctx.lineTo(3, -4); ctx.stroke();
  }));
  // Une fleur : cinq pétales et ses étamines.
  function blossom(ctx, x, y, size, angle, tint, color, heart) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate(i * 1.2566);
      ctx.translate(0, -size * 0.5);
      ctx.fillStyle = tint(color, i % 2 ? 0.82 : 1);
      petalShape(ctx, size / 17);
      ctx.restore();
    }
    ctx.strokeStyle = ctx.fillStyle = tint(heart, 0.35);
    ctx.lineWidth = 0.7;
    for (let i = 0; i < 6; i++) { const [a, b] = [Math.sin(i * 1.05) * size * 0.36, Math.cos(i * 1.05) * size * 0.36]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(a, b); ctx.stroke(); circle(ctx, a, b, 0.9); }
    ctx.restore();
  }
  // Une branche qui se divise ; rend les endroits où poussent les fleurs.
  function branch(ctx, r, x, y, angle, long, thick, spots) {
    const steps = Math.max(3, Math.round(long / 22));
    for (let i = 0; i < steps; i++) {
      angle += (r() - 0.5) * 0.42;
      const [nx, ny] = [x + Math.cos(angle) * 22, y + Math.sin(angle) * 22];
      ctx.lineWidth = Math.max(1, thick * (1 - (i / steps) * 0.72));
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke();
      [x, y] = [nx, ny];
      if (thick < 5 || i > 2) spots.push([x + (r() - 0.5) * 16, y + (r() - 0.5) * 16]);
      if (long > 60 && i && r() < 0.62) branch(ctx, r, x, y, angle + (r() < 0.5 ? -1 : 1) * (0.45 + r() * 0.5), long * (0.34 + r() * 0.22), thick * 0.5, spots);
    }
    spots.push([x, y]);
  }
  const bough = (k, seed, tint, colors, bark, long) => sheet(640, 620, (ctx) => {
    const r = random(seed), spots = [];
    ctx.strokeStyle = tint(bark, 0.55);
    branch(ctx, r, -8, 40, 0.36, long, 9 * k, spots);
    branch(ctx, r, -8, 130, 0.95, long * 0.66, 6 * k, spots);
    for (const [x, y] of spots) if (r() < 0.86) blossom(ctx, x, y, 7 + r() * 6, r() * 6, tint, colors[Math.floor(r() * colors.length)], colors[2]);
  }, { corner: true });
  const petals = scene({
    make(s, { tint, natural, accent }) {
      const colors = natural(PINK), k = Math.min(1, 0.55 + s.w / 2600), bark = [120, 82, 76];
      return { k, art: [...petalArt(tint, [...colors, colors[0], colors[1]]), petalArt(tint, [accent])[0]], all: drops(count(s, 15000, 100), 7), boughs: [bough(k, 21, tint, colors, bark, 330), bough(k, 8, tint, colors, bark, 360)] };
    },
    draw(s, { art, all, boughs, k }) {
      const { ctx, w, t } = s;
      boughs.forEach((node, i) => {
        ctx.save();
        ctx.translate(i ? w : 0, 0);
        ctx.scale(i ? -k : k, k);
        ctx.rotate(Math.sin(t * 0.5 + i * 2) * 0.012);
        ctx.drawImage(node, 0, 0, node.wide, node.high);
        ctx.restore();
      });
      fall(s, all, art, { speed: 26, wind: 16, sway: 30 });
    },
  });

  // ---------- Feuilles mortes : érable, chêne, hêtre, ginkgo ----------
  const RUST = [[226, 92, 28], [190, 40, 34], [232, 168, 38], [150, 88, 46]];
  const MAPLE = [[0, -15], [2, -9.3], [5.1, -11.1], [4.5, -6.3], [9.3, -8.3], [9, -5.7], [14.7, -4.5], [11.700, -1.8], [12.9, 0.9], [6.3, 3.3], [6.9, 5.7], [0.9, 5.1]];
  const LEAVES = [
    (ctx) => { MAPLE.forEach(([x, y]) => ctx.lineTo(x, y)); [...MAPLE].reverse().forEach(([x, y]) => ctx.lineTo(-x, y)); },
    (ctx) => { for (const side of [1, -1]) for (let i = 0; i <= 26; i++) { const u = side > 0 ? i / 26 : 1 - i / 26; ctx.lineTo(side * Math.sin(Math.PI * u) ** 0.7 * (6.2 + 2 * Math.cos(u * 25)), -14 + u * 24); } },
    (ctx) => { ctx.moveTo(0, -14); ctx.bezierCurveTo(10, -7, 8.5, 5, 0, 9); ctx.bezierCurveTo(-8.5, 5, -10, -7, 0, -14); },
    (ctx) => { ctx.moveTo(0, 8); ctx.quadraticCurveTo(-5, -1, -14, -4); ctx.bezierCurveTo(-11, -12, -4, -13, -0.8, -11); ctx.lineTo(0, -5); ctx.lineTo(0.8, -11); ctx.bezierCurveTo(4, -13, 11, -12, 14, -4); ctx.quadraticCurveTo(5, -1, 0, 8); },
  ];
  const VEINS = [[[0, -11], [9, -6], [-9, -6], [10, 0], [-10, 0]], [[0, -11], [4, -7], [-4, -7], [5, -1], [-5, -1], [4, 4], [-4, 4]], [[0, -11], [5, -6], [-5, -6], [6, -1], [-6, -1]], [[-10, -5], [-6, -9], [-2, -9], [2, -9], [6, -9], [10, -5]]];
  const leafArt = (tint, color, other, kind, big = 1) => sheet(38 * big, 38 * big, (ctx) => {
    ctx.scale(big, big);
    const fill = ctx.createLinearGradient(-10, -12, 9, 10);
    fill.addColorStop(0, tint(color, 1));
    fill.addColorStop(1, tint(other, 0.5));
    ctx.fillStyle = fill;
    ctx.beginPath();
    LEAVES[kind](ctx);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = tint(other, 0.28);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    VEINS[kind].forEach(([x, y], i) => { ctx.moveTo(0, kind === 3 ? 7 : kind ? y + 5 * !!i : 4); ctx.lineTo(x, y); });
    if (kind) { ctx.moveTo(0, -10 * (kind < 3)); ctx.lineTo(0, 8); }
    ctx.stroke();
    ctx.strokeStyle = tint(color, 0.7);
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(0, 5); ctx.quadraticCurveTo(0.5, 11, 3, 16); ctx.stroke();
  });
  const leaves = scene({
    make(s, { tint, warm, accent }) {
      const colors = warm(RUST);
      const art = many(10, (_, i) => (i < 9 ? leafArt(tint, colors[i % 4], colors[(i + 1) % 4], (i + (i > 3) + (i > 7)) % 4, 1.4) : leafArt(tint, accent, turn(accent, -14), 0, 1.4)));
      // Au sol, un tapis de feuilles plus épais dans les coins.
      const pile = sheet(s.w, 130, (ctx) => {
        const r = random(31);
        for (let i = 0, n = Math.min(420, s.w / 3.4); i < n; i++) {
          const x = r() * s.w, side = Math.abs(x / s.w - 0.5) * 2, high = 14 + side ** 3 * 74;
          put(ctx, art[Math.floor(r() * 9)], x, 126 - high * (1 - i / n) * (0.5 + r() * 0.5), 0.7 + r() * 0.35, r() * 6.3, 0.6 + r() * 0.4);
        }
      }, { corner: true });
      return { art, pile, all: drops(count(s, 21000, 70), 10) };
    },
    draw(s, { art, pile, all }) {
      fall(s, all, art, { speed: 34, wind: 20, sway: 46 });
      s.ctx.drawImage(pile, 0, s.h - 128, s.w, 130);
    },
  });

  Object.assign(I42.nature, { paints, scene, sheet, put, circle, glow, wrap, many, count, mix, drops, fall, petalArt, leafArt, blossom, PINK, RUST });
  fx.add("bg", { petales: petals, feuilles: leaves }, ["bgColor"]);
})();
