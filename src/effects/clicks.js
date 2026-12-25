// Clics : une onde de cercles, ou quelques traits courts. Rien n'est dessiné entre deux clics.
(() => {
  const { fx } = globalThis.I42;

  const wave = (ctx, p, part) => {
    ctx.globalAlpha = (1 - part) * 0.85;
    ctx.lineWidth = 2 * (1 - part) + 0.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 - (1 - part) ** 3), 0, 7); ctx.stroke();
  };
  const dash = (ctx, p, part) => {
    const from = 10 + 22 * (1 - (1 - part) ** 2);
    const to = from + 11 * (1 - part);
    const [cos, sin] = [Math.cos(p.a), Math.sin(p.a)];
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(p.x + cos * from, p.y + sin * from); ctx.lineTo(p.x + cos * to, p.y + sin * to); ctx.stroke();
  };
  function onClick(count, make) {
    const paper = fx.sparks("i42-mouse");
    const off = fx.listen({ down: (x, y) => paper.push(Array.from({ length: count }, (_, i) => ({ x, y, ...make(i) }))) });
    return () => { off(); paper.remove(); };
  }

  fx.add("mouse", {
    cercles: () => onClick(3, (i) => ({ draw: wave, r: 62, t: -i * 0.11, d: 0.75 })),
    traits: () => onClick(9, (i) => ({ draw: dash, a: (i / 9) * Math.PI * 2, t: 0, d: 0.38 })),
  });
})();
