// Ce que contient la page, écrit en classes pour que les styles le sachent sans « :has() ».
// Sur un grand bloc (html, .row, .container…), « :has() » fait recalculer toute la page au moindre élément ajouté : voir docs/architecture.md.
(() => {
  const I42 = globalThis.I42;
  const { $, $$ } = I42.dom;
  // Sur la bannière : ce sélecteur est-il quelque part dans la page ? Pas sur <html> : toute la page serait recalculée quand la classe change.
  const PAGE = {
    "i42-charted": ".i42-chart", // la frise du milestone est là
    "i42-goals": "#goals-container .goal-container:not(.hidden, #pace-system-container)", // un objectif est montré dans la bannière
  };
  // Sur le bloc : ce qu'il contient, et à combien d'étages au-dessous.
  const BLOCKS = {
    "i42-of-blocks": [".row > [data-i42-block]", 1],
    "i42-of-friends": [".row > .i42-friends", 1],
    "i42-of-logtime": [".container-inner-item > .i42-logtime", 1],
    "i42-of-list": [".container-item > .table-list", 1],
    "i42-of-feedback": [".row > * > #feedback_form", 2],
    "i42-of-settings": [".row > * > .nav-stacked > hr", 3],
  };
  const above = (node, steps) => {
    let up = node;
    for (let i = 0; i < steps; i++) up = up.parentElement;
    return up;
  };

  I42.onScan(() => {
    const banners = $$(".profile-banner");
    for (const name in PAGE) {
      const on = banners.length > 0 && Boolean($(PAGE[name]));
      for (const banner of banners) if (banner.classList.contains(name) !== on) banner.classList.toggle(name);
    }
    for (const name in BLOCKS) {
      const [inside, steps] = BLOCKS[name];
      const now = new Set($$(inside).map((node) => above(node, steps)));
      for (const node of $$(`.${name}`)) if (!now.has(node)) node.classList.remove(name);
      for (const node of now) if (!node.classList.contains(name)) node.classList.add(name);
    }
  });
})();
