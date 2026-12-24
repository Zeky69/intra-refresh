// Amis : qui est connecté, où et depuis quand, ou depuis combien de temps la personne est partie.
// La liste reste dans le navigateur. Données lues : la liste publique des clusters et le logtime par jour.
(() => {
  const CLUSTERS = "https://meta.intra.42.fr/clusters";
  const STATS = (login) => `https://translate.intra.42.fr/users/${encodeURIComponent(login)}/locations_stats.json`;
  const MINUTE = 6e4;
  const GAP = 10 * MINUTE; // au-delà, on n'a pas vu la personne partir : son heure de départ est inconnue
  const STALE = 30 * MINUTE;

  let on = true;
  let shown = true;
  let friends = null; // null tant que la liste n'est pas lue
  let infos = {}; // login -> { photo, online, host, begin, at, left, day, minutes, dayAt }
  let failed = false;
  let fresh = false; // vrai après la première réponse
  let answered = 0;

  const el = (tag, className, content) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof content === "string") node.textContent = content;
    else if (content) node.append(...content);
    return node;
  };
  const json = async (url) => {
    const response = await fetch(url, { credentials: "include", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`${url} ${response.status}`);
    return response.json();
  };
  const me = () => document.querySelector(".main-navbar-user-nav .dropdown > a > span")?.textContent.trim() ?? "";
  const saveInfos = () => chrome.storage.local.set({ friendInfos: Object.fromEntries(Object.entries(infos).filter(([login]) => friends.includes(login))) });

  // ---------- Textes ----------
  function duration(ms) {
    const minutes = Math.max(0, Math.floor(ms / MINUTE));
    if (minutes < 60) return `${minutes} min`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
    const days = Math.floor(minutes / 1440);
    return `${days} day${days === 1 ? "" : "s"}`;
  }
  const midnight = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
  function offline(info) {
    if (info.left) return `Offline for ${duration(Date.now() - info.left)}`;
    if (info.day === "") return "Offline for over 3 months";
    if (!info.day) return "Offline";
    const [y, m, d] = info.day.split("-").map(Number);
    const days = Math.round((midnight(new Date()) - new Date(y, m - 1, d)) / 864e5);
    return days <= 0 ? "Offline, here earlier today" : days === 1 ? "Offline since yesterday" : `Offline for ${days} days`;
  }
  // Les connectés d'abord, puis les derniers partis.
  const lastSeen = (info) => info.left || (info.day ? Date.parse(info.day) : 0);
  const order = (a, b) => {
    const [x, y] = [infos[a] ?? {}, infos[b] ?? {}];
    return Number(Boolean(y.online)) - Number(Boolean(x.online)) || (x.online ? Date.parse(x.begin) - Date.parse(y.begin) : lastSeen(y) - lastSeen(x)) || a.localeCompare(b);
  };

  // ---------- Données ----------
  let busy = false;
  async function refresh() {
    if (busy || !friends?.length || !on || document.hidden) return;
    busy = true;
    try {
      const list = await json(`${CLUSTERS}.json`);
      const now = Date.now();
      const online = new Map();
      for (const p of list) if (!p.end_at && !(online.get(p.login)?.begin_at > p.begin_at)) online.set(p.login, p);
      for (const login of friends) {
        const info = (infos[login] ??= {});
        const p = online.get(login);
        if (p) Object.assign(info, { online: true, host: p.host, begin: p.begin_at, at: now, left: 0, dayAt: 0, photo: p.cdn_uri || info.photo });
        else if (info.online) Object.assign(info, { online: false, left: now - info.at < GAP ? now : 0, dayAt: 0 });
      }
      const waiting = friends.filter((login) => !infos[login].online && !(now - infos[login].dayAt < STALE));
      const next = async () => { for (let login; (login = waiting.shift()); ) await readDay(login).catch(() => {}); };
      await Promise.all([next(), next(), next(), next()]);
      failed = false;
      fresh = true;
      answered = Date.now();
      saveInfos();
    } catch { failed = Date.now() - answered > 5 * MINUTE; } // un raté isolé ne change rien à l'écran
    busy = false;
    draw();
  }

  // Dernier jour de présence. Si du logtime s'est ajouté depuis le départ observé, la personne est revenue entre-temps : ce départ ne vaut plus.
  async function readDay(login) {
    const stats = await json(STATS(login));
    const info = infos[login];
    if (!info) return;
    const minutes = (key) => { const [h, m] = String(stats[key]).split(":").map(Number); return h * 60 + m || 0; };
    const day = Object.keys(stats).sort().reverse().find((key) => minutes(key) > 0) ?? "";
    const total = day ? minutes(day) : 0;
    if (info.left && info.dayAt && (day !== info.day || total > info.minutes + 2)) info.left = 0;
    Object.assign(info, { day, minutes: total, dayAt: Date.now() });
  }

  // Renvoie vrai si la personne est ajoutée.
  async function add(login) {
    try {
      const user = await json(`/users/${encodeURIComponent(login)}?ams=true`);
      infos[login] = { photo: user.image?.versions?.small ?? "" };
    } catch { return false; }
    friends = [...friends, login];
    saveInfos();
    chrome.storage.sync.set({ friends });
    draw();
    refresh();
    return true;
  }
  function remove(login) {
    friends = friends.filter((name) => name !== login);
    delete infos[login];
    chrome.storage.sync.set({ friends });
    saveInfos();
    draw();
  }

  // ---------- Carte de l'accueil ----------
  let card = null;
  const rows = new Map();

  function buildCard() {
    const count = el("span", "", "");
    const list = el("ul");
    const empty = el("p", "i42-friends-empty", "Open someone's profile and click “Add friend” to see them here.");
    const node = el("section", "i42-friends", [el("div", "i42-friends-head", [el("strong", "", "Friends"), count]), list, empty]);
    return { node, count, list, empty };
  }

  function buildRow(login) {
    const photo = el("span", "i42-friend-photo", login.slice(0, 2));
    const name = el("a", "i42-friend-name", login);
    name.href = `/users/${encodeURIComponent(login)}`;
    const state = el("span", "i42-friend-state");
    const cross = el("button", "i42-friend-remove", "×");
    cross.type = "button";
    cross.title = "Remove";
    cross.setAttribute("aria-label", `Remove ${login} from your friends`);
    cross.addEventListener("click", () => remove(login));
    return { node: el("li", "", [photo, el("div", "", [name, state]), cross]), photo, state };
  }

  function drawRow(login) {
    const row = rows.get(login) ?? buildRow(login);
    rows.set(login, row);
    const info = infos[login] ?? {};
    if (info.photo && row.src !== info.photo) {
      row.src = info.photo;
      const image = new Image();
      image.alt = "";
      image.onload = () => row.photo.replaceChildren(image); // les initiales restent si la photo manque
      image.src = info.photo;
    }
    const known = fresh && !failed;
    row.node.classList.toggle("online", known && Boolean(info.online));
    row.node.classList.toggle("i42-asking", !fresh && !failed);
    const text = known ? (info.online ? `${info.host} ${duration(Date.now() - Date.parse(info.begin))}` : offline(info)) : fresh || failed ? "Status unknown" : "Checking";
    if (row.text === text) return row.node;
    row.text = text;
    if (known && info.online) {
      const seat = el("a", "", info.host);
      seat.href = `${CLUSTERS}#${encodeURIComponent(info.host)}`;
      seat.title = "Show on the map";
      row.state.replaceChildren(seat, ` ${duration(Date.now() - Date.parse(info.begin))}`);
    } else row.state.textContent = text;
    return row.node;
  }

  function draw() {
    drawButton();
    const grid = location.pathname === "/" && document.querySelector(".container-fullsize > .row");
    if (!grid || !shown || !on || !friends) { card?.node.remove(); return; }
    card ??= buildCard();
    if (!card.node.isConnected) grid.prepend(card.node);
    for (const login of rows.keys()) if (!friends.includes(login)) { rows.get(login).node.remove(); rows.delete(login); }
    const nodes = [...friends].sort(order).map(drawRow);
    if (nodes.some((node, i) => card.list.children[i] !== node)) card.list.replaceChildren(...nodes);
    const online = friends.filter((login) => infos[login]?.online).length;
    const count = !friends.length ? "" : failed ? "The intra didn't answer" : fresh ? `${online} online` : "";
    if (card.count.textContent !== count) card.count.textContent = count;
    card.list.hidden = !friends.length;
    card.empty.hidden = Boolean(friends.length);
  }

  // ---------- Bouton sur le profil des autres ----------
  function drawButton() {
    const login = location.pathname.match(/^\/users\/([\w-]+)\/?$/)?.[1];
    const actions = document.querySelector(".profile-banner .button-actions");
    if (!login || !actions || !friends || !me() || login === me()) return;
    let button = actions.querySelector(".i42-befriend");
    if (!button) {
      button = el("button", "i42-befriend");
      button.type = "button";
      button.addEventListener("click", async () => {
        if (friends.includes(login)) return remove(login);
        button.disabled = true;
        const added = await add(login);
        button.disabled = false;
        if (!added) button.textContent = "Try again";
      });
      actions.prepend(button);
    }
    const text = friends.includes(login) ? "Remove friend" : "Add friend";
    if (button.dataset.state !== text) button.textContent = button.dataset.state = text;
  }

  // Pour les autres styles de la carte (views.js).
  globalThis.I42.friends = () => friends && [...friends].sort(order).map((login) => {
    const info = infos[login] ?? {};
    const known = fresh && !failed;
    const online = known && Boolean(info.online);
    return { login, photo: info.photo ?? "", online, host: online ? info.host : "", since: online ? duration(Date.now() - Date.parse(info.begin)) : "", text: known ? (online ? "" : offline(info)) : fresh || failed ? "Status unknown" : "Checking" };
  });

  // ---------- Démarrage ----------
  chrome.storage.sync.get({ on: true, friendsCard: true, friends: [] }, (saved) => {
    chrome.storage.local.get({ friendInfos: {} }, (local) => {
      on = saved.on;
      shown = saved.friendsCard;
      friends = saved.friends;
      infos = local.friendInfos;
      draw();
      refresh();
    });
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync" || !friends) return;
    if (changes.on) on = changes.on.newValue ?? true;
    if (changes.friendsCard) shown = changes.friendsCard.newValue ?? true;
    const list = changes.friends?.newValue;
    const changed = list && list.join() !== friends.join(); // ajout ou retrait dans un autre onglet
    if (changed) friends = list;
    draw();
    if (changed || changes.on) refresh();
  });
  document.addEventListener("visibilitychange", refresh);
  setInterval(() => { if (location.pathname === "/") refresh(); }, MINUTE);

  let queued = false;
  new MutationObserver(() => {
    if (queued || !friends) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; draw(); });
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
