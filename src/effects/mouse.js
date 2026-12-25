// Souris : anneau, traînée, réticule, encre, pixels, chiffres. Le vrai pointeur reste visible et la toile ne reçoit jamais la souris.
// Offre aussi I42.fx.sheet et I42.fx.sparks (des particules), pour les clics et les fêtes.
(() => {
  const I42 = globalThis.I42;
  const { fx } = I42;
  const quiet = matchMedia("(prefers-reduced-motion: reduce)");

  // Une toile qui dort : créée au premier réveil, redessinée tant que draw(ctx, maintenant, secondes) ne rend pas false.
  function sheet(className, draw) {
    let paper = null, stop = null;
    function turn(now, step) {
      const { ctx } = paper;
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      if (draw(ctx, now, step / 1000) !== false) return true;
      stop = null;
      return false;
    }
    const wake = () => {
      paper ??= fx.canvas(className, () => { if (paper) wake(); });
      stop ??= fx.loop(turn);
    };
    const remove = () => { stop?.(); paper?.remove(); stop = paper = null; };
    return { wake, remove };
  }

  // Particules : { draw(ctx, p, part), x, y, vx, vy, g, f, c, t, d }. t en secondes (négatif : elle attend), d sa durée, g la chute, f le frein.
  function sparks(className) {
    let parts = [];
    const paper = sheet(className, (ctx, now, dt) => {
      const { accent } = fx.paint("mouseColor");
      parts = parts.filter((p) => (p.t += dt) < p.d);
      for (const p of parts) {
        if (p.t < 0) continue;
        if (p.vx !== undefined) {
          const brake = Math.max(0, 1 - (p.f ?? 0) * dt);
          p.vx *= brake;
          p.vy = (p.vy + (p.g ?? 0) * dt) * brake;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }
        ctx.save();
        ctx.fillStyle = ctx.strokeStyle = p.c ?? accent;
        p.draw(ctx, p, p.t / p.d);
        ctx.restore();
      }
      return parts.length > 0;
    });
    return {
      push(list) { parts.push(...list); paper.wake(); },
      remove() { parts = []; paper.remove(); },
    };
  }

  // Écoute la souris et le stylet, jamais le doigt. Rien en mouvement réduit.
  function listen({ move, down, leave }) {
    const off = new AbortController();
    const on = (target, type, fn) => fn && target.addEventListener(type, (e) => { if (e.pointerType !== "touch" && !quiet.matches) fn(e.clientX, e.clientY, e); }, { passive: true, capture: true, signal: off.signal });
    on(document, "pointermove", move);
    on(document, "pointerdown", down);
    document.documentElement.addEventListener("pointerleave", () => leave?.(), { signal: off.signal });
    return () => off.abort();
  }

  // ---------- Ce qui suit la souris ----------
  function anneau() {
    const ring = { x: 0, y: 0, r: 0, alpha: 0 };
    const goal = { x: 0, y: 0, r: 17, on: false };
    const paper = sheet("i42-mouse", (ctx, now, dt) => {
      const near = 1 - Math.exp(-11 * dt);
      ring.x += (goal.x - ring.x) * near;
      ring.y += (goal.y - ring.y) * near;
      ring.r += (goal.r - ring.r) * near;
      ring.alpha += ((goal.on ? 1 : 0) - ring.alpha) * near;
      if (!goal.on && ring.alpha < 0.03) { ring.alpha = 0; return false; }
      ctx.strokeStyle = ctx.fillStyle = fx.paint("mouseColor").accent;
      ctx.globalAlpha = ring.alpha;
      ctx.lineWidth = 1.75;
      ctx.beginPath(); ctx.arc(ring.x, ring.y, ring.r, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.arc(goal.x, goal.y, 3, 0, 7); ctx.fill();
      // Arrivé : le dernier dessin reste, la boucle s'arrête.
      return Math.hypot(goal.x - ring.x, goal.y - ring.y) > 0.2 || Math.abs(goal.r - ring.r) > 0.1 || ring.alpha < 0.98;
    });
    const off = listen({
      move(x, y, e) {
        if (!goal.on && !ring.alpha) Object.assign(ring, { x, y, r: 4 });
        // Un peu plus grand sur ce qui se clique.
        Object.assign(goal, { x, y, on: true, r: e.target.closest?.("a, button, [role=button], summary, label, select") ? 23 : 17 });
        paper.wake();
      },
      leave() { if (goal.on) { goal.on = false; paper.wake(); } },
    });
    return () => { off(); paper.remove(); };
  }

  // Un ruban plein qui s'affine : pas de transparence morceau par morceau, donc pas de perles aux jointures.
  function trainee() {
    const LIFE = 380;
    let line = [];
    const paper = sheet("i42-mouse soft", (ctx) => {
      const now = performance.now();
      line = line.filter((p) => now - p.at < LIFE);
      if (line.length < 2) return line.length > 0;
      const side = (sign) => line.map((p, i) => {
        const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
        const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const half = 3 * (1 - (now - p.at) / LIFE) * sign;
        return [p.x - ((b.y - a.y) / long) * half, p.y + ((b.x - a.x) / long) * half];
      });
      const edge = [...side(1), ...side(-1).reverse()];
      const mid = (i) => { const [a, b] = [edge[i], edge[(i + 1) % edge.length]]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
      ctx.fillStyle = fx.paint("mouseColor").accent;
      ctx.beginPath();
      ctx.moveTo(...mid(edge.length - 1));
      edge.forEach((p, i) => ctx.quadraticCurveTo(...p, ...mid(i)));
      ctx.fill();
      return true;
    });
    const off = listen({
      move(x, y) {
        const last = line.at(-1);
        if (last && Math.hypot(x - last.x, y - last.y) < 3) return;
        line.push({ x, y, at: performance.now() });
        paper.wake();
      },
    });
    return () => { off(); paper.remove(); };
  }

  // Noir ou blanc, le plus lisible sur cette couleur « rgb(r g b / a) ».
  const inkOn = (color) => { const [r, g, b] = color.match(/[\d.]+/g).map(Number); return r * 0.299 + g * 0.587 + b * 0.114 > 125 ? "#0a0c0c" : "#ffffff"; };
  function reticule() {
    const at = { x: 0, y: 0, on: false };
    const paper = sheet("i42-mouse", (ctx) => {
      if (!at.on) return false;
      const { accent } = fx.paint("mouseColor");
      const [x, y] = [Math.round(at.x) + 0.5, Math.round(at.y) + 0.5];
      ctx.strokeStyle = ctx.fillStyle = accent;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(innerWidth, y); ctx.moveTo(x, 0); ctx.lineTo(x, innerHeight); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.font = "600 12px ui-monospace, Menlo, Consolas, monospace";
      const words = `${Math.round(at.x)}, ${Math.round(at.y)}`;
      const wide = ctx.measureText(words).width + 14;
      const left = x + 16 + wide > innerWidth ? x - 12 - wide : x + 16;
      const top = y + 42 > innerHeight ? y - 34 : y + 20;
      ctx.beginPath(); ctx.roundRect(left, top, wide, 21, 6); ctx.fill();
      ctx.fillStyle = inkOn(accent);
      ctx.fillText(words, left + 7, top + 15);
      return false; // une image par mouvement
    });
    const off = listen({
      move(x, y) { Object.assign(at, { x, y, on: true }); paper.wake(); },
      leave() { if (at.on) { at.on = false; paper.wake(); } },
    });
    return () => { off(); paper.remove(); };
  }

  // Laisse une particule tous les « gap » pixels.
  function trail(gap, make) {
    const paper = sparks("i42-mouse");
    let last = null;
    const off = listen({
      move(x, y) {
        if (last && Math.hypot(x - last[0], y - last[1]) < gap) return;
        last = [x, y];
        paper.push([make(x, y)]);
      },
    });
    return () => { off(); paper.remove(); };
  }
  const around = (size) => (Math.random() - 0.5) * size;

  const blot = (ctx, p, part) => {
    ctx.globalAlpha = (1 - part) * 0.34;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.5 + Math.min(1, part * 4) * 0.5), 0, 7); ctx.fill();
  };
  const digit = (ctx, p, part) => {
    ctx.globalAlpha = (1 - part) * 0.85;
    ctx.font = "700 15px ui-monospace, Menlo, Consolas, monospace";
    ctx.fillText(p.s, p.x - 5, p.y + 6);
  };
  const tile = (ctx, p, part) => {
    ctx.globalAlpha = (1 - part) * 0.4;
    ctx.beginPath(); ctx.roundRect(p.x + 1, p.y + 1, 14, 14, 2); ctx.fill();
  };
  function pixels() {
    const paper = sparks("i42-mouse");
    let last = "";
    const off = listen({
      move(x, y) {
        const [left, top] = [x, y].map((n) => Math.floor(n / 16) * 16);
        if (last === `${left} ${top}`) return;
        last = `${left} ${top}`;
        paper.push([{ draw: tile, x: left, y: top, t: 0, d: 0.8 }]);
      },
    });
    return () => { off(); paper.remove(); };
  }

  Object.assign(fx, { sheet, sparks, listen });
  fx.add("mouse", {
    anneau, trainee, reticule, pixels,
    encre: () => trail(20, (x, y) => ({ draw: blot, x: x + around(12), y: y + around(12), r: 4 + Math.random() * 11, t: 0, d: 1.6 })),
    chiffres: () => trail(26, (x, y) => ({ draw: digit, s: Math.random() < 0.5 ? "4" : "2", x, y, vx: around(50), vy: -40, g: 240, t: 0, d: 1.1 })),
  });
})();
