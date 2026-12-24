// Pose les réglages (thème, accent) sur <html>. Tout le design est dans intra.css.
(() => {
  // Mêmes valeurs par défaut que dans popup.js.
  const DEFAULTS = { on: true, theme: "dark", accent: "auto", radius: 14, density: "1", track: true, calendar: true, skills: true, look: "", shade: "", tunes: {}, seeOthers: true };
  const LOOKS = globalThis.I42_LOOKS;
  const TUNES = globalThis.I42_TUNES;
  const CACHE = "intra-refresh";
  const root = document.documentElement;
  const systemDark = matchMedia("(prefers-color-scheme: dark)");

  // Copie locale : lue avant le premier affichage, pour éviter un flash de l'ancien design.
  let state = { ...DEFAULTS, coalition: "", timeline: null, timelines: {}, tried: 0, failed: false };
  try { Object.assign(state, JSON.parse(localStorage.getItem(CACHE) || "{}")); } catch {}

  // Profil de quelqu'un qui partage son style : ses réglages remplacent les tiens à l'écran, le temps de la visite. Rien n'est enregistré.
  let aside = null; // tes réglages, mis de côté
  let guest = null;
  function overlay() {
    aside = Object.fromEntries(Object.keys(guest).map((key) => [key, state[key]]));
    Object.assign(state, guest);
  }
  function dressAs(skin) {
    if (aside) Object.assign(state, aside);
    aside = null;
    guest = skin;
    if (guest) overlay();
    apply();
    scan();
    dispatchEvent(new Event("resize"));
  }

  // L'apparence par défaut, pour les personnes qui n'ont pas partagé de style.
  const SKIN = Object.fromEntries(["look", "shade", "theme", "accent", "radius", "density", "tunes"].map((key) => [key, DEFAULTS[key]]));
  const plainSkin = () => { const own = aside ?? state; return Object.keys(SKIN).every((key) => (key === "tunes" ? !Object.keys(own.tunes?.base ?? {}).length : own[key] === SKIN[key])); };
  let theirs = null; // couleur de coalition de la personne affichée, lue dans sa bannière

  // Réglages posés sur le style porté : des mots dans data-i42-tune, et trois valeurs libres.
  function tuneOf(look) {
    const tune = (state.on && state.tunes?.[look || "base"]) || {};
    const words = TUNES.flatMap(({ key }) => (typeof tune[key] === "string" && tune[key] ? [`${key}-${tune[key]}`] : []));
    const round = Boolean(look) && Number.isFinite(tune.r);
    if (round) words.push("r");
    const tint = tune.tint > 0 && !LOOKS[look]?.seeded;
    if (tint) words.push("tint");
    return { words, radius: round ? tune.r : null, tint: tint ? tune.tint : 0, hue: tint ? tune.hue ?? "" : "" };
  }
  const setVar = (name, value) => { if (value) root.style.setProperty(name, value); else root.style.removeProperty(name); };

  function apply() {
    // Un style du site (styles.css) a sa version sombre ou claire à lui ; le thème habituel revient avec le style d'origine.
    const look = state.on && LOOKS[state.look]?.shade ? state.look : "";
    const wanted = look ? state.shade || LOOKS[look].shade : state.theme;
    const theme = wanted === "system" ? (systemDark.matches ? "dark" : "light") : wanted;
    const tune = tuneOf(look);
    // « base » : le style d'origine, quand il est réglé. Les règles communes de styles.css lui donnent alors la même apparence.
    const worn = look || (tune.words.length ? "base" : "");
    if (worn) root.dataset.i42Look = worn; else delete root.dataset.i42Look;
    if (tune.words.length) root.dataset.i42Tune = tune.words.join(" "); else delete root.dataset.i42Tune;
    setVar("--t-tint", tune.tint ? `${tune.tint}%` : "");
    setVar("--t-hue", tune.hue);
    root.classList.toggle("i42", state.on);
    root.classList.toggle("i42-light", state.on && theme === "light");
    root.classList.toggle("i42-gray", state.on && theme === "gray");
    root.classList.toggle("i42-no-logtime", !state.calendar);
    root.classList.toggle("i42-no-skills", !state.skills);
    setVar("--i-radius", look ? tune.radius !== null && `${tune.radius}px` : `${state.radius}px`);
    root.style.setProperty("--i-d", state.density);
    const accent = state.accent === "auto" ? (guest ? theirs ?? state.coalition : state.coalition) : state.accent;
    if (accent) root.style.setProperty("--i-seed", accent);
    else root.style.removeProperty("--i-seed");
    try { localStorage.setItem(CACHE, JSON.stringify({ ...state, ...aside, timeline: null, timelines: {}, failed: false })); } catch {}
  }

  apply();

  chrome.storage.sync.get(DEFAULTS, (saved) => {
    chrome.storage.local.get({ coalition: "", timeline: null, timelines: {}, tried: 0 }, (local) => {
      Object.assign(state, saved, { timeline: local.timeline, timelines: local.timelines, tried: local.tried, failed: false }, local.coalition ? { coalition: local.coalition } : {});
      if (guest) overlay();
      apply();
      renderTrack(true);
      refreshTrack();
    });
  });

  chrome.storage.onChanged.addListener((changes) => {
    for (const key in changes) if (key in state) (aside && key in aside ? aside : state)[key] = changes[key].newValue ?? DEFAULTS[key] ?? "";
    const mine = onMyProfile();
    if (mine ? changes.timeline?.newValue : changes.timelines?.newValue?.[otherLogin()]) setTimeout(closeFrame, 3000); // laisse le temps au compteur d'arriver
    if (Object.keys(changes).every((key) => ["tried", "eventDates", "eventTitles", "friendInfos", "friends", "friendsCard", "photo", "campus", "stars", "doneProjects", "account", "friendInfos", "boardNotes", "publicProfiles"].includes(key))) return;
    apply();
    if (["on", "track", "timeline", "timelines"].some((key) => key in changes)) renderTrack(true);
    renderLogtime();
    refreshTrack();
    renderSkills();
    // Les graphiques du site recalculent leur taille sur cet événement.
    if (["on", "calendar", "skills", "density", "look", "shade"].some((key) => key in changes)) dispatchEvent(new Event("resize"));
  });

  systemDark.addEventListener("change", apply);
  // Contour du clavier : visible avec Tab ou les flèches, retiré dès qu'on clique.
  addEventListener("keydown", (e) => { if (/^(Tab|Arrow|Home|End|F6)/.test(e.key) && !e.target.closest?.("input, textarea") || e.key === "Tab") root.classList.add("i42-keys"); }, true);
  addEventListener("pointerdown", () => root.classList.remove("i42-keys"), true);
  document.addEventListener("visibilitychange", () => refreshTrack()); // profil ouvert dans un onglet en arrière-plan

  const myLogin = () => document.querySelector(".main-navbar-user-nav .dropdown > a > span")?.textContent.trim() ?? "";

  // Vrai seulement sur ta page d'accueil et ton propre profil.
  function onMyProfile() {
    if (location.hostname !== "profile.intra.42.fr") return false;
    if (location.pathname === "/") return true;
    const me = myLogin();
    return Boolean(me) && location.pathname.replace(/\/$/, "") === `/users/${me}`;
  }

  // Login de la personne affichée, si c'est quelqu'un d'autre et que le site lui donne une date de milestone.
  function otherLogin() {
    if (location.hostname !== "profile.intra.42.fr" || !myLogin() || onMyProfile()) return "";
    const login = location.pathname.match(/^\/users\/([\w-]+)\/?$/)?.[1] ?? "";
    return login && [goalDate("milestone"), goalDate("eta")].some((date) => parseDate(date) !== null) ? login : "";
  }

  // La frise à montrer : la tienne, ou celle de la personne affichée.
  const shownTimeline = () => (onMyProfile() ? state.timeline : state.timelines[otherLogin()] ?? null);

  const bannerColor = () => [...document.querySelectorAll(".profile-banner .coalition-span")].map((e) => e.style.color).find(Boolean);
  function readCoalition() {
    if (guest && !onMyProfile()) {
      const color = bannerColor() ?? (document.readyState === "loading" ? null : ""); // sans coalition : la couleur de départ
      if (color !== null && color !== theirs) { theirs = color; apply(); }
    }
    if (!onMyProfile()) return;
    // Ton campus : choisi d'avance dans le graphique des notes des projets (project.js).
    const campus = document.querySelector(".profile-infos-item .icon-location")?.parentElement.textContent.trim() ?? "";
    if (campus && campus.length < 40) chrome.storage.local.get({ campus: "" }, (local) => { if (local.campus !== campus) chrome.storage.local.set({ campus }); });
    const color = bannerColor();
    if (!color || color === state.coalition) return;
    state.coalition = color;
    chrome.storage.local.set({ coalition: color });
    apply();
  }

  // Menu de gauche : un accès direct aux clusters, juste sous « Projects ».
  const CLUSTERS = "https://meta.intra.42.fr/clusters";
  function addClusters() {
    const menu = document.querySelector(".main-left-navbar");
    const before = menu?.querySelector('a[href^="https://projects.intra.42.fr"]') ?? menu?.querySelector('a[href^="https://meta.intra.42.fr"]');
    if (!before || menu.querySelector(`a[href="${CLUSTERS}"]`)) return;
    const here = location.hostname === "meta.intra.42.fr" && /\/clusters\/?$/.test(location.pathname);
    // Même icône que « Clusters » dans le menu de la page Meta.
    const link = el("a", here ? "active" : "inactive", [el("span", "iconf-map-location", ""), " ", el("span", "visible-overlay", " Clusters ")]);
    link.href = CLUSTERS;
    before.closest("li").after(el("li", "i42-nav", [link]));
  }

  // Poste occupé : mis en valeur. Absent, le site affiche « - », que le CSS masque.
  function readPlace() {
    for (const box of document.querySelectorAll(".profile-banner .location")) {
      box.classList.toggle("i42-here", /[a-z0-9]/i.test(box.querySelector(".user-poste-infos")?.textContent ?? ""));
    }
    readSince();
  }

  // Depuis quand la personne est connectée : lu une fois dans la liste publique des clusters, affiché à côté du poste.
  let begin; // undefined : pas demandé ; null : en attente ; "" : inconnu ; sinon la date
  function sinceText() {
    const minutes = Math.max(0, Math.floor((Date.now() - Date.parse(begin)) / 6e4));
    if (minutes < 60) return `${minutes} min`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
    const days = Math.floor(minutes / 1440);
    return `${days} day${days === 1 ? "" : "s"}`;
  }
  function readSince() {
    if (location.hostname !== "profile.intra.42.fr") return;
    const boxes = [...document.querySelectorAll(".profile-banner .location.i42-here")];
    if (!boxes.length) return;
    if (begin === undefined && state.on) {
      const login = location.pathname === "/" ? myLogin() : location.pathname.match(/^\/users\/([\w-]+)\/?$/)?.[1];
      if (!login) return;
      begin = null;
      const seat = boxes[0].querySelector(".user-poste-infos").textContent.trim();
      fetch(`${CLUSTERS}.json`, { credentials: "include", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(15000) })
        .then((response) => (response.ok ? response.json() : []))
        .then((list) => {
          const mine = list.filter((p) => p.login === login && !p.end_at);
          const found = (mine.find((p) => p.host === seat) ?? mine[0])?.begin_at;
          begin = Number.isNaN(Date.parse(found)) ? "" : found;
        })
        .catch(() => { begin = ""; })
        .then(readSince);
      setInterval(readSince, 6e4);
    }
    for (const box of boxes) {
      const status = box.querySelector(".user-poste-status");
      if (status) status.dataset.i42Since = begin ? sinceText() : "";
      box.classList.toggle("i42-asking", begin === null);
    }
  }

  // Partagé avec friends.js, views.js et board.js (même monde isolé, invisible pour la page).
  const readStats = (stats) => Object.fromEntries(Object.entries(stats).map(([day, time]) => { const [h, m] = String(time).split(":").map(Number); return [day, h * 60 + m || 0]; }));
  const shared = globalThis.I42 = {
    state, skills: null, logtime: null, readStats,
    // Essaie un style sans l'enregistrer (« Customize »).
    wear: (change) => { Object.assign(state, change); apply(); scan(); dispatchEvent(new Event("resize")); },
    myLogin, onMyProfile, dressAs, SKIN, plainSkin,
    el: (...args) => el(...args),
    hours: (minutes) => hours(minutes),
    dayKey: (date) => dayKey(date),
    level: (text) => parseLevel(text),
    levelToXp: (level) => levelToXp(level),
    track: () => { const t = shownTimeline(); return t && state.track ? trackInfo(t) : null; },
  };

  // ---------- Calendrier logtime ----------
  // Mêmes données que celui du site (4 derniers mois). S'il y a un souci, le calendrier d'origine reste affiché.
  const hours = (minutes) => `${Math.floor(minutes / 60)}h${String(Math.round(minutes) % 60).padStart(2, "0")}`;
  const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  function renderLogtime() {
    const source = document.querySelector("#user-locations[data-url]");
    const card = source?.closest(".container-inner-item");
    if (!card || !state.on || !state.calendar || card.dataset.i42Logtime) return;
    card.dataset.i42Logtime = "1";
    const today = new Date();
    const cells = new Map(); // date -> case
    const months = [3, 2, 1, 0].map((back) => {
      const first = new Date(today.getFullYear(), today.getMonth() - back, 1);
      const total = el("span", "", "0h00");
      const grid = el("div", "i42-days", "");
      const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      for (let n = 1; n <= last; n++) {
        const date = new Date(first.getFullYear(), first.getMonth(), n);
        const column = ((date.getDay() + 6) % 7) + 1; // lundi en premier
        const cell = el("span", `${column < 4 ? "left" : column > 4 ? "right" : ""}${date > today ? " next" : ""}${dayKey(date) === dayKey(today) ? " today" : ""}`, String(n));
        if (n === 1) cell.style.gridColumnStart = column;
        cells.set(dayKey(date), { cell, date, minutes: 0 });
        grid.append(cell);
      }
      const node = el("div", "i42-month", [el("div", "", [el("strong", "", first.toLocaleDateString("en-US", { month: "short" })), total]), grid]);
      return { node, total, first };
    });
    const view = el("div", "i42-logtime i42-asking", [
      el("strong", "i42-log-head", "Logtime"),
      el("div", "i42-log-months", months.map((m) => m.node)),
    ]);
    card.append(view);

    fetch(`${source.dataset.url}.json`, { credentials: "include", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(20000) })
      .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
      .then((stats) => {
        shared.logtime = readStats(stats);
        for (const [key, time] of Object.entries(stats)) {
          const day = cells.get(key);
          const [h, m] = String(time).split(":").map(Number);
          if (day && h + m >= 0) day.minutes = h * 60 + m;
        }
        const sum = (test) => [...cells.values()].reduce((total, day) => total + (test(day.date) ? day.minutes : 0), 0);
        for (const { cell, date, minutes } of cells.values()) {
          cell.dataset.tip = `${date.toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "short" })}: ${minutes ? hours(minutes) : "no logtime"}`;
          if (!minutes) continue;
          cell.style.setProperty("--i-hours", Math.min(1, 0.06 + minutes / 1440).toFixed(3)); // même échelle que le site : pleine couleur à 24 h
          cell.classList.add("on");
        }
        for (const { total, first } of months) total.textContent = hours(sum((d) => d.getMonth() === first.getMonth()));
        view.classList.remove("i42-asking");
      })
      .catch(() => view.remove());
  }

  // ---------- Accueil : chaque bloc reçoit un nom, la disposition est dans intra.css ----------
  const BLOCKS = { Agenda: "agenda", Evaluations: "evals", Logtime: "logtime", Expertises: "expertises", Projects: "projects", Skills: "skills", "Last achievements": "wins" };
  function nameBlocks() {
    if (location.pathname !== "/") return;
    for (const block of document.querySelectorAll('.container-fullsize > .row > [class*="col-"]:not([data-i42-block])')) {
      const title = block.querySelector(".profile-title")?.firstChild?.textContent.trim();
      const name = BLOCKS[title] ?? (block.querySelector("#user-locations") ? "logtime" : block.querySelector("#skill-chart") ? "skills" : "");
      if (name) block.dataset.i42Block = name;
    }
  }

  // Le site coupe les titres longs de l'agenda (« ... »). Le texte complet est lu une fois sur la page de l'événement, puis gardé.
  let titles = null;
  const compactExams = (text) => {
    const exams = [...new Set(text.replace(/^For /, "").split(/,|\band\b/).map((exam) => exam.trim().replace(/\.$/, "")).filter(Boolean))];
    const ranks = exams.map((exam) => exam.match(/^Exam Rank (\d+)$/)?.[1]);
    return `For ${ranks.every(Boolean) ? `Exam Rank ${ranks.join(", ")}` : exams.join(", ")}`;
  };
  async function readTitle(url) {
    const response = await fetch(url, { credentials: "same-origin", signal: AbortSignal.timeout(10000) });
    if (!response.ok) return "";
    const page = new DOMParser().parseFromString(await response.text(), "text/html");
    const exams = [...page.querySelectorAll(".notification-text")].map((p) => p.textContent.match(/following exams\s*:\s*([\s\S]+)/)?.[1]).find(Boolean);
    return url.startsWith("/exams/") ? (exams ? compactExams(exams) : "") : page.querySelector(".head h4")?.textContent.trim().replace(/\s+/g, " ") ?? "";
  }
  async function fullTitles() {
    if (!state.on || location.pathname !== "/") return;
    const cut = [...document.querySelectorAll('[data-i42-block="agenda"] .event-item:not([data-i42])')].filter((item) => {
      item.dataset.i42 = "";
      return /(\.\.\.|…)$/.test(item.querySelector(".event-subname")?.textContent.trim() ?? "");
    });
    if (!cut.length) return;
    titles ??= (await chrome.storage.local.get({ eventTitles: {} })).eventTitles;
    await Promise.all(cut.map(async (item) => {
      const url = item.querySelector(".event-button")?.dataset.url ?? "";
      if (!/^\/(events|exams)\/\d+$/.test(url)) return;
      const text = titles[url] || (await readTitle(url).catch(() => ""));
      if (!text) return;
      titles[url] = text;
      item.querySelector(".event-subname").textContent = url.startsWith("/exams/") ? compactExams(text) : text;
    }));
    chrome.storage.local.set({ eventTitles: Object.fromEntries(Object.entries(titles).slice(-60)) });
  }

  // ---------- Barre du haut : recherche et notifications ----------
  function readSearch() {
    const input = document.querySelector('.main-navbar-search .search-input[placeholder="search..."]');
    if (input && state.on) input.placeholder = "Search a login or a project";
  }

  // Une notification par ligne : quand (ou une icône), quoi, où. Le texte d'origine reste dans la page si l'extension est coupée.
  let events = null; // id -> { at, end, place }, lu une fois sur la page de l'événement puis gardé
  const shortDate = (date) => date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  function renderNotifications() {
    const box = document.querySelector(".notifications-container");
    if (!box || !state.on) return;
    for (const item of box.querySelectorAll(".menu-drop-item:not([data-i42])")) {
      item.dataset.i42 = "";
      const content = item.querySelector(".menu-drop-content");
      const text = content?.querySelector(".menu-drop-text")?.textContent.trim().replace(/\s+/g, " ");
      if (!text || item.querySelector(".menu-drop-actions, .menu-drop-progress, .menu-drop-image")) continue; // boutons, images : on ne touche pas
      const kind = content.querySelector(".menu-drop-title")?.textContent.trim() ?? "";
      const event = text.match(/^Event (.+) is now available on your campus\.?$/)?.[1];
      const project = text.match(/^Project "(.+)" is now available/)?.[1];
      const id = event && item.querySelector("a")?.href.match(/\/events\/(\d+)/)?.[1];
      const sent = new Date(content.querySelector("[data-short-date]")?.dataset.shortDate ?? NaN);
      const hoursAgo = (Date.now() - sent) / 36e5;
      const age = Number.isNaN(hoursAgo) ? "" : hoursAgo < 1 ? "now" : hoursAgo < 24 ? `${Math.floor(hoursAgo)} h` : hoursAgo < 168 ? `${Math.floor(hoursAgo / 24)} d` : shortDate(sent);
      const tile = el("div", "i42-notif-tile", [el("span", event ? "iconf-calendar-1" : project ? "icon-network-2-1" : "iconf-bell", "")]);
      const sub = el("span", "", event || project ? kind : text);
      const view = el("div", "i42-notif", [tile, el("div", "i42-notif-text", [el("strong", "", event ?? project ?? kind), sub]), el("time", "", age)]);
      if (id) Object.assign(view.dataset, { event: id });
      content.after(view);
      item.classList.add("i42-notif-item");
    }
    if (box.classList.contains("open")) readEvents(box);
  }

  function showEvent(view, event) {
    delete view.dataset.event;
    view.classList.remove("i42-asking");
    if (!event?.at) return;
    const at = new Date(event.at);
    const ended = event.end < Date.now();
    view.querySelector(".i42-notif-tile").replaceChildren(el("strong", "", String(at.getDate())), el("span", "", at.toLocaleDateString("en-GB", { month: "short" })));
    const hour = at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    view.querySelector(".i42-notif-text span").textContent = ended ? "Ended" : [`${at.toLocaleDateString("en-GB", { weekday: "short" })} ${hour}`, event.place].filter(Boolean).join(", ");
    view.classList.toggle("ended", ended);
  }

  let reading = false;
  async function readEvents(box) {
    if (reading) return;
    const waiting = [...box.querySelectorAll(".i42-notif[data-event]")];
    if (!waiting.length) return;
    reading = true;
    events ??= (await chrome.storage.local.get({ eventDates: {} })).eventDates;
    for (const [id, event] of Object.entries(events)) if (event.end > Date.now() && Date.now() - event.seen > 864e5) delete events[id];
    const missing = waiting.filter((view) => {
      const known = events[view.dataset.event];
      if (known) showEvent(view, known);
      return !known;
    });
    // La page de l'événement ne se lit que depuis profile.intra.42.fr ; ailleurs, on montre ce qui est déjà connu.
    if (location.hostname !== "profile.intra.42.fr") missing.splice(0).forEach((view) => showEvent(view, null));
    missing.forEach((view) => view.classList.add("i42-asking"));
    const next = async () => {
      for (let view; (view = missing.shift()); ) {
        const id = view.dataset.event;
        const event = await readEvent(id).catch(() => null);
        if (event) events[id] = event;
        showEvent(view, event);
      }
    };
    const asked = missing.length;
    await Promise.all([next(), next(), next(), next()]);
    if (asked) chrome.storage.local.set({ eventDates: Object.fromEntries(Object.entries(events).sort((a, b) => b[0] - a[0]).slice(0, 60)) });
    reading = false;
    if (box.querySelector(".i42-notif[data-event]")) readEvents(box);
  }
  async function readEvent(id) {
    const response = await fetch(`/events/${id}`, { credentials: "same-origin", signal: AbortSignal.timeout(10000) });
    if (!response.ok) return null;
    const details = new DOMParser().parseFromString(await response.text(), "text/html").querySelector("aside.details");
    const parts = [...(details?.querySelectorAll("span") ?? [])];
    const start = parts.find((part) => part.dataset.longDate)?.dataset.longDate.match(/^(\S+) (\S+) ([+-]\d\d):?(\d\d)$/);
    if (!start) return null;
    const at = Date.parse(`${start[1]}T${start[2]}${start[3]}:${start[4]}`);
    const length = parts.map((part) => part.textContent.trim().match(/^(?:environ |about )?(\d+|une?|an?|one) (minute|heure|hour|jour|day)s?$/)).find(Boolean);
    const unit = { minute: 6e4, heure: 36e5, hour: 36e5, jour: 864e5, day: 864e5 }[length?.[2]] ?? 36e5;
    const place = (details.querySelector(".event-location")?.textContent ?? "").replace(/[\p{Extended_Pictographic}\uFE0F]/gu, "").trim().replace(/\s+/g, " ").split(/ [–-] |, /)[0];
    return { at, end: at + (length ? Number(length[1]) || 1 : 2) * unit, place, seen: Date.now() };
  }

  // XP totale pour atteindre chaque niveau du cursus 42 (n° 21), table publique de l'API 42.
  const LEVELS = [0, 462, 2688, 5885, 11777, 29217, 46255, 63559, 74340, 85483, 95000, 105630, 124446, 145782, 169932, 197316, 228354, 263508, 303366, 348516, 399672, 457632, 523320, 597786, 682164, 777756, 886074, 1008798, 1147902, 1305486, 1484070];
  const levelToXp = (level) => {
    const n = Math.floor(level);
    return LEVELS[n + 1] === undefined ? LEVELS.at(-1) : LEVELS[n] + (LEVELS[n + 1] - LEVELS[n]) * (level - n);
  };
  const number = (n) => Math.round(n).toLocaleString("en-US");

  const parseLevel = (text) => {
    const [, level, part] = text.match(/(\d+)\D+(\d{1,3})\s*%/) ?? [];
    return level ? Number(level) + Math.min(100, Number(part)) / 100 : null;
  };

  // Niveau : « level 7 - 42% » est redessiné. Texte inattendu : la barre d'origine reste.
  function renderLevel() {
    for (const source of document.querySelectorAll(".profile-banner .on-progress")) {
      const raw = source.textContent.trim();
      const bar = source.closest(".progress") ?? source.parentElement;
      const old = bar.querySelector(".i42-level");
      if (old?.dataset.raw === raw) continue;
      old?.remove();
      const level = parseLevel(raw);
      if (level === null) continue;
      const base = Math.floor(level + 1e-6);
      const part = Math.round((level - base) * 100);
      const known = bar.closest('a[href$="/cursus_id/21"]') && LEVELS[base + 1];
      // L'intra n'affiche que le pourcentage entier : l'XP restante est donc arrondie à la centaine.
      const left = known ? `${number(Math.round((LEVELS[base + 1] - levelToXp(level)) / 100) * 100)} XP to level ${base + 1}` : `${100 - part}% to level ${base + 1}`;
      const node = el("div", "i42-level", [
        el("p", "", [el("span", "", "Level"), el("strong", "", level.toFixed(2)), el("span", "i42-left", left)]),
        el("div", "i42-line", [el("i", "")]),
      ]);
      node.style.setProperty("--i-part", `${part}%`);
      for (const [key, value] of Object.entries({ role: "progressbar", "aria-valuenow": part, "aria-valuemin": 0, "aria-valuemax": 100, "aria-label": `Level ${base}` })) node.setAttribute(key, value);
      node.dataset.raw = raw;
      bar.append(node);
    }
  }

  // Frise des milestones, reprise de la V3 (voir v3.js).
  function el(tag, className, content) {
    const node = document.createElement(tag);
    node.className = className;
    if (typeof content === "string") node.textContent = content;
    else if (content) node.append(...content);
    return node;
  }

  function buildRing(percent, value, unit, label) {
    const svg = (tag, attributes) => {
      const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const key in attributes) node.setAttribute(key, attributes[key]);
      return node;
    };
    const circle = { cx: 60, cy: 60, r: 54, pathLength: 100 };
    const part = Math.max(0, Math.min(100, percent));
    const drawing = svg("svg", { viewBox: "0 0 120 120", "aria-hidden": "true" });
    drawing.append(svg("circle", circle));
    if (part > 0) drawing.append(svg("circle", { ...circle, class: "on", "stroke-dasharray": `${part} 100` }));
    const node = el("div", "i42-ring", [drawing, el("strong", "", value), el("span", "", unit)]);
    node.setAttribute("role", "img");
    node.setAttribute("aria-label", label);
    node.title = label;
    return node;
  }

  const DAY = 864e5;
  const today = () => new Date().setHours(0, 0, 0, 0);
  const showDate = (time) => new Date(time).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  // « 14/01/2027 » vers une date locale.
  function parseDate(text) {
    const [, d, m, y] = text?.match(/(\d{2})\/(\d{2})\/(\d{4})/) ?? [];
    return y ? new Date(y, m - 1, d).getTime() : null;
  }

  const goalDate = (kind) => document.querySelector(`#milestones-tab .${kind} .end-goal`)?.textContent;

  // Pendant le chargement : la même carte avec des données factices masquées, donc exactement la même taille.
  function buildWait() {
    const steps = [2, 7, 18, 17, 6, 39, 11].map((w, i) => ({ label: `M.${i}`, w, done: false }));
    const months = Array.from({ length: 16 }, () => ({ label: "Jan", w: 6 }));
    const card = buildTrack({ eta: "01/01/2027", pace: onMyProfile() ? "15" : "", elapsed: 0, total: 22, steps, months, now: 0, at: Date.now() });
    card.classList.add("i42-wait");
    for (const node of card.querySelectorAll("[title], [role]")) for (const name of ["title", "role", "aria-label"]) node.removeAttribute(name);
    for (const child of card.children) child.setAttribute("aria-hidden", "true");
    card.setAttribute("role", "status");
    card.setAttribute("aria-label", "Loading milestones");
    return card;
  }

  // Tout ce que montre la frise, calculé une fois : sert aussi aux autres styles de la carte (views.js).
  function trackInfo(t) {
    // Entre deux relevés, on avance le repère jour par jour.
    const days = Math.max(0, Math.floor((Date.now() - t.at) / DAY));
    const month = t.months.map((m) => m.w).sort((a, b) => b - a)[0] || 6;
    const now = Math.min(100, t.now + (days * month) / 30.4);
    const at = t.steps.findIndex((s) => !s.done);
    // La deadline vient de la bannière du site ; à défaut, du compteur de la V3 (écoulé / total du milestone en cours).
    const due = parseDate(goalDate("milestone"))
      ?? (t.total ? new Date(t.at).setHours(0, 0, 0, 0) + (t.total - t.elapsed) * DAY : null);
    const left = due === null ? null : Math.round((due - today()) / DAY);
    const sum = t.steps.reduce((n, s) => n + s.w, 0);
    let start = 0;
    const steps = t.steps.map((s, i) => {
      const width = (s.w / sum) * 100;
      const spent = Math.max(0, Math.min(100, ((now - start) / width) * 100));
      start += width;
      return { n: s.label.match(/\d+/)?.[0] ?? String(i), width, done: s.done, current: i === at, spent: i === at ? spent : 0 };
    });
    return {
      at, due, left, late: left !== null && left < 0, steps, months: t.months, pace: t.pace, eta: parseDate(t.eta),
      done: t.steps.filter((s) => s.done).length,
      part: at < 0 ? 100 : t.total && left !== null ? Math.max(0, Math.min(100, 100 - (left / t.total) * 100)) : steps[at].spent,
    };
  }

  function buildTrack(t) {
    if (!t && !state.failed) return buildWait();
    if (!t) {
      const link = el("a", "i42-sync", "Open intra v3");
      link.href = v3Page();
      link.target = "_blank";
      return el("section", "i42-track i42-track-empty", [
        el("p", "", "Milestones could not be loaded. Check that you are signed in to the v3 intra."), link,
      ]);
    }
    const { at, done, due, left, late, steps: list, months: monthList } = trackInfo(t);

    const dial = at < 0 ? buildRing(100, `${done}/${t.steps.length}`, "milestones", "Every milestone is validated")
      : left === null ? null
      : buildRing(t.total ? 100 - (left / t.total) * 100 : 0, String(Math.abs(left)), late ? `day${left === -1 ? "" : "s"} late` : `day${left === 1 ? "" : "s"} left`,
        late ? `Deadline passed ${plural(-left, "day")} ago` : `${plural(left, "day")} left before the milestone deadline`);
    if (late && at >= 0) dial.classList.add("late");

    const eta = parseDate(t.eta);
    const facts = [["Common Core ETA", eta && showDate(eta)], ["Pace", t.pace], ["Validated", `${done} of ${t.steps.length}`]]
      .filter(([, value]) => value)
      .map(([label, value]) => el("div", "", [el("span", "", label), el("strong", "", value)]));

    const steps = list.map((s) => {
      const node = el("div", `i42-step${s.done ? " done" : s.current ? " current" : ""}`, [el("b", "", `M${s.n}`), el("i", "")]);
      node.style.width = `${s.width}%`;
      node.style.setProperty("--i-spent", `${s.spent}%`);
      node.title = `Milestone ${s.n}: ${s.done ? "validated" : s.current ? "in progress" : "to do"}`;
      return node;
    });
    const months = monthList.map((m) => {
      const node = el("span", "", m.w < 3 ? "" : m.label);
      node.style.flexGrow = m.w;
      return node;
    });
    return el("section", `i42-track${dial ? " i42-dialed" : ""}`, [
      ...(dial ? [dial] : []),
      el("div", "i42-track-head", [
        el("div", "", [
          el("div", "i42-title", at < 0 ? "Common Core completed" : `Milestone ${list[at].n}`),
          ...(at >= 0 && due !== null ? [el("p", "i42-sub", `${late ? "Was due" : "Due"} ${new Date(due).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}`)] : []),
        ]),
        el("div", "i42-facts", facts),
      ]),
      el("div", "i42-scroll", [el("div", "i42-chart", [el("div", "i42-steps", steps), el("div", "i42-months", months)])]),
    ]);
  }

  // ---------- Skills : des barres triées à la place du radar ----------
  // Le site répond [{ id, name, lvl: 6, percent: 54 }], soit 6.54. Tout autre couple nom / niveau est accepté, sinon le radar reste.
  function parseSkills(data) {
    const num = (v) => (typeof v === "number" || (typeof v === "string" && v.trim() !== "") ? Number(v) : NaN);
    const pair = (item) => {
      if (!item || typeof item !== "object") return null;
      const values = Array.isArray(item) ? item : Object.entries(item).filter(([key]) => !/(^|_)id$/.test(key)).map(([, v]) => v);
      const name = item.name ?? item.label ?? values.find((v) => typeof v === "string" && Number.isNaN(num(v)));
      const level = item.lvl !== undefined ? num(item.lvl) + (num(item.percent) || 0) / 100 : num(item.level ?? item.value ?? item.y ?? values.find((v) => !Number.isNaN(num(v))));
      return typeof name === "string" && Number.isFinite(level) ? [name, level] : null;
    };
    if (!data || typeof data !== "object") return [];
    if (Array.isArray(data)) return data.map(pair).filter(Boolean);
    if (Array.isArray(data.categories)) {
      const values = data.data ?? data.values ?? data.series?.[0]?.data ?? [];
      return data.categories.map((name, i) => pair([name, values[i]?.y ?? values[i]])).filter(Boolean);
    }
    for (const value of Object.values(data)) {
      const found = parseSkills(value);
      if (found.length) return found;
    }
    return Object.entries(data).map(pair).filter(Boolean);
  }

  let skillsKey = "";
  async function renderSkills() {
    const chart = document.querySelector("#skill-chart");
    const home = location.pathname === "/";
    const login = home ? myLogin() : location.pathname.match(/^\/users\/([^/]+)\/?$/)?.[1];
    // Le réglage « Skills » du popup masque la section du profil ; celle de l'accueil reste toujours affichée.
    if (!chart || !login || !state.on || (!home && !state.skills)) return;
    const cursus = document.querySelector(".profile-banner .cursus-user-select")?.value || "42cursus";
    const key = `${login} ${cursus}`;
    if (skillsKey === key) return;
    skillsKey = key;
    shared.skills = null;
    let skills = [];
    try {
      const answer = await fetch(`/users/${encodeURIComponent(login)}/skills?cursus=${encodeURIComponent(cursus)}`, { credentials: "same-origin", headers: { Accept: "application/json" } });
      if (answer.ok) skills = parseSkills(await answer.json()).filter(([, level]) => level > 0).sort((a, b) => b[1] - a[1]);
    } catch {} // réponse illisible : le radar d'origine reste
    if (skillsKey !== key) return; // le cursus a changé entre-temps
    chart.parentElement.querySelector(".i42-skills")?.remove();
    if (!skills.length) return;
    shared.skills = skills;
    const top = skills[0][1];
    chart.after(el("ol", "i42-skills", skills.map(([name, level]) => {
      const bar = el("i", "");
      bar.style.width = `${(level / top) * 100}%`;
      return el("li", "", [el("span", "", name), el("div", "", [bar]), el("b", "", level.toFixed(2))]);
    })));
  }

  // Relit la V3 dans un cadre invisible, avec ta session : v3.js y capte la frise, puis le cadre est retiré.
  const REFRESH = 6 * 36e5; // au plus toutes les 6 h…
  const RETRY = 10 * 6e4; // …et, pour ta frise, jamais deux essais en moins de 10 min
  const v3Page = () => `https://profile-v3.intra.42.fr/${onMyProfile() ? "" : `users/${otherLogin()}`}`;
  let frame = null;
  let triedOther = false; // profil de quelqu'un d'autre : un seul essai par ouverture de page
  function closeFrame() { frame?.remove(); frame = null; }
  function refreshTrack() {
    if (!ready || frame || !state.on || !state.track || document.hidden) return;
    const mine = onMyProfile();
    if (!mine && !otherLogin()) return;
    const t = shownTimeline();
    const eta = goalDate("eta")?.trim();
    const moved = t && /^\d/.test(eta || "") && eta !== t.eta; // l'ETA du profil a changé : frise périmée
    if (t && !moved && Date.now() - t.at < REFRESH) return;
    if (mine ? Date.now() - state.tried < RETRY : triedOther) return;
    if (mine) {
      state.tried = Date.now();
      chrome.storage.local.set({ tried: state.tried });
    } else triedOther = true;
    frame = document.createElement("iframe");
    frame.src = v3Page();
    frame.tabIndex = -1;
    frame.setAttribute("aria-hidden", "true");
    frame.style.cssText = "position:fixed;left:-3000px;top:0;width:1440px;height:900px;border:0;opacity:0;pointer-events:none";
    document.documentElement.append(frame);
    setTimeout(() => {
      if (!frame) return;
      closeFrame();
      if (!shownTimeline()) { state.failed = true; renderTrack(true); }
    }, 30000);
  }

  let ready = false;
  function renderTrack(force) {
    if (force) ready = true;
    const old = document.querySelector(".i42-track");
    if (old && !force) return;
    const banner = document.querySelector(".container-item.profile-item");
    old?.remove();
    if (!banner || !state.on || !state.track || !(onMyProfile() || otherLogin())) return;
    const card = buildTrack(shownTimeline());
    if (old?.matches(".i42-wait") && !card.matches(".i42-wait")) card.classList.add("i42-in");
    banner.after(card);
  }

  // Formulaire de feedback : des boutons de 0 à 4 pilotent les curseurs d'origine, qui restent les champs envoyés.
  // L'extension ne valide jamais le formulaire à ta place.
  // Il est dans ta langue : il t'aide à noter, il ne fait pas partie de la page.
  let feedback = null;
  chrome.storage.sync.get({ lang: "" }, ({ lang }) => {
    const { TEXTS, pick } = globalThis.I42_LANGS;
    feedback = TEXTS[pick(lang, chrome.i18n.getUILanguage())];
    scan();
  });
  function enhanceFeedback() {
    const form = document.querySelector("#feedback_form:not([data-i42])");
    if (!form || !feedback) return;
    const WORDS = feedback.words;
    form.dataset.i42 = "";
    const ranges = [...form.querySelectorAll('input[type="range"]')];
    const pips = ranges.map(() => el("i", ""));
    const message = el("span", "");
    const status = el("p", "i42-rated", [el("span", "i42-pips", pips), message]);
    status.setAttribute("role", "status");
    const rated = new Set();
    const count = () => {
      const left = ranges.length - rated.size;
      message.textContent = left ? feedback.rated(rated.size, ranges.length) : feedback.complete;
      pips.forEach((pip, i) => pip.classList.toggle("on", rated.has(ranges[i])));
      status.classList.toggle("complete", !left);
    };
    for (const range of ranges) {
      const question = range.parentElement.querySelector(".help-block");
      const [, main, hint] = question?.textContent.match(/^\s*([^(]+?)\s*(\(.*\))?\s*$/) ?? [];
      if (hint) question.replaceChildren(`${main} `, el("span", "i42-hint", hint));
      const buttons = [];
      const min = Number(range.min) || 0;
      const total = Number(range.max) - min + 1;
      const word = (i) => (total === WORDS.length ? WORDS[i] : i === 0 ? WORDS[0] : i === total - 1 ? WORDS.at(-1) : "");
      const steps = Math.min(6, total - 1);
      const bars = Array.from({ length: steps }, (_, i) => {
        const bar = el("i", "");
        bar.style.setProperty("--i-k", steps > 1 ? i / (steps - 1) : 1);
        return bar;
      });
      const verdict = el("span", "", feedback.rate);
      const group = el("div", "i42-rate");
      for (let n = min; n <= Number(range.max); n++) {
        const button = el("button", "", String(n));
        button.type = "button"; // surtout pas "submit"
        button.setAttribute("aria-label", [n, word(n - min)].filter(Boolean).join(", "));
        button.setAttribute("aria-pressed", "false");
        button.addEventListener("click", () => {
          range.value = n;
          range.dispatchEvent(new Event("input", { bubbles: true }));
          range.dispatchEvent(new Event("change", { bubbles: true }));
          buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
          bars.forEach((bar, i) => bar.classList.toggle("on", i < Math.round(((n - min) / (total - 1)) * bars.length)));
          verdict.textContent = word(n - min) || String(n);
          group.classList.add("set");
          rated.add(range);
          count();
        });
        buttons.push(button);
      }
      const shown = el("div", "i42-verdict", [el("span", "i42-bars", bars), verdict]);
      shown.setAttribute("aria-hidden", "true");
      group.append(shown, el("div", "i42-cells", buttons));
      group.setAttribute("role", "group");
      group.setAttribute("aria-label", main || feedback.mark);
      (question || range).after(group);
    }
    if (ranges.length) { count(); form.querySelector('[type="submit"]')?.before(status); }
  }

  let queued = false;
  const scan = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; nameBlocks(); fullTitles(); addClusters(); readCoalition(); readPlace(); readSearch(); renderNotifications(); renderLogtime(); renderLevel(); enhanceFeedback(); renderTrack(); refreshTrack(); renderSkills(); });
  };
  new MutationObserver(scan).observe(root, { childList: true, subtree: true });
  scan();
})();
