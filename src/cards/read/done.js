// Cartes : les projets terminés de la personne.
// Lus dans la page sur un profil, demandés au site sur l'accueil (gardés pour la visite suivante).
// Les étoiles viennent de stars.js, qui les lit sur l'intra. Celles qu'Improved Intra 42 ajoute sur son propre profil sont retenues aussi, en passant.
(() => {
  const I42 = globalThis.I42;
  const { $, $$ } = I42.kit;
  const { pickDone } = I42.cardMath;
  const D = I42.cardData;

  const own = (D.own = { stars: {}, list: null, login: "", asked: 0 });
  chrome.storage.local.get({ stars: {}, doneProjects: null }, ({ stars, doneProjects }) => {
    own.stars = { ...stars, ...own.stars };
    if (doneProjects && !own.list) Object.assign(own, { list: doneProjects.list, login: doneProjects.login });
    I42.refresh?.();
    I42.scan(); // les étoiles de la liste d'origine : cards/site/marks.js
  });

  function readDone(root) {
    return $$("#marks .main-project-item", root).map((item) => {
      const cursus = (item.dataset.cursus ?? "").split(/\s+/).filter(Boolean);
      return { ...D.readMark(item), pool: cursus.length > 0 && cursus.every((name) => /piscine/i.test(name)) };
    }).filter((p) => p.name && p.mark !== null && (p.good || p.bad));
  }
  function keep(list, login) {
    Object.assign(own, { list, login });
    chrome.storage.local.set({ doneProjects: { login, list } });
  }

  function askDone() {
    const login = I42.myLogin();
    if (!login || document.hidden || Date.now() - own.asked < 6e5) return;
    own.asked = Date.now();
    if (own.login && own.login !== login) own.list = null;
    fetch(`${I42.PROFILE}/users/${encodeURIComponent(login)}`, {
      credentials: "include", headers: { Accept: "text/html" }, signal: AbortSignal.timeout(20000),
    })
      .then((answer) => (answer.ok ? answer.text() : Promise.reject(answer.status)))
      .then((page) => {
        const list = readDone(new DOMParser().parseFromString(page, "text/html"));
        if (!list.length && own.list?.length) return;
        keep(list, login);
        I42.refresh?.();
      })
      .catch(() => { own.list ??= []; I42.refresh?.(); });
  }

  function doneProjects(o) {
    const home = location.pathname === "/";
    let list;
    if (home) { askDone(); D.askStars(own.list); list = own.list; } else if ($("#marks") || document.readyState !== "loading") list = readDone(document);
    if (!list) return { wait: true };
    if (home || I42.onMyProfile()) list = list.map((p) => ({ ...p, stars: Math.max(p.stars, own.stars[p.id] ?? 0) }));
    return pickDone(list, o);
  }

  function keepStars(found) {
    if (!Object.entries(found).some(([id, count]) => own.stars[id] !== count)) return;
    own.stars = { ...own.stars, ...found };
    chrome.storage.local.get({ stars: {} }, ({ stars }) => chrome.storage.local.set({ stars: { ...stars, ...found } })); // un autre onglet a pu en ajouter
    I42.refresh?.();
    I42.scan();
  }
  // Celles d'Improved Intra 42 arrivent après la page.
  function noteStars() {
    if (!I42.onMyProfile()) return;
    const list = readDone(document);
    const login = I42.myLogin();
    if (list.length && login) keep(list, login);
    keepStars(Object.fromEntries(list.filter((p) => p.id && p.stars > (own.stars[p.id] ?? 0)).map((p) => [p.id, p.stars])));
  }
  for (const wait of [2500, 6000, 12000]) setTimeout(noteStars, wait);

  Object.assign(D, { doneProjects, keepStars, readDone });
})();
