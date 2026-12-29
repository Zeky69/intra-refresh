// Tuto, sur le profil v3 : l'extension n'y fait rien. On le dit une fois, avec le chemin pour revenir à l'ancien profil.
// Jamais à qui se sert de l'ancien et passe voir la v3 : son accueil s'est ouvert il y a peu (tour/start.js le note).
(() => {
  const T = globalThis.I42.tour;
  const DAY = 24 * 36e5;
  const SWITCH = "https://profile.intra.42.fr/v3_early_access"; // le réglage de l'intra : tour/switch.js y montre les deux boutons

  T.read(({ on, v3, texts }) => {
    if (location.hash === "#tour") { // demandé depuis la fenêtre de l'extension : toujours montré, et un « rester » cliqué par erreur est oublié
      history.replaceState(history.state, "", location.pathname + location.search);
      T.note({ stay: false });
    } else {
      if (!on) return;
      if (T.leaving(v3)) return T.goHome(texts);
      if (v3.stay || Date.now() - (v3.old ?? 0) < DAY) return;
    }
    const { v3: words, stay, show } = texts.tour;
    T.show({ words, actions: [[stay, () => { T.note({ stay: true }); T.close(); }], [show, () => location.assign(SWITCH)]] });
  });
})();
