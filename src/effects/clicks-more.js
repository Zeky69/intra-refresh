// Clics, suite : confettis, cœurs, éclairs. Une gerbe par clic, puis plus rien. Teintes et outils : mouse.js, mouse-more.js.
(() => {
  const { fx } = globalThis.I42;
  const { rnd, pick, hues } = fx; // pris ici : les fonds (bg-shapes-1.js) posent d'autres outils sous ces noms
  const TAU = Math.PI * 2;

  function onClick(make) {
    const paper = fx.sparks("i42-mouse");
    const off = fx.listen({ down: (x, y) => paper.push(make(x, y, hues())) });
    return () => { off(); paper.remove(); };
  }
  const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

  // ---------- Confettis : ils partent d'un coup, freinent, puis tombent en tournant ----------
  const paperBit = (ctx, p, part) => {
    const side = Math.cos(p.t * p.w + p.a);
    ctx.globalAlpha = Math.min(1, (1 - part) * 3);
    ctx.translate(p.x + Math.sin(p.t * 3 + p.a) * 6 * part, p.y);
    ctx.rotate(p.a + p.t * p.w * .35);
    if (p.s === "serpentin") {
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let i = 0; i <= 14; i++) ctx.lineTo((i - 7) * 1.5, Math.sin(i * .95 + p.t * p.w) * 3.4);
      return ctx.stroke();
    }
    ctx.scale(1, Math.abs(side) < .14 ? .14 : side);
    if (side < 0) ctx.globalAlpha *= .72; // le dos, moins vif
    if (p.s === "rond") { ctx.beginPath(); ctx.arc(0, 0, p.r * .55, 0, TAU); ctx.fill(); } else ctx.fillRect(-p.r / 2, -p.r * .32, p.r, p.r * .64);
  };
  const confettis = () => onClick((x, y, { set, L, A }) => times(34, (i) => {
    const [a, power] = [-Math.PI / 2 + rnd(-1.5, 1.5) * (i % 4 ? 1 : 2), rnd(170, 620)];
    return { draw: paperBit, s: i % 9 === 0 ? "serpentin" : i % 3 === 0 ? "rond" : "carton", x, y, vx: Math.cos(a) * power, vy: Math.sin(a) * power, g: 620, f: 2.7, r: rnd(6, 11), c: pick([A, L, ...set]), a: rnd(0, TAU), w: rnd(7, 15) * pick([-1, 1]), t: 0, d: rnd(1, 1.7) };
  }));

  // ---------- Cœurs : un grand qui bat, des petits qui s'envolent ----------
  const HEART = new Path2D("M0 9C-7 3.2-10 .2-10-4a5.2 5.2 0 0 1 10-2.1A5.2 5.2 0 0 1 10-4C10 .2 7 3.2 0 9z");
  const GLOSS = new Path2D("M-7-3.8c0-1.7.9-2.8 2.3-3.2");
  const heart = (ctx, p, part) => {
    const come = Math.min(1, part * 5);
    const size = (p.r / 10) * (1 + 1.9 * (come - 1) ** 3 + .9 * (come - 1) ** 2) * (1 - Math.max(0, part - .7) * .8); // dépasse un peu, puis se pose
    ctx.globalAlpha = Math.min(1, (1 - part) * 2.6);
    ctx.translate(p.x + Math.sin(p.t * p.w + p.a) * 8 * part, p.y);
    ctx.rotate(p.turn + Math.sin(p.t * p.w + p.a) * .16);
    ctx.scale(Math.max(0, size), Math.max(0, size));
    ctx.fill(HEART);
    ctx.strokeStyle = p.c2;
    ctx.lineWidth = 1.7;
    ctx.lineCap = "round";
    ctx.stroke(GLOSS);
  };
  const beat = (ctx, p, part) => { // un contour de cœur qui s'ouvre comme une onde
    const size = 1 + 3.2 * (1 - (1 - part) ** 3);
    ctx.globalAlpha = (1 - part) * .8;
    ctx.translate(p.x, p.y);
    ctx.scale(size, size);
    ctx.lineWidth = (2.6 * (1 - part) + .3) / size;
    ctx.stroke(HEART);
  };
  const coeurs = () => onClick((x, y, { A, L, D, W, set }) => [
    { draw: beat, x, y, c: A, t: 0, d: .6 },
    ...times(9, (i) => {
      const a = -Math.PI / 2 + ((i - 4) / 4) * 1.25 + rnd(-.12, .12);
      const power = rnd(120, 260);
      const [c, c2] = [[A, W], [L, A], [set[1], W], [D, L], [A, W]][i % 5];
      return { draw: heart, x, y: y - 4, vx: Math.cos(a) * power, vy: Math.sin(a) * power, g: -46, f: 2.4, r: rnd(6, 13), c, c2, a: rnd(0, TAU), turn: rnd(-.35, .35), w: rnd(3, 5), t: -rnd(0, .09), d: rnd(.9, 1.5) };
    }),
  ]);

  // ---------- Éclairs : des arcs brisés qui changent de chemin deux fois ----------
  // Une ligne brisée du centre vers l'extérieur : le milieu de chaque morceau est poussé de côté.
  function crack(a, long) {
    let line = [[0, 0], [Math.cos(a) * long, Math.sin(a) * long]];
    for (let jolt = long * .2; jolt > 2.5; jolt *= .52) {
      line = line.flatMap(([x, y], i) => {
        const next = line[i + 1];
        if (!next) return [[x, y]];
        const by = rnd(-jolt, jolt);
        return [[x, y], [(x + next[0]) / 2 - Math.sin(a) * by, (y + next[1]) / 2 + Math.cos(a) * by]];
      });
    }
    return line;
  }
  const trace = (ctx, line, k) => { ctx.beginPath(); for (const [x, y] of line) ctx.lineTo(x * k, y * k); ctx.stroke(); };
  const bolt = (ctx, p, part) => {
    const look = p.looks[Math.min(2, Math.floor(part * 3.4))];
    const grown = Math.min(1, .35 + part * 4);
    ctx.translate(p.x, p.y);
    ctx.lineCap = ctx.lineJoin = "round";
    const fade = part < .3 ? 1 : (1 - part) / .7;
    for (const [color, width, alpha] of [[p.c, 9, .16], [p.c, 3.6, .9], [p.c2, 1.4, 1]]) {
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha * fade;
      ctx.lineWidth = width * (.45 + .55 * fade);
      for (const line of look) trace(ctx, line, grown);
    }
  };
  const flash = (ctx, p, part) => { ctx.globalAlpha = (1 - part) ** 2 * .5; ctx.beginPath(); ctx.arc(p.x, p.y, 7 + 26 * Math.sqrt(part), 0, TAU); ctx.fill(); };
  const spark = (ctx, p, part) => { ctx.globalAlpha = 1 - part; ctx.lineWidth = 1.8; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); ctx.stroke(); };
  const eclairs = () => onClick((x, y, { A, L, W, light }) => {
    const start = rnd(0, TAU);
    const arc = (i) => {
      const [a, long] = [start + (i / 6) * TAU + rnd(-.3, .3), rnd(46, 92)];
      const look = () => { const main = crack(a, long); const [bx, by] = main[Math.floor(main.length * .5)]; return [main, crack(a + pick([-.7, .7]), long * .38).map(([px, py]) => [px + bx, py + by])]; };
      return { draw: bolt, x, y, looks: times(3, look), c: A, c2: light ? L : W, t: -(i % 3) * .035, d: rnd(.3, .46) };
    };
    return [{ draw: flash, x, y, c: L, t: 0, d: .24 }, ...times(6, arc), ...times(10, () => { const [a, power] = [rnd(0, TAU), rnd(130, 380)]; return { draw: spark, x, y, vx: Math.cos(a) * power, vy: Math.sin(a) * power, g: 420, f: 2.2, c: pick([A, L]), t: 0, d: rnd(.3, .65) }; })];
  });

  fx.add("mouse", { confettis, coeurs, eclairs });
})();
