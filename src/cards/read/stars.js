// Cartes : les étoiles (« outstandings ») de ses propres projets. L'intra ne les montre nulle part ; le service public d'Improved Intra 42 les donne.
// Demandées seulement pour soi, jamais pour la personne dont on regarde le profil, sans cookie ni adresse de page, et deux fois par jour au plus.
// La demande part de la page : ce service refuse celles du fond de l'extension.
(() => {
  const I42 = globalThis.I42;
  const { $ } = I42.kit;
  const D = I42.cardData;
  const SERVICE = "https://iintra.freekb.es/v2/outstandings/";
  const HOUR = 36e5;
  let ready = false; // réglages lus : avant, une extension coupée paraît allumée
  let busy = false;

  // { data: { « numéro du projet » : { best: 2 } } } -> { numéro: 2 }. Sans étoile, le service rend une liste vide.
  function starsIn(answer) {
    if (answer?.type !== "success" || !answer.data || typeof answer.data !== "object") throw new Error("stars");
    return Object.fromEntries(Object.entries(answer.data)
      .filter(([id, project]) => /^\d+$/.test(id) && Number.isInteger(project?.best) && project.best > 0)
      .map(([id, { best }]) => [id, Math.min(3, best)]));
  }
  async function ask(login) {
    const { starsAsked: last } = await chrome.storage.local.get({ starsAsked: null });
    if (last?.login === login && Date.now() < last.next) return;
    // Firefox : rien ne part sans l'accord donné dans sa propre fenêtre.
    if (!(await chrome.runtime.sendMessage({ i42: "mayAskStars" }))?.value) return;
    const later = (hours) => chrome.storage.local.set({ starsAsked: { login, next: Date.now() + hours * HOUR } });
    await later(1); // une panne, ou deux onglets ouverts ensemble : pas de nouvelle demande avant une heure
    const answer = await fetch(SERVICE + encodeURIComponent(login), { credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(15000) });
    if (!answer.ok) return;
    D.keepStars(starsIn(await answer.json()));
    await later(12);
  }
  // Appelé quand une carte a besoin des étoiles. Une seule fois par page ouverte.
  function askStars() {
    const login = I42.myLogin();
    if (!ready || busy || !login || !I42.state.on || document.hidden || !I42.onMyProfile()) return;
    busy = true;
    ask(login).catch(() => {}); // service absent : on garde celles qu'on connaît
  }

  I42.settings.onLoaded(() => { ready = true; I42.scan(); I42.refresh?.(); });
  I42.onScan(() => { if ($("#marks .main-project-item")) askStars(); });
  document.addEventListener("visibilitychange", () => I42.scan());
  Object.assign(D, { askStars, starsIn });
})();
