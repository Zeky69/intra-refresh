// Rythme : les animations sans fin que le navigateur doit repeindre à chaque image (matière du nom, bords, barres, circuit).
// Laissées libres, elles suivent l'écran : 60 ou 120 dessins par seconde, et toute la page ralentit. Ici, elles avancent ensemble,
// avec la boucle commune (core/live.js) : 30 fois par seconde au plus, moins si la machine peine.
// Celles que la carte graphique déplace sans rien repeindre (transform et opacity) restent libres : elles ne coûtent presque rien.
// Dans un dessin SVG, « translate », « scale » et « rotate » n'en font pas partie : écrire « transform: translate(…) » dans les @keyframes.
// Hors de l'écran, tout s'arrête : data-i42-away sur la carte (styles/effects/still.css).
(() => {
  const I42 = globalThis.I42;
  const { fx } = I42;
  const NOTES = ["offset", "computedOffset", "easing", "composite"]; // ce qu'une image-clé porte en plus de ses propriétés
  const FREE = new Set([...NOTES, "transform", "opacity"]);
  const FREE_IN_PAGE = new Set([...FREE, "translate", "rotate", "scale"]);
  const BLOCKS = ".profile-banner, [data-i42-card]"; // ce qu'on regarde pour savoir si l'animation se voit
  const held = new Map(); // animation -> { at, block }
  const known = new WeakSet();
  const names = new Map(); // nom de l'animation -> ses propriétés
  const blocks = new Set();
  const watcher = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) if (blocks.has(target)) target.toggleAttribute("data-i42-away", !isIntersecting);
  }, { rootMargin: "80px" });

  // ---------- Lesquelles ----------
  function repaints(animation) {
    const name = animation.animationName;
    if (!names.has(name)) names.set(name, [...new Set(animation.effect.getKeyframes().flatMap((frame) => Object.keys(frame)))]);
    const free = animation.effect.target.ownerSVGElement ? FREE : FREE_IN_PAGE;
    return names.get(name).some((key) => !free.has(key));
  }
  const ours = (animation) => animation.animationName?.startsWith("i42-") && animation.effect?.target && animation.effect.getComputedTiming().iterations === Infinity;
  let waiting = 0;
  let stop = null;
  function gather() {
    waiting = 0;
    for (const block of blocks) if (!block.isConnected) { watcher.unobserve(block); blocks.delete(block); block.removeAttribute("data-i42-away"); }
    for (const animation of document.getAnimations()) {
      if (known.has(animation) || !ours(animation)) continue;
      known.add(animation);
      const block = animation.effect.target.closest(BLOCKS);
      if (block && !blocks.has(block)) { blocks.add(block); watcher.observe(block); }
      if (!repaints(animation)) continue;
      held.set(animation, { at: Number(animation.currentTime) || 0, block });
      animation.pause();
    }
    if (held.size) stop ??= fx.loop(tick, 30, true);
  }
  document.addEventListener("animationstart", (event) => { if (event.animationName.startsWith("i42-")) waiting ||= setTimeout(gather, 60); }, true);

  // ---------- Les faire avancer ----------
  function tick(now, step) {
    for (const [animation, item] of held) {
      // Une animation retirée par une feuille de style (figée, effet changé) n'a plus d'heure : la faire avancer la ranimerait.
      // Ne pas lire « playState » ici : il recalcule les styles de toute la page.
      if (animation.currentTime === null || !animation.effect?.target?.isConnected) held.delete(animation);
      else if (!item.block?.hasAttribute("data-i42-away")) animation.currentTime = item.at += step;
    }
    if (held.size) return;
    stop = null;
    return false;
  }

  I42.pace = { gather, get size() { return held.size; } };
})();
