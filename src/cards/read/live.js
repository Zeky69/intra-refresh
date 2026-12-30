// Cartes : ce qui est demandé au site pour les nouvelles cartes (ton logtime, le monde dans les clusters).
(() => {
  const I42 = globalThis.I42;
  const D = I42.cardData;
  const ask = (url, wait) =>
    fetch(url, { credentials: "include", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(wait) });

  // Ton logtime par jour. null tant que la réponse n'est pas là.
  let mine = null;
  let lost = false; // le site n'a pas répondu : à ne pas confondre avec « aucune heure faite »
  // Sur le profil de quelqu'un qui montre son objectif : son logtime à lui, celui de la page.
  const guest = () => Boolean(I42.board?.state.guest);
  function logtimeOfMe() {
    if (guest()) return I42.logtime ?? null;
    if (I42.onMyProfile() && I42.logtime) return I42.logtime;
    const login = I42.myLogin();
    if (mine === null && login) {
      mine = undefined;
      ask(`https://translate.intra.42.fr/users/${encodeURIComponent(login)}/locations_stats.json`, 20000)
        .then((answer) => { lost = !answer.ok; return answer.ok ? answer.json() : {}; })
        .then((stats) => { mine = I42.readStats(stats); I42.refresh?.(); })
        .catch(() => { mine = {}; lost = true; I42.refresh?.(); });
    }
    return mine || null;
  }
  const logtimeLost = () => !guest() && lost && !(I42.onMyProfile() && I42.logtime);

  // Combien de personnes à chaque étage : [["k0", 14], …]. Redemandé toutes les deux minutes.
  let floors = null;
  let asked = 0;
  function readFloors() {
    if (Date.now() - asked > 12e4 && !document.hidden) {
      asked = Date.now();
      ask("https://meta.intra.42.fr/clusters.json", 15000)
        .then((answer) => (answer.ok ? answer.json() : Promise.reject(answer.status)))
        .then((list) => {
          const count = {};
          for (const { host, end_at: end } of list) {
            const floor = !end && String(host).match(/^([a-z]+\d+)(?=[a-z])/i)?.[1];
            if (floor) count[floor] = (count[floor] ?? 0) + 1;
          }
          floors = Object.entries(count).filter(([, n]) => n > 0).sort(([a], [b]) => a.localeCompare(b));
          I42.refresh?.();
        })
        .catch(() => { floors ??= []; I42.refresh?.(); });
    }
    return floors;
  }

  Object.assign(D, { logtimeOfMe, logtimeLost, readFloors });
})();
