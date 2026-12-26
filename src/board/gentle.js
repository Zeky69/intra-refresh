// Couleurs et curseurs qu'on fait glisser. Dans Chrome, la palette de couleurs partage le fil de la page : si la page travaille, la palette se fige.
//   const push = B.gentle(set, show)   push(valeur) à chaque mouvement ; push.end() quand la main lâche
// show(valeur) : un aperçu léger, sans rien enregistrer ; set(valeur), le vrai réglage, attend alors une pause. Sans show, set est espacé selon ce qu'il coûte.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { $$ } = I42.dom;
  const PAUSE = 350;
  const open = new Set(); // ce qui attend encore d'être enregistré

  function gentle(set, show) {
    let next, kept, tidy = null, frame = 0, rest = 0, free = 0, begun = false;
    const timed = (work) => {
      const start = performance.now();
      work();
      // Le coût compte aussi le dessin de la page : on le lit juste après l'image.
      requestAnimationFrame(() => setTimeout(() => { const cost = performance.now() - start; free = performance.now() + (cost > 24 ? Math.min(500, cost * 2) : 0); }));
    };
    const save = () => { kept = next; set(next); };
    function turn() {
      frame = 0;
      if (performance.now() < free) { frame = requestAnimationFrame(turn); return; }
      if (show) timed(() => { tidy = show(next) ?? tidy; }); else if (next !== kept) timed(save);
    }
    function end() {
      cancelAnimationFrame(frame);
      clearTimeout(rest);
      frame = 0;
      open.delete(end);
      if (next !== kept) save();
      tidy?.();
      tidy = null;
    }
    const push = (value) => {
      next = value;
      open.add(end);
      clearTimeout(rest);
      rest = setTimeout(end, PAUSE);
      if (!begun) { begun = true; return timed(save); } // tout de suite, une fois : l'effet doit exister pour montrer sa couleur
      frame ||= requestAnimationFrame(turn);
    };
    return Object.assign(push, { end });
  }
  const settle = () => { for (const end of [...open]) end(); };
  for (const type of ["pointerdown", "keydown"]) document.addEventListener(type, settle, true);

  // Un aperçu qui ne touche qu'une variable, sur les seuls éléments concernés. Rend de quoi l'enlever.
  const paintOn = (selector, name) => (value) => {
    const nodes = $$(selector);
    for (const node of nodes) node.style.setProperty(name, value);
    return () => { for (const node of $$(selector)) node.style.removeProperty(name); };
  };
  Object.assign(B, { gentle, settle, paintOn, waiting: open });
})();
