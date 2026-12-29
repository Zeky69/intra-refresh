// Traînées de souris, suite : ruban, arc-en-ciel, feu, fumée, étoiles, flocons, bulles, pétales.
// Même règle que mouse.js : la toile laisse passer la souris, rien au doigt, et la boucle s'arrête quand plus rien ne bouge.
(() => {
  const { fx } = globalThis.I42;
  const { sheet } = fx; // pris ici : les fonds (bg-shapes-1.js) posent d'autres outils sous ces noms
  const TAU = Math.PI * 2;
  const rnd = (from, to) => from + Math.random() * (to - from);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  // ---------- Les teintes de la couleur choisie ----------
  // hues() : { A la couleur, L claire, D foncée, W presque blanche, set cinq teintes voisines, sky six couleurs d'arc-en-ciel }.
  let known = {}, pen = null;
  function hues() {
    const { accent, light } = fx.paint("mouseColor");
    if (known.accent === accent && known.light === light) return known;
    pen ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
    // En « rgb(…) » une fois pour toutes : une toile lit ça bien plus vite.
    const read = (color) => {
      pen.clearRect(0, 0, 1, 1);
      pen.fillStyle = accent;
      pen.fillStyle = color;
      pen.fillRect(0, 0, 1, 1);
      return `rgb(${[...pen.getImageData(0, 0, 1, 1).data].slice(0, 3).join(" ")})`;
    };
    const from = (l, c, h = "h") => read(`oklch(from ${accent} ${l} ${c} ${h})`);
    known = {
      accent, light, A: read(accent),
      L: light ? from("calc(l * .5 + .4)", "c") : from("max(l, .86)", "calc(c * .6)"),
      D: from(light ? "calc(l * .84)" : "calc(l * .72)", "calc(c * .95)"),
      W: from(".97", "calc(c * .2)"),
      // Le blanc ne se voit pas sur une page claire : à sa place, la couleur, plus foncée.
      snow: light ? from("min(l, .62)", "c") : from(".95", "calc(c * .3)"),
      set: [0, -38, 34, 95, 190].map((turn) => from(light ? "clamp(.55, l, .7)" : "clamp(.68, l, .84)", "clamp(min(.13, c * 8), c, .2)", `calc(h + ${turn})`)),
      sky: [22, 55, 92, 150, 238, 305].map((h) => read(`oklch(${light ? .7 : .78} .165 ${h})`)),
    };
    return known;
  }

  // ---------- Semer le long du chemin ----------
  // Une particule tous les « gap » pixels, même quand la souris va vite. make(x, y, élan) ; élan : la vitesse de la main, douce.
  function sow(gap, make) {
    const paper = fx.sparks("i42-mouse");
    let last = null;
    const off = fx.listen({
      move(x, y) {
        if (!last) { last = { x, y }; return; }
        const [dx, dy] = [x - last.x, y - last.y];
        const far = Math.hypot(dx, dy);
        if (far < gap) return;
        const n = Math.min(14, Math.floor(far / gap));
        const push = { x: (dx / far) * Math.min(60, far * 2), y: (dy / far) * Math.min(60, far * 2) };
        paper.push(Array.from({ length: n }, (_, i) => make(last.x + dx * ((i + 1) / n), last.y + dy * ((i + 1) / n), push)).flat());
        last = { x, y };
      },
      leave() { last = null; },
    });
    return () => { off(); paper.remove(); };
  }
  // Entre vite, sort doucement.
  const bloom = (part, enter = .12) => Math.min(1, part / enter) * Math.min(1, (1 - part) / .45);

  // ---------- Étoiles : elles scintillent en tombant ----------
  const STAR = new Path2D("M0-10C1-2.6 2.6-1 10 0 2.6 1 1 2.6 0 10-1 2.6-2.6 1-10 0-2.6-1-1-2.6 0-10z");
  const star = (ctx, p, part) => {
    const blink = .55 + .45 * Math.cos(p.t * p.w + p.a);
    ctx.globalAlpha = Math.min(1, bloom(part, .08) * (.35 + blink * .75));
    ctx.translate(p.x, p.y);
    ctx.rotate(p.a * .12);
    ctx.scale(p.r * blink * .1, p.r * blink * .1);
    ctx.fill(STAR);
  };
  const dust = (ctx, p, part) => { ctx.globalAlpha = bloom(part, .05); ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 - part * .6), 0, TAU); ctx.fill(); };
  function etoiles() {
    let n = 0;
    return sow(6, (x, y, push) => {
      const { A, L, snow } = hues();
      const base = { x: x + rnd(-7, 7), y: y + rnd(-7, 7), vx: push.x * .5 + rnd(-24, 24), vy: push.y * .4 + rnd(-26, 14), g: 62, f: 1.6, t: 0, a: rnd(0, TAU), w: rnd(7, 13) };
      return n++ % 3 ? { ...base, draw: dust, r: rnd(1, 2.4), c: pick([A, L, snow]), d: rnd(.7, 1.4) } : { ...base, draw: star, r: rnd(7, 15), c: pick([A, A, L, snow]), d: rnd(1, 1.8) };
    });
  }

  // ---------- Flocons : trois dessins à six branches ----------
  const branch = (twigs) => {
    const one = new Path2D(`M0 0V-10${twigs}`);
    const whole = new Path2D();
    for (let i = 0; i < 6; i++) whole.addPath(one, new DOMMatrix().rotate(i * 60));
    return whole;
  };
  const FLAKES = [branch("M0-6 2.7-8.7M0-6-2.7-8.7"), branch("M0-7 2.2-9.2M0-7-2.2-9.2M0-3.8 2.8-6.6M0-3.8-2.8-6.6"), branch("M0-3.5 3-5.3M0-3.5-3-5.3M-1.5-10h3")];
  const flake = (ctx, p, part) => {
    ctx.globalAlpha = bloom(part, .1);
    ctx.translate(p.x + Math.sin(p.t * 2.2 + p.a) * 9, p.y);
    ctx.rotate(p.a + p.t * p.w);
    ctx.scale(p.r / 10, p.r / 10);
    ctx.lineWidth = 13 / p.r;
    ctx.lineCap = "round";
    ctx.stroke(p.s);
  };
  const flocons = () => sow(19, (x, y, push) => {
    const { snow, A, L } = hues();
    const flying = { x: x + rnd(-9, 9), y: y + rnd(-9, 9), vx: push.x * .35 + rnd(-10, 10), vy: rnd(4, 26), g: 22, f: .5, t: 0, a: rnd(0, TAU), w: rnd(-1.3, 1.3) };
    return [{ ...flying, draw: flake, s: pick(FLAKES), r: rnd(5, 10.5), c: pick([snow, snow, L, A]), d: rnd(1.3, 2.2) }, { ...flying, x: x + rnd(-16, 16), y: y + rnd(-14, 14), draw: dust, r: rnd(.9, 2), c: snow, d: rnd(.9, 1.7) }];
  });

  // ---------- Bulles : elles montent en se balançant, puis éclatent ----------
  const bubble = (ctx, p, part) => {
    const x = p.x + Math.sin(p.t * p.w + p.a) * 5;
    const r = p.r * (1 - (1 - Math.min(1, part * 5)) ** 2);
    if (part > .9) { // éclatée
      const out = (part - .9) * 10;
      ctx.globalAlpha = 1 - out;
      ctx.lineWidth = 1.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let i = 0; i < 7; i++) { const [cos, sin] = [Math.cos(p.a + i * TAU / 7), Math.sin(p.a + i * TAU / 7)]; ctx.moveTo(x + cos * r * (.9 + out * .3), p.y + sin * r * (.9 + out * .3)); ctx.lineTo(x + cos * r * (1.1 + out * .5), p.y + sin * r * (1.1 + out * .5)); }
      return ctx.stroke();
    }
    ctx.globalAlpha = .16;
    ctx.beginPath(); ctx.arc(x, p.y, r, 0, TAU); ctx.fill();
    ctx.globalAlpha = .9;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    if (r < 3) return;
    ctx.strokeStyle = ctx.fillStyle = p.c2;
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(1.2, r * .17);
    ctx.beginPath(); ctx.arc(x, p.y, r * .66, 3.5, 4.5); ctx.stroke();
    ctx.globalAlpha = .55;
    ctx.beginPath(); ctx.arc(x, p.y, r * .68, .45, 1.1); ctx.stroke();
  };
  const bulles = () => sow(17, (x, y, push) => {
    const { set, A, W, L, light } = hues();
    return { draw: bubble, x: x + rnd(-9, 9), y: y + rnd(-7, 7), vx: push.x * .3 + rnd(-12, 12), vy: rnd(-34, -8), g: -34, f: .5, r: Math.random() < .28 ? rnd(9, 14) : rnd(3, 7.5), c: pick([A, A, set[1], set[2]]), c2: light ? L : W, a: rnd(0, TAU), w: rnd(2, 4.5), t: 0, d: rnd(1, 2) };
  });

  // ---------- Pétales : ils tournent sur eux-mêmes en tombant ----------
  const PETAL = new Path2D("M0 9C-6.5 5-6.8-4.5-2.3-9L0-6.5 2.3-9C6.8-4.5 6.5 5 0 9z");
  const VEIN = new Path2D("M0 7.5V-1M0 4-2.2-.5M0 4 2.2-.5");
  const petal = (ctx, p, part) => {
    const side = Math.cos(p.t * p.w + p.a);
    ctx.globalAlpha = bloom(part, .08);
    ctx.translate(p.x + Math.sin(p.t * 2.4 + p.a) * 11, p.y);
    ctx.rotate(p.a + Math.sin(p.t * 1.7 + p.a) * .9);
    ctx.scale((p.r / 9) * (Math.abs(side) < .16 ? .16 : side), p.r / 9);
    if (side < 0) ctx.fillStyle = p.c2; // le dos, plus foncé
    ctx.fill(PETAL);
    ctx.strokeStyle = side < 0 ? p.c : p.c2;
    ctx.lineWidth = .8;
    ctx.stroke(VEIN);
  };
  const petales = () => sow(21, (x, y, push) => {
    const { A, L, D } = hues();
    const [c, c2] = pick([[A, D], [L, A], [L, A]]);
    return { draw: petal, x: x + rnd(-10, 10), y: y + rnd(-9, 9), vx: push.x * .5 + rnd(-14, 14), vy: rnd(-22, 14), g: 46, f: .8, r: rnd(7, 12), c, c2, a: rnd(0, TAU), w: rnd(2.5, 5.5), t: 0, d: rnd(1.4, 2.3) };
  });

  // ---------- Feu : trois couches de la même flamme, du plus sombre au plus clair ----------
  function feu() {
    let parts = [];
    const paper = sheet("i42-mouse", (ctx, now, dt) => {
      const { A, L, W, D, light } = hues();
      parts = parts.filter((p) => (p.t += dt) < p.d);
      for (const p of parts) { p.vy -= 210 * dt; p.vx *= 1 - 2.2 * dt; p.x += (p.vx + Math.sin(p.t * 11 + p.a) * 26) * dt; p.y += p.vy * dt; }
      // Chaque couche en un seul remplissage : les ronds se fondent en une seule flamme.
      for (const [color, size, low] of [[light ? A : D, 1, 0], [light ? L : A, .74, 1.5], [light ? W : L, .44, 3]]) {
        ctx.fillStyle = color;
        ctx.beginPath();
        for (const p of parts) {
          const part = p.t / p.d;
          const r = p.r * size * Math.min(1, .5 + part * 5) * (1 - part ** 1.6) - (size < 1 ? part * 2 : 0);
          if (r < .3) continue;
          // Une langue : ronde en bas, pointue en haut, la pointe se balance.
          const [y, tip] = [p.y + low, Math.sin(p.t * 9 + p.a) * r * .9];
          ctx.moveTo(p.x + r, y);
          ctx.arc(p.x, y, r, 0, Math.PI);
          ctx.quadraticCurveTo(p.x - r * .9, y - r * 1.1, p.x + tip, y - r * p.h);
          ctx.quadraticCurveTo(p.x + r * .9, y - r * 1.1, p.x + r, y);
        }
        ctx.fill();
      }
      return parts.length > 0;
    });
    let last = null;
    const off = fx.listen({
      move(x, y) {
        last ??= { x, y };
        const far = Math.hypot(x - last.x, y - last.y);
        if (far < 4) return;
        const n = Math.min(16, Math.ceil(far / 5));
        for (let i = 1; i <= n; i++) {
          const ember = Math.random() < .16;
          parts.push({ x: last.x + (x - last.x) * (i / n) + rnd(-3, 3), y: last.y + (y - last.y) * (i / n) + rnd(-2, 3), vx: rnd(-22, 22) * (ember ? 2.5 : 1), vy: rnd(-46, -6) * (ember ? 1.8 : 1), h: ember ? 1.3 : rnd(2, 3.4), r: ember ? rnd(1.3, 2.4) : rnd(6, 11.5), a: rnd(0, TAU), t: 0, d: ember ? rnd(.6, 1) : rnd(.36, .72) });
        }
        last = { x, y };
        paper.wake();
      },
      leave() { last = null; },
    });
    return () => { off(); paper.remove(); };
  }

  // ---------- Fumée : des volutes douces, dessinées d'avance ----------
  let puffs = {};
  function smoke() {
    const { A, L, light } = hues();
    if (puffs.of === A && puffs.light === light) return puffs.list;
    const list = [A, light ? A : L, A].map((color) => {
      const node = Object.assign(document.createElement("canvas"), { width: 128, height: 128 });
      const ctx = node.getContext("2d");
      const clear = (alpha) => color.replace(")", ` / ${alpha})`);
      for (let i = 0; i < 11; i++) {
        const [a, far, r] = [i * 2.4, 6 + i * 2.6, rnd(17, 29)];
        const [x, y] = [64 + Math.cos(a) * far, 64 + Math.sin(a) * far];
        const soft = ctx.createRadialGradient(x, y, 0, x, y, r);
        soft.addColorStop(0, clear(.3)); soft.addColorStop(.55, clear(.13)); soft.addColorStop(1, clear(0));
        ctx.fillStyle = soft;
        ctx.fillRect(0, 0, 128, 128);
      }
      return node;
    });
    puffs = { of: A, light, list };
    return list;
  }
  const puff = (ctx, p, part) => {
    const size = p.r * (.45 + 1.5 * (1 - (1 - part) ** 2));
    ctx.globalAlpha = Math.min(1, part * 7) * (1 - part) ** 1.3 * .75;
    ctx.translate(p.x + Math.sin(p.t * 1.8 + p.a) * 10 * part, p.y);
    ctx.rotate(p.a + p.t * p.w);
    ctx.drawImage(p.s, -size, -size, size * 2, size * 2);
  };
  const fumee = () => sow(11, (x, y, push) => ({ draw: puff, s: pick(smoke()), x: x + rnd(-3, 3), y: y + rnd(-3, 3), vx: push.x * .35 + rnd(-9, 9), vy: rnd(-24, -6), g: -26, f: .9, r: rnd(15, 27), a: rnd(0, TAU), w: rnd(-.9, .9), t: 0, d: rnd(1.1, 1.9) }));

  Object.assign(fx, { hues, rnd, pick });
  fx.add("mouse", { etoiles, flocons, bulles, petales, feu, fumee });
})();
