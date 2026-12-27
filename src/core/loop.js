// Boucle de rendu : à chaque changement de la page, une fois par image au plus, chaque fonction inscrite repasse.
// L'ordre d'inscription (donc celui du manifeste) est l'ordre d'appel.
(() => {
  const I42 = globalThis.I42;
  const steps = [];
  let queued = false;

  function scan() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      scanNow();
    });
  }
  // Tout de suite : ce qui vient d'être redessiné est habillé (cadre, nom, bannière) avant d'être vu.
  function scanNow() { for (const step of steps) step(); }
  // fn doit être rapide et ne rien refaire si son travail est déjà fait.
  function onScan(fn) {
    steps.push(fn);
    scan();
  }

  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  Object.assign(I42, { scan, scanNow, onScan });
})();
