// Holy Graph (projects.intra.42.fr/projects/graph) : les mêmes projets, avec leur nom toujours lisible, dans le cadre de la carte des clusters.
// Mêmes places que le site, sur de vrais cercles. L'apparence se règle dans le panneau « Customize graph » (choices.js, panel.js).
// Uniquement des lectures, avec ta session. Le graphe d'origine reste dans la page : il revient si la lecture échoue ou si l'extension est coupée.
//
// Ce fichier crée I42.graph, et seulement sur la page du graphe : ailleurs, les autres fichiers du dossier s'arrêtent aussitôt.
(() => {
  if (!/^\/projects\/graph\/?$/.test(location.pathname)) return;
  const CACHE = "i42-graph";

  const state = {
    store: { login: "", picked: "", lists: {} }, // gardé dans le navigateur : à qui, cursus affiché, projets de chaque cursus
    source: null, // où lire les projets, et de qui (data.js)
    visiting: false, // graphe d'une autre personne : rien n'en est gardé, ta copie reste la tienne
    campus: "",
    cursus: [], // [numéro, nom]
    layers: [], // [nom, Set(project_id)]
    quest: "", // version du cursus donnée par la page, "" si elle n'en dit rien
    version: "", // version choisie dans la page ouverte, "" = la tienne
    look: null, // réglages du dessin (choices.js)
    saving: 0, // minuterie d'un réglage pas encore enregistré
    stale: false, // copie gardée affichée parce que la lecture a échoué : le dire tant qu'elle est là
    early: false, // vue de départ demandée avant que le cadre ait une taille : faite dès qu'il en a une
    status: "", // filtre sur l'état des projets
    layer: "", // filtre sur le thème
    view: { x: 0, y: 0, z: 1 },
    ui: null, // éléments de la page (build.js)
    plan: null, // graphe dessiné (plan.js)
  };
  try { state.store = { ...state.store, ...JSON.parse(localStorage.getItem(CACHE)) }; } catch {}
  const save = () => { if (state.visiting) return; try { localStorage.setItem(CACHE, JSON.stringify(state.store)); } catch {} };

  I42.graph = { state, save };
})();
