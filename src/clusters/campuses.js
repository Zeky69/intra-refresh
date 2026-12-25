// Clusters : les campus qui ont un plan, et celui qu'on regardait la dernière fois.
(() => {
  const C = I42.clusters;
  if (!C) return;
  const { CAMPUSES } = I42.campuses;
  const { own, state, remember, recall } = C;
  const CAMPUS = "i42-clusters-campus"; // campus regardé, seulement sur cette page ; vide = le tien
  const NO_MAP = "i42-clusters-no-map"; // campus sans plan : { numéro: date }, retirés du choix pendant une semaine

  // Un lien vers une place (#k2r1p8) parle toujours de ton campus.
  if (own && location.hash.length < 2) {
    const saved = recall(CAMPUS);
    if (Object.hasOwn(CAMPUSES, saved ?? "")) state.choice = saved;
  }
  const rememberChoice = (id) => { if (own) remember(CAMPUS, id); };

  const withoutMap = () => {
    try {
      const known = Object.entries(JSON.parse(recall(NO_MAP)) ?? {});
      return Object.fromEntries(known.filter(([, at]) => Date.now() - at < 7 * 864e5));
    } catch { return {}; }
  };
  const rememberNoMap = (id) => remember(NO_MAP, JSON.stringify({ ...withoutMap(), [id]: Date.now() }));

  Object.assign(C, { CAMPUSES, rememberChoice, withoutMap, rememberNoMap });
})();
