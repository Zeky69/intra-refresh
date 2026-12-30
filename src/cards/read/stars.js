// Cartes : les étoiles (« outstandings ») de ses propres projets, lues sur l'intra lui-même, sans aucun autre service.
// La page d'un projet donne le numéro de ses équipes ; « /<projet>/scale_teams?team_id=<équipe> » donne le statut de chaque correction reçue.
// Un projet noté ne change plus : il est lu une fois, puis gardé. Seulement pour soi, jamais pour la personne dont on regarde le profil.
(() => {
  const I42 = globalThis.I42;
  const { $, $$, text } = I42.kit;
  const D = I42.cardData;
  const SITE = "https://projects.intra.42.fr";
  const OUTSTANDING = "outstanding_project";
  const PAUSE = 800; // entre deux demandes : l'intra refuse celles qui se suivent de trop près
  const HOUR = 36e5;
  const pause = () => new Promise((done) => setTimeout(done, PAUSE));
  let ready = false; // réglages lus : avant, une extension coupée paraît allumée
  let busy = false;
  let settled = null; // la liste dont tout est déjà lu
  let wanted = null; // la dernière liste demandée, reprise au retour sur la page
  let mine = null; // les projets de la page de profil

  const awake = () => I42.state.on && !document.hidden;
  const slugOf = (p) => p.href.match(/\/projects\/([\w.-]+)\/projects_users\/\d+/)?.[1];
  const stateOf = (p) => `${p.mark}@${p.at}`; // un projet refait change de note ou de date : il est relu
  // La v3 ne donne pas la date de la note, seulement « 8 months ago » : là, la note suffit à le reconnaître.
  const isRead = (known, p) => (I42.onV3 ? Boolean(known?.startsWith(`${p.mark}@`)) : known === stateOf(p));
  // Les examens n'ont pas de correction. Le cursus avant la piscine, et le plus récent d'abord.
  const worth = (p) => p.good && p.id && slugOf(p) && !/exam/i.test(slugOf(p));
  const inOrder = (a, b) => (a.pool - b.pool) || (b.at ?? 0) - (a.at ?? 0);

  // La page demandée, ou null si le site ne la donne pas (projet retiré).
  async function pageOf(path) {
    const answer = await fetch(SITE + path, { credentials: "include", headers: { Accept: "text/html" }, signal: AbortSignal.timeout(15000) });
    if (answer.status === 429 || answer.status >= 500) throw answer.status;
    return answer.ok ? new DOMParser().parseFromString(await answer.text(), "text/html") : null;
  }
  const teamsIn = (page) => $$(".team-item [id^='team-']", page).map((team) => team.id.match(/^team-(\d+)$/)?.[1]).filter(Boolean);
  const starsIn = (page) => $$(".scaleteam-list-item .header .rating", page).filter((status) => text(status) === OUTSTANDING).length;

  // Plusieurs essais : le meilleur compte.
  async function starsOf(p) {
    const page = await pageOf(`/projects/${slugOf(p)}/projects_users/${p.id}`);
    let best = 0;
    for (const team of page ? teamsIn(page) : []) {
      await pause();
      const list = await pageOf(`/${slugOf(p)}/scale_teams?team_id=${team}`);
      if (list) best = Math.max(best, starsIn(list));
    }
    return Math.min(3, best);
  }

  async function readAll(list) {
    const { stars, starsRead } = await chrome.storage.local.get({ stars: {}, starsRead: null });
    D.keepStars(stars); // celles qu'un autre onglet vient de lire
    const { done = {}, next = 0 } = starsRead ?? {};
    if (Date.now() < next) { settled = list; return; }
    const keep = (later = 0) => chrome.storage.local.set({ starsRead: { done, next: later } });
    let failed = 0; // de suite
    let missed = false;
    for (const p of list.filter((one) => worth(one) && !isRead(done[one.id], one)).sort(inOrder)) {
      if (!awake()) return; // la suite au retour sur la page
      try {
        const stars = await starsOf(p);
        if (stars || D.own.stars[p.id]) D.keepStars({ [p.id]: stars });
        done[p.id] = stateOf(p);
        await keep();
        failed = 0;
      } catch (error) {
        missed = true;
        if (error === 429 || ++failed === 3) break; // l'intra demande d'attendre, ou ne répond plus
      }
      await pause();
    }
    settled = list;
    if (missed) await keep(Date.now() + HOUR);
  }
  // Appelé quand une carte a besoin des étoiles. Un seul onglet lit à la fois.
  function askStars(list) {
    wanted = list;
    if (!list?.length || list === settled || !ready || busy || !awake() || !I42.myLogin() || !I42.onMyProfile()) return;
    busy = true;
    navigator.locks.request("i42-stars", { ifAvailable: true }, (lock) => (lock ? readAll(list) : null))
      .catch(() => {}) // on garde celles qu'on connaît
      .finally(() => { busy = false; });
  }

  I42.settings.onLoaded(() => { ready = true; I42.scan(); I42.refresh?.(); });
  I42.onScan(() => {
    if (!ready || busy || (mine && mine === settled) || !I42.onMyProfile() || !$("#marks .main-project-item")) return;
    mine ??= D.readDone(document);
    askStars(mine);
  });
  document.addEventListener("visibilitychange", () => askStars(wanted));
  Object.assign(D, { askStars });
})();
