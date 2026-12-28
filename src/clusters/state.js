// Carte des clusters (meta.intra.42.fr/clusters) : même plan que le site, avec zoom, déplacement, bulle de profil et choix du campus.
// Uniquement des lectures, avec ta session. La carte d'origine reste dans la page : elle revient si l'extension est coupée.
// Ce fichier pose l'état commun ; sur une autre page de meta, I42.clusters n'existe pas et les fichiers suivants s'arrêtent aussitôt.
(() => {
  if (!/^(\/campus\/[^/]+)?\/clusters\/?$/.test(location.pathname)) return;
  const HOME = location.pathname.replace(/\/$/, "");

  // Mémoire de la page ; elle peut être refusée par le navigateur.
  const remember = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
  const recall = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

  const state = {
    // Campus
    homeId: "", // campus de la page ouverte
    choice: "", // campus regardé, "" = celui de la page
    turn: 0, // change à chaque choix : une réponse d'un ancien choix est ignorée
    trouble: "", // "none" : pas de plan, "silent" : pas de réponse
    // Personnes connectées
    people: null, // null tant que rien n'est arrivé
    updated: 0,
    loading: null,
    broken: false,
    // Carte
    ui: null, // éléments de la page
    floors: [], // [{ name, url, svg, seats: Map(poste -> rect), box: tout le plan, main: les rangées, zones: le reste }]
    floor: null,
    hash: null, // dernier lien vers une place déjà suivi
  };

  I42.clusters = {
    PROFILE: "https://profile.intra.42.fr",
    HOME,
    own: HOME === "/clusters", // sur /campus/<x>/clusters, l'adresse décide : le choix gardé ne s'applique pas
    remember, recall, plural,
    state,
    view: { x: 0, y: 0, z: 1 }, // centre et zoom du plan
    ...I42.person, // la bulle d'une personne : card, placeCard, showCard, hideCard, hover (intra/person.js)
  };
})();
