// Clusters : qui est connecté, et le profil des personnes survolées.
(() => {
  const C = I42.clusters;
  if (!C) return;
  const { HOME, PROFILE, state, remember, recall } = C;
  const CACHE = "i42-clusters";

  const json = (url) => fetch(url, { credentials: "include", headers: { Accept: "application/json" } })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)));
  const listUrl = () => `${state.choice ? `/campus/${state.choice}/clusters` : HOME}.json`;

  function recallPeople() {
    state.people = null;
    try {
      const saved = JSON.parse(recall(CACHE));
      // affichage immédiat, corrigé dès la réponse
      if (saved?.url === listUrl() && Date.now() - saved.at < 5 * 6e4) state.people = saved.list;
    } catch {}
  }
  recallPeople();

  function load() {
    if (state.loading) return state.loading;
    const mine = state.turn;
    const url = listUrl();
    state.loading = json(url).then((list) => {
      if (mine !== state.turn) return;
      if (!Array.isArray(list)) throw 0;
      state.people = list.filter((p) => p && !p.end_at && p.login && p.host)
        .map(({ host, login, begin_at, cdn_uri, campus_id }) => ({ host, login, begin_at, cdn_uri, campus_id }));
      state.updated = Date.now();
      state.broken = false;
      remember(CACHE, JSON.stringify({ url, at: state.updated, list: state.people }));
    }).catch(() => { if (mine === state.turn) state.broken = true; }).finally(() => {
      if (mine !== state.turn) return;
      state.loading = null;
      C.showPeople();
    });
    return state.loading;
  }

  const users = new Map(); // login -> { user, goals, coalition }, demandé au premier survol
  function profile(login) {
    if (!users.has(login)) {
      const base = `${PROFILE}/users/${encodeURIComponent(login)}`;
      const quiet = (promise) => promise.catch(() => null);
      const all = Promise.all([
        quiet(json(`${base}?ams=true`)),
        quiet(json(`${base}/goals?cursus=42cursus`)),
        quiet(json(`${base}/coalitions?cursus=42cursus`)),
      ]).then(([user, goals, coalition]) => {
        if (!user) users.delete(login); // échec : on réessaiera au prochain survol
        return { user, goals, coalition: coalition?.coalitions_user };
      });
      users.set(login, all);
    }
    return users.get(login);
  }

  Object.assign(C, { recallPeople, load, profile });
})();
