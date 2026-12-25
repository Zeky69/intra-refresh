// Holy Graph : souris, doigts et clavier dans le cadre.
(() => {
  const G = I42.graph;
  if (!G) return;
  const S = G.state;
  const { view } = S;
  const { scale, draw, zoom, smoothZoom, stopGlide, fit, goTo, showCard, hideCard, hover, cardOf } = G;
  const NODE = ".i42-node, .i42-loose a";

  function listen(frame) {
    const pointers = new Map();
    let moved = false;
    let last = null;
    const at = (e) => { const r = frame.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const grip = () => {
      const [a, b] = [...pointers.values()];
      return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) } : { ...a, d: 0 };
    };
    frame.addEventListener("wheel", (e) => {
      if (!S.plan?.svg) return;
      e.preventDefault();
      stopGlide();
      const p = at(e);
      const delta = Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode === 1 ? 20 : 1)));
      zoom(Math.exp(-delta * (e.ctrlKey ? 0.012 : 0.004)), p.x, p.y);
    }, { passive: false });
    frame.addEventListener("pointerdown", (e) => {
      if (e.button || e.target.closest("button")) return;
      if (!pointers.size) moved = false;
      stopGlide();
      pointers.set(e.pointerId, at(e));
      last = grip();
    });
    frame.addEventListener("pointermove", (e) => {
      if (!pointers.has(e.pointerId)) {
        if (e.pointerType === "mouse") hover(e.target.closest?.(".i42-node") ?? null);
        return;
      }
      pointers.set(e.pointerId, at(e));
      const now = grip();
      if (!moved && pointers.size === 1 && Math.hypot(now.x - last.x, now.y - last.y) < 5) return;
      if (!moved) { moved = true; hideCard(); frame.classList.add("i42-drag"); }
      try { frame.setPointerCapture(e.pointerId); } catch {}
      if (S.plan?.svg) {
        const s = scale();
        view.x -= (now.x - last.x) / s;
        view.y -= (now.y - last.y) / s;
        if (now.d && last.d) zoom(now.d / last.d, now.x, now.y); else draw();
      }
      last = now;
    });
    const end = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size) last = grip(); else frame.classList.remove("i42-drag");
    };
    addEventListener("pointerup", end);
    addEventListener("pointercancel", end);
    frame.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hover(null); });
    // Fin de déplacement : pas un clic.
    frame.addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    frame.addEventListener("dragstart", (e) => e.preventDefault());
    frame.addEventListener("dblclick", (e) => { if (!e.target.closest("button, .i42-node")) { const p = at(e); smoothZoom(2, p.x, p.y); } });
    frame.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const pan = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (e.key === "+" || e.key === "=") smoothZoom(1.5);
      else if (e.key === "-") smoothZoom(1 / 1.5);
      else if (e.key === "0") fit();
      else if (e.key === "Escape") hideCard();
      else if (pan && S.plan?.svg) { view.x += (pan[0] * 60) / scale(); view.y += (pan[1] * 60) / scale(); draw(); }
      else return;
      e.preventDefault();
    });
  }

  // Commun au graphe et aux projets listés dessous.
  function listenCards(box) {
    // Au doigt, le premier appui montre la bulle ; le second ouvre le projet.
    box.addEventListener("click", (e) => {
      const node = e.target.closest(NODE);
      if (e.pointerType !== "touch" && e.pointerType !== "pen") return;
      if (!node) return hideCard();
      if (cardOf() !== node) { e.preventDefault(); showCard(node); }
    });
    box.addEventListener("focusin", (e) => {
      const node = e.target.closest?.(NODE);
      if (!node?.matches(":focus-visible")) return;
      showCard(node);
      const { x, y } = node.spot;
      if (x === undefined || !S.plan?.svg) return;
      const s = scale();
      const { frame } = S.ui;
      if (Math.abs(x - view.x) * s > frame.clientWidth / 2 - 40 || Math.abs(y - view.y) * s > frame.clientHeight / 2 - 40) goTo(node.spot, view.z);
    });
    box.addEventListener("focusout", hideCard);
  }

  Object.assign(G, { listen, listenCards });
})();
