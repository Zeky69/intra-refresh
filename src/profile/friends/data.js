// Amis : qui est connecté, où et depuis quand, ou depuis combien de temps la personne est partie.
// La liste reste dans le navigateur. Données lues : la liste publique des clusters et le logtime par jour.
(() => {
  const I42 = globalThis.I42;
  const F = I42.friendList;
  const CLUSTERS = "https://meta.intra.42.fr/clusters";
  const STATS = (login) => `https://translate.intra.42.fr/users/${encodeURIComponent(login)}/locations_stats.json`;
  const MINUTE = 6e4;
  const GAP = 10 * MINUTE; // au-delà, on n'a pas vu la personne partir : son heure de départ est inconnue
  const STALE = 30 * MINUTE;

  const state = {
    on: true,
    shown: true, // réglage « Friends » du popup
    friends: null, // null tant que la liste n'est pas lue
    infos: {}, // login -> { photo, online, host, begin, at, left, day, minutes, dayAt }
    failed: false,
    fresh: false, // vrai après la première réponse
  };

  const json = async (url) => {
    const response = await fetch(url, {
      credentials: "include", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`${url} ${response.status}`);
    return response.json();
  };
  function saveInfos() {
    const ours = Object.entries(state.infos).filter(([login]) => state.friends.includes(login));
    chrome.storage.local.set({ friendInfos: Object.fromEntries(ours) });
  }

  let busy = false;
  let answered = 0;
  async function refresh() {
    if (busy || !state.friends?.length || !state.on || document.hidden) return;
    busy = true;
    try {
      const list = await json(`${CLUSTERS}.json`);
      const now = Date.now();
      const online = new Map();
      for (const p of list) if (!p.end_at && !(online.get(p.login)?.begin_at > p.begin_at)) online.set(p.login, p);
      for (const login of state.friends) {
        const info = (state.infos[login] ??= {});
        const p = online.get(login);
        if (p) {
          const photo = p.cdn_uri || info.photo;
          Object.assign(info, { online: true, host: p.host, begin: p.begin_at, at: now, left: 0, dayAt: 0, photo });
        } else if (info.online) Object.assign(info, { online: false, left: now - info.at < GAP ? now : 0, dayAt: 0 });
      }
      const { infos } = state;
      const waiting = state.friends.filter((login) => !infos[login].online && !(now - infos[login].dayAt < STALE));
      const next = async () => { for (let login; (login = waiting.shift()); ) await readDay(login).catch(() => {}); };
      await Promise.all([next(), next(), next(), next()]);
      state.failed = false;
      state.fresh = true;
      answered = Date.now();
      saveInfos();
    } catch { state.failed = Date.now() - answered > 5 * MINUTE; } // un raté isolé ne change rien à l'écran
    busy = false;
    F.draw();
  }

  // Dernier jour de présence. Si du logtime s'est ajouté depuis le départ observé,
  // la personne est revenue entre-temps : ce départ ne vaut plus.
  async function readDay(login) {
    const stats = await json(STATS(login));
    const info = state.infos[login];
    if (!info) return;
    const minutes = (key) => { const [h, m] = String(stats[key]).split(":").map(Number); return h * 60 + m || 0; };
    const day = Object.keys(stats).sort().reverse().find((key) => minutes(key) > 0) ?? "";
    const total = day ? minutes(day) : 0;
    if (info.left && info.dayAt && (day !== info.day || total > info.minutes + 2)) info.left = 0;
    Object.assign(info, { day, minutes: total, dayAt: Date.now() });
  }

  // Renvoie vrai si la personne est ajoutée.
  async function add(login) {
    const user = await I42.person.user(login);
    if (!user) return false;
    state.infos[login] = { photo: user.image?.versions?.small ?? "" };
    state.friends = [...state.friends, login];
    saveInfos();
    chrome.storage.sync.set({ friends: state.friends });
    F.draw();
    refresh();
    return true;
  }
  function remove(login) {
    state.friends = state.friends.filter((name) => name !== login);
    delete state.infos[login];
    chrome.storage.sync.set({ friends: state.friends });
    saveInfos();
    F.draw();
  }

  // Ce qui est affiché à côté d'un nom quand la personne n'est pas connectée, ou quand on ne sait pas.
  const known = () => state.fresh && !state.failed;
  const awayText = (info) => (known() ? F.offline(info) : state.fresh || state.failed ? "Status unknown" : "Checking");
  const sorted = () => [...state.friends].sort(F.order(state.infos));

  // Pour les autres styles de la carte (cards/site/friends.js).
  I42.friends = () => state.friends && sorted().map((login) => {
    const info = state.infos[login] ?? {};
    const online = known() && Boolean(info.online);
    return {
      login, photo: info.photo ?? "", online, host: online ? info.host : "",
      since: online ? F.since(info) : "", text: online ? "" : awayText(info),
    };
  });

  // Les amis montrés sur le profil de quelqu'un : qui est connecté, demandé une fois par page à la liste des clusters. Rien n'est enregistré.
  let seats = null;
  function theirs(logins) {
    if (!seats) {
      seats = new Map();
      json(`${CLUSTERS}.json`).then((list) => {
        for (const p of list) if (!p.end_at && !(seats.get(p.login)?.begin > p.begin_at)) seats.set(p.login, { photo: p.cdn_uri ?? "", host: p.host, begin: p.begin_at });
        I42.refresh?.();
      }).catch(() => {});
    }
    return logins.map((login) => {
      const seat = seats.get(login);
      return { login, photo: seat?.photo ?? "", online: Boolean(seat), host: seat?.host ?? "", since: seat ? F.since(seat) : "", text: seat ? "" : "Offline" };
    }).sort((a, b) => Number(b.online) - Number(a.online) || a.login.localeCompare(b.login));
  }

  Object.assign(F, { theirs, CLUSTERS, state, refresh, add, remove, known, awayText, sorted });
})();
