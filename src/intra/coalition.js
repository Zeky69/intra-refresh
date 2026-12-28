// Ta coalition et ton campus, lus dans la bannière. Chez quelqu'un dont le style est affiché : sa couleur à lui.
(() => {
  const { $ } = I42.dom;
  const { bannerColor } = I42.page;
  const { visit } = I42.settings;
  const { apply } = I42.theme;
  const { state } = I42;

  let stored = ""; // la dernière couleur confiée au stockage depuis cette page
  function readCoalition() {
    if (visit.guest && !I42.onMyProfile()) {
      const color = bannerColor() ?? (document.readyState === "loading" ? null : ""); // sans coalition : la couleur de départ
      if (color !== null && color !== visit.theirs) { visit.theirs = color; apply(); }
    }
    if (!I42.onMyProfile()) return;
    // Ton campus : choisi d'avance dans le graphique des notes des projets (projects/page.js).
    const campus = $(".profile-infos-item .icon-location")?.parentElement.textContent.trim() ?? "";
    if (campus && campus.length < 40) {
      chrome.storage.local.get({ campus: "" }, (local) => { if (local.campus !== campus) chrome.storage.local.set({ campus }); });
    }
    const color = bannerColor();
    if (!color) return;
    // Comparée à ce qui est vraiment enregistré : après une réinstallation, la copie gardée par le site connaît encore la couleur, pas l'extension.
    if (color !== stored) {
      stored = color;
      chrome.storage.local.get({ coalition: "" }, (local) => { if (local.coalition !== color) chrome.storage.local.set({ coalition: color }); });
    }
    if (color === state.coalition) return;
    state.coalition = color;
    apply();
  }

  I42.onScan(readCoalition);
})();
