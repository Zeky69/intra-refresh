// Boucle de rendu : à chaque changement de la page, une fois par image au plus, chaque fonction inscrite repasse.
// L'ordre d'inscription (donc celui du manifeste) est l'ordre d'appel. Ceux qui mesurent la page (measures) passent après tous les autres :
// lire une taille entre deux changements oblige le navigateur à recalculer toute la page.
(() => {
  const I42 = globalThis.I42;
  const steps = [], readers = [];
  let queued = false;

  function scan() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (!first()) scanNow(); // l'affichage peut passer avant l'annonce de la dernière feuille
    });
  }
  // Tout de suite : ce qui vient d'être redessiné est habillé (cadre, nom, bannière) avant d'être vu.
  const run = (list) => { for (const step of list) step(); };
  function scanNow() { run(steps); run(readers); }
  // fn doit être rapide et ne rien refaire si son travail est déjà fait.
  function onScan(fn, { measures = false } = {}) {
    (measures ? readers : steps).push(fn);
    scan();
  }

  // ---------- Avant le tout premier affichage ----------
  // Dès que le contenu est lu, tout est posé d'un coup : nos changements, les cartes (I42.firstCards, board/render.js), puis ce qui se mesure.
  // Attendre l'image suivante montrait la page brute, et la faisait recalculer en entier trois fois.
  let seen = 0; // la page arrive en plusieurs morceaux : une passe par morceau qui apporte des cartes
  const lost = new WeakSet(); // feuilles qui n'arriveront pas (bloqueur de publicité, panne)
  const styled = () => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet || lost.has(link)); // sans les feuilles du site, toute mesure serait fausse
  function first() {
    if (document.readyState === "complete") return false;
    const now = document.querySelectorAll(".page-content .container-item").length;
    if (now === seen || !styled()) return false;
    run(steps);
    I42.firstCards?.();
    run(readers);
    watcher.takeRecords(); // nos propres changements
    seen = document.querySelectorAll(".page-content .container-item").length;
    return true;
  }
  // Un script ou une feuille que la page ajoute ne change rien à ce qu'on voit.
  const mute = (node) => ["script", "style", "link", "#comment"].includes(node.localName ?? node.nodeName);
  const matters = I42.matters = (records) => records.some(({ addedNodes, removedNodes }) => [...addedNodes, ...removedNodes].some((node) => !mute(node)));
  const watcher = new MutationObserver((records) => { if (matters(records) && !first()) scan(); });
  watcher.observe(document.documentElement, { childList: true, subtree: true });
  // La dernière feuille du site vient d'arriver : c'est elle que l'affichage attendait.
  for (const type of ["load", "error"]) document.addEventListener(type, ({ target }) => {
    if (target.localName !== "link") return;
    if (type === "error") lost.add(target);
    first();
  }, true);
  Object.assign(I42, { scan, scanNow, onScan });
})();
