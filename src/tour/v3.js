// Tuto, sur le profil v3 : l'extension y marche aussi. On le dit une seule fois, avec le chemin pour revenir à l'ancien profil.
// Jamais à qui se sert de l'ancien et passe voir la v3 : son accueil s'est ouvert il y a peu (tour/start.js le note).
(() => {
  const I42 = globalThis.I42;
  if (!I42.onV3) return;
  const T = I42.tour;
  const DAY = 24 * 36e5;
  const SWITCH = `${I42.PROFILE}/v3_early_access`; // le réglage de l'intra : tour/switch.js y montre les deux boutons

  T.read(({ on, v3, texts }) => {
    if (location.hash === "#tour") history.replaceState(history.state, "", location.pathname + location.search); // demandé depuis la fenêtre de l'extension : toujours montré
    else {
      if (!on) return;
      if (T.leaving(v3)) return T.goHome(texts);
      if (v3.stay || Date.now() - (v3.old ?? 0) < DAY) return;
    }
    T.note({ stay: true }); // montré : il ne reviendra plus de lui-même, quel que soit le choix
    const { v3: words, stay } = texts.tour;
    T.show({ words, actions: [[texts.tourV3, () => location.assign(SWITCH)], [stay, T.close]] });
  });
})();
