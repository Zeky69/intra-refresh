// Tuto de l'accueil : trois petites cartes, à la première installation seulement (background/index.js pose « tour »), ou depuis la fenêtre.
// Fermé, il ne revient jamais. Ignoré, il se propose trois fois en tout, là où on l'avait laissé.
(() => {
  const I42 = globalThis.I42;
  const { $ } = I42.dom;
  const T = I42.tour;
  const TIMES = 3;
  const HOUR = 36e5;
  if (location.hostname !== "profile.intra.42.fr" || location.pathname !== "/") return;

  const finish = () => { T.close(); chrome.storage.local.remove("tour"); };
  function play(texts, shown, from) {
    const { search, icon, make, next, skip, done } = texts.tour;
    const bar = $(".main-navbar-search .search-input.tt-input") ?? $(".main-navbar-search .search-input");
    const key = /Mac/.test(navigator.platform) ? "⌘\u00a0K" : "Ctrl\u00a0K";
    const steps = [
      ...(I42.state.palette && bar?.offsetWidth ? [{ words: [search[0], search[1](key)], near: bar }] : []), // sur téléphone : ni barre, ni clavier
      { words: icon, top: true },
      { words: make, near: $(".i42-customize") },
    ];
    const go = (at) => {
      const last = at === steps.length - 1;
      chrome.storage.local.set({ tour: { shown, step: at } });
      T.show({
        ...steps[at], step: [at + 1, steps.length],
        actions: last ? [[done, finish], [texts.customize, () => { finish(); I42.board.enter(); }]] : [[skip, finish], [next, () => go(at + 1)]],
      });
    };
    go(Math.min(from, steps.length - 1));
  }
  function start() {
    if (!I42.myLogin()) return; // pas la vraie page : déconnecté, ou en panne
    T.read(({ v3, tour, texts }) => {
      // L'ancien accueil s'ouvre : cette personne n'est pas (ou plus) sur la v3. Écrit une fois par heure au plus.
      if (Date.now() - (v3.old ?? 0) > HOUR || v3.left) T.note({ old: Date.now(), left: 0 });
      const asked = location.hash === "#tour";
      if (asked) history.replaceState(null, "", location.pathname);
      if (!I42.state.on || document.documentElement.classList.contains("i42-editing")) return;
      if (asked) play(texts, TIMES, 0);
      else if (tour && tour.shown < TIMES) play(texts, tour.shown + 1, tour.step ?? 0);
    });
  }
  const ready = () => setTimeout(() => { // la page d'abord, le tuto ensuite
    if (!document.hidden) return start();
    document.addEventListener("visibilitychange", start, { once: true });
  }, 800);
  if (document.readyState === "complete") ready(); else addEventListener("load", ready);
  addEventListener("hashchange", () => { if (location.hash === "#tour") start(); });
  // Fermé dans un autre onglet, ou « Customize » ouvert entre-temps : la carte s'efface.
  chrome.storage.onChanged.addListener((changes, area) => { if (area === "local" && changes.tour && !changes.tour.newValue) T.close(); });
  I42.onScan(() => { if (T.isOpen() && document.documentElement.classList.contains("i42-editing")) finish(); });
})();
