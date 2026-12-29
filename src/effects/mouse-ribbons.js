// Traînées de souris en bande : un ruban de satin qui vrille, un arc-en-ciel. Teintes et outils : mouse.js, mouse-more.js.
(() => {
  const { fx } = globalThis.I42;
  const { sheet, hues } = fx; // pris ici : les fonds (bg-shapes-1.js) posent d'autres outils sous ces noms

  // Les deux bords d'une ligne : chaque point, décalé sur le côté. wide(i) : la distance, qui peut être négative.
  function sideOf(line, wide) {
    return line.map((p, i) => {
      const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
      const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const by = wide(i);
      return [p.x + ((b.y - a.y) / long) * by, p.y - ((b.x - a.x) / long) * by];
    });
  }
  function fill(ctx, color, there, back) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const [x, y] of there) ctx.lineTo(x, y);
    for (let i = back.length; i--;) ctx.lineTo(...back[i]);
    ctx.fill();
  }

  // ---------- Ruban : une corde tirée par la souris, large de dos et de face tour à tour ----------
  function ruban() {
    const [N, LONG, WIDE] = [48, 6.8, 10];
    let rope = null, stirred = 0, stretch = 0, wind = 0;
    const paper = sheet("i42-mouse", (ctx, now, dt) => {
      if (!rope) return false;
      const moving = performance.now() - stirred < 90;
      // La main s'arrête : le ruban la rejoint et disparaît dedans.
      stretch += ((moving ? 1 : 0) - stretch) * (1 - Math.exp(-(moving ? 9 : 5) * dt));
      if (!moving && stretch < .025) { rope = null; stretch = 0; return false; }
      wind += dt;
      rope[0].x += (rope[0].gx - rope[0].x) * (1 - Math.exp(-38 * dt));
      rope[0].y += (rope[0].gy - rope[0].y) * (1 - Math.exp(-38 * dt));
      for (let i = 1; i < N; i++) {
        const [a, p] = [rope[i - 1], rope[i]];
        p.y += 26 * dt * stretch; // il est un peu lourd
        const [dx, dy] = [p.x - a.x, p.y - a.y];
        const far = Math.hypot(dx, dy);
        const max = LONG * stretch;
        if (far > max) { p.x = a.x + (dx / far) * max; p.y = a.y + (dy / far) * max; }
      }
      // L'ondulation grandit vers le bout.
      const wave = sideOf(rope, (i) => Math.sin(i * .34 - wind * 6.5) * 7 * (i / N) * stretch).map(([x, y]) => ({ x, y }));
      const turn = (i) => Math.cos(i * .235 - wind * 2.6 + .5);
      const half = (i) => WIDE * turn(i) * Math.min(1, .25 + i / 7) * Math.min(1, (N - 1 - i) / 9) * Math.min(1, stretch * 1.6);
      const one = sideOf(wave, (i) => half(i)), two = sideOf(wave, (i) => -half(i));
      const { A, D, L } = hues();
      // Un morceau par face : sans couture entre deux points. Le dos d'abord, il passe derrière.
      for (const back of [true, false]) {
        for (let from = 0; from < N - 1;) {
          let to = from + 1;
          while (to < N - 1 && turn(to) < 0 === turn(from) < 0) to++;
          if (turn(from) < 0 === back) {
            fill(ctx, back ? D : A, one.slice(from, to + 1), two.slice(from, to + 1));
            // Le brillant du satin, au milieu de la face.
            if (!back && to - from > 3) {
              const shine = (k) => sideOf(wave, (i) => half(i) * k).slice(from, to + 1);
              ctx.globalAlpha = .6;
              fill(ctx, L, shine(.62), shine(.22));
              ctx.globalAlpha = 1;
            }
          }
          from = to;
        }
      }
      return true;
    });
    const off = fx.listen({
      move(x, y) {
        rope ??= Array.from({ length: N }, () => ({ x, y }));
        Object.assign(rope[0], { gx: x, gy: y });
        stirred = performance.now();
        paper.wake();
      },
    });
    return () => { off(); paper.remove(); };
  }

  // ---------- Arc-en-ciel : six bandes côte à côte, et quelques éclats ----------
  function arcenciel() {
    const [LIFE, BAND] = [720, 3];
    let line = [];
    const glints = fx.sparks("i42-mouse");
    const glint = (ctx, p, part) => {
      const r = p.r * Math.sin(part * Math.PI);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const [a, far] = [i * Math.PI / 4, i % 2 ? r * .26 : r]; ctx.lineTo(p.x + Math.cos(a) * far, p.y + Math.sin(a) * far); }
      ctx.fill();
    };
    const paper = sheet("i42-mouse", (ctx) => {
      const now = performance.now();
      line = line.filter((p) => now - p.at < LIFE);
      if (line.length < 3) return line.length > 0;
      const { sky } = hues();
      const left = line.map((p) => { const rest = 1 - (now - p.at) / LIFE; return rest * (2 - rest); }); // reste large, puis s'affine d'un coup
      const edges = Array.from({ length: 7 }, (_, k) => sideOf(line, (i) => (3 - k) * BAND * left[i]));
      sky.forEach((color, k) => {
        // La bande d'à côté recouvre un peu celle-ci : pas de trait vide entre deux couleurs.
        const next = k < 5 ? edges[k + 1].map(([x, y], i) => [x + (edges[k + 2][i][0] - x) * .3, y + (edges[k + 2][i][1] - y) * .3]) : edges[6];
        fill(ctx, color, edges[k], next);
      });
      return true;
    });
    let soft = null, steps = 0;
    const off = fx.listen({
      move(x, y) {
        // La main tremble : la ligne suit une moyenne, sans angles.
        soft = !soft || !line.length ? { x, y } : { x: soft.x + (x - soft.x) * .62, y: soft.y + (y - soft.y) * .62 };
        const last = line.at(-1);
        if (last && Math.hypot(soft.x - last.x, soft.y - last.y) < 3) return;
        line.push({ ...soft, at: performance.now() });
        if (++steps % 5 === 0) glints.push([{ draw: glint, x: x + fx.rnd(-19, 19), y: y + fx.rnd(-19, 19), r: fx.rnd(3.5, 7), c: fx.pick([hues().snow, ...hues().sky]), t: -fx.rnd(0, .15), d: fx.rnd(.35, .7) }]);
        paper.wake();
      },
    });
    return () => { off(); paper.remove(); glints.remove(); };
  }

  fx.add("mouse", { ruban, arcenciel });
})();
