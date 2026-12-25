// Page d'un projet : le campus de la personne, et ce que tous les fichiers de ce dossier partagent.
(() => {
  const P = I42.projectPage;
  P.state = {
    campus: "", // nom du campus de la personne, "" tant qu'il est inconnu
    redraw: () => {}, // redessine le graphique des notes, posé par marks-chart.js
  };

  // Comme I42.dom.el, mais les trous d'une liste (null, undefined) sont ignorés.
  P.el = (tag, className, content, attributes) => I42.dom.el(tag, className,
    Array.isArray(content) ? content.filter((c) => c !== null && c !== undefined) : content, attributes);

  P.learnCampus = (name) => {
    if (!name || name === P.state.campus) return;
    P.state.campus = name;
    P.state.redraw();
  };
  try { chrome.storage.local.get({ campus: "" }, (local) => P.learnCampus(local.campus)); } catch {}
})();
