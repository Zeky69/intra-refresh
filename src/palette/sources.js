// Recherche rapide : ce qu'on peut ouvrir. Tout vient du navigateur (réglages, amis, projets déjà vus), sauf les personnes (people.js).
(() => {
  const { palette: P } = I42;
  const PROFILE = "https://profile.intra.42.fr";
  const PROJECTS = "https://projects.intra.42.fr";
  const META = "https://meta.intra.42.fr";
  const RECENT = 5;
  const STALE = 30 * 6e4; // au-delà, la place d'un ami n'est plus sûre
  const STATES = { in_progress: "In progress", available: "Available", fail: "Failed", done: "Done", unavailable: "Locked" };

  const userUrl = (login) => `${PROFILE}/users/${encodeURIComponent(login)}`;
  const isWeb = (url) => { try { return /^https?:$/.test(new URL(url).protocol); } catch { return false; } };

  // ---------- Pages ----------
  function pages(me) {
    const page = (id, name, url, icon, words = []) => ({ id: `page:${id}`, kind: "page", name, url, icon, words });
    return [
      page("home", "Home", `${PROFILE}/`, "home", ["dashboard"]),
      ...(me ? [page("me", "My profile", userUrl(me), "user", [me])] : []),
      page("projects", "Projects", `${PROJECTS}/#projects`, "list"),
      page("graph", "Holy Graph", `${PROJECTS}/projects/graph`, "graph", ["galaxy"]),
      page("slots", "Slots", `${PROFILE}/slots`, "clock", ["evaluations", "corrections"]),
      page("clusters", "Clusters", `${META}/clusters`, "map", ["map", "seats"]),
      page("events", "Events", `${PROFILE}/events`, "calendar", ["agenda", "calendar", "exams"]),
      ...(me ? [page("feedbacks", "Feedback logs", `${PROJECTS}/users/${encodeURIComponent(me)}/feedbacks`, "chat", ["evaluations"])] : []),
      page("notifications", "Notifications", `${PROFILE}/notifications`, "bell"),
      page("elearning", "E-learning", "https://elearning.intra.42.fr/", "video", ["videos"]),
      page("shop", "Shop", "https://shop.intra.42.fr/", "bag", ["wallet"]),
      page("faq", "Articles and FAQ", `${META}/articles`, "book", ["meta", "help"]),
      page("edit", "Edit my profile", `${PROFILE}/users/me/edit`, "pencil", ["settings"]),
      page("v3", "Intra v3", "https://profile-v3.intra.42.fr/", "open"),
    ];
  }

  // ---------- Projets ----------
  const slugOf = (href) => { try { return decodeURIComponent(String(href).match(/\/projects\/([^/?#]+)/)?.[1] ?? ""); } catch { return ""; } };
  // La liste complète est écrite par la page des projets ; avant sa première visite, on n'a que les projets terminés.
  function projects({ projectIndex, doneProjects }) {
    const full = Array.isArray(projectIndex?.list) && projectIndex.list.length > 0;
    const list = full ? projectIndex.list
      : (doneProjects?.list ?? []).map((p) => ({ slug: slugOf(p.href), name: p.name, state: p.good ? "done" : "fail", mark: p.mark }));
    const seen = new Map(); // le même projet peut exister dans deux cursus : une seule ligne, celle en cours d'abord
    for (const p of list) {
      if (!p?.slug || !p.name || (seen.has(p.slug) && p.state !== "in_progress")) continue;
      const mark = Number.isFinite(p.mark) ? p.mark : null;
      seen.set(p.slug, {
        id: `project:${p.slug}`, kind: "project", name: String(p.name), url: `${PROJECTS}/projects/${encodeURIComponent(p.slug)}`, icon: "project",
        running: p.state === "in_progress", side: STATES[p.state] ?? "Project", mark, tone: { done: "good", fail: "bad", in_progress: "on" }[p.state] ?? "",
      });
    }
    return { full, list: [...seen.values()] };
  }

  // ---------- Amis ----------
  function friends({ friends: logins, friendInfos }) {
    return (Array.isArray(logins) ? logins : []).filter((login) => typeof login === "string" && login).map((login) => {
      const info = friendInfos?.[login] ?? {};
      const host = info.online && info.host && Date.now() - info.at < STALE ? String(info.host) : "";
      return {
        id: `user:${login}`, kind: "friend", name: login, url: userUrl(login), icon: "user", photo: isWeb(info.photo) ? info.photo : "", side: "Friend",
        second: host ? { name: `Go to ${host}`, label: host, url: `${META}/clusters#${encodeURIComponent(host)}` } : null,
      };
    });
  }

  // ---------- Raccourcis de tes cartes « Shortcuts » ----------
  function shortcuts(saved, taken) {
    const seen = new Set(taken.map((item) => item.url.replace(/\/$/, "")));
    return ["board-home", "board-profile"].flatMap((key) => (Array.isArray(saved[key]) ? saved[key] : []))
      .flatMap((item) => (/^links(-|$)/.test(item?.id ?? "") && Array.isArray(item.o?.links) ? item.o.links : []))
      .flatMap(([name, url] = []) => {
        const key = String(url).replace(/\/$/, "");
        if (!isWeb(url) || seen.has(key)) return [];
        seen.add(key);
        const host = new URL(url).hostname.replace(/^www\./, "");
        return [{ id: `link:${url}`, kind: "shortcut", name: name || host, url, icon: "link", side: host, words: [host] }];
      });
  }

  // ---------- Actions ----------
  function actions(me, own) {
    // Pendant « Customize », le style et la page se règlent dans son propre panneau.
    if (document.documentElement.classList.contains("i42-editing")) return [];
    const mine = location.origin === PROFILE && Boolean(me) && location.pathname.replace(/\/$/, "") === `/users/${me}`;
    const here = mine || (location.origin === PROFILE && location.pathname === "/");
    const action = (id, name, icon, words, does) => ({ id: `action:${id}`, kind: "action", name, icon, words, side: "Action", ...does });
    return [
      action("customize", here ? "Customize this page" : "Customize my home page", "grid", ["cards", "layout"], { url: `${mine ? userUrl(me) : `${PROFILE}/`}#customize` }),
      action("looks", "Change the style", "drop", ["theme", "look", "colours", "colors"], { open: "looks" }),
      P.shadeAction(own, action),
    ].filter(Boolean);
  }

  // ---------- Lecture ----------
  const read = (area, defaults) => new Promise((resolve) => {
    // L'extension vient d'être mise à jour : son ancien script n'a plus accès au stockage. Les pages restent proposées.
    try { chrome.storage[area].get(defaults, (saved) => resolve(chrome.runtime.lastError ? defaults : saved)); } catch { resolve(defaults); }
  });
  async function load() {
    const [sync, local] = await Promise.all([
      read("sync", { friends: [], "board-home": null, "board-profile": null, look: "", shade: "", theme: "dark" }),
      read("local", { projectIndex: null, doneProjects: null, friendInfos: {}, paletteRecent: [] }),
    ]);
    const me = I42.myLogin() || local.doneProjects?.login || "";
    const places = pages(me);
    const work = projects(local);
    const own = { look: sync.look, shade: sync.shade, theme: sync.theme };
    return {
      me, own, pages: places, actions: actions(me, own), full: work.full,
      items: [...places, ...shortcuts(sync, places), ...friends({ ...sync, ...local }).filter((f) => f.name !== me), ...work.list],
      recent: (Array.isArray(local.paletteRecent) ? local.paletteRecent : []).filter((item) => item?.id && item.name),
    };
  }

  // Un choix récent garde de quoi être montré plus tard, même si la liste d'où il vient n'est plus là.
  function remember(item, recent) {
    if (item.kind === "search" || item.kind === "look") return;
    const { id, kind, name, url = "", icon } = item;
    const next = [{ id, kind, name, url, icon }, ...recent.filter((other) => other.id !== id)].slice(0, RECENT);
    try { chrome.storage.local.set({ paletteRecent: next }); } catch {}
  }

  // ---------- Listes affichées ----------
  // Sans texte : tes derniers choix, puis les pages et les actions.
  function start(data) {
    const all = new Map([...data.items, ...data.actions].map((item) => [item.id, item]));
    const recent = data.recent.flatMap((item) => all.get(item.id) ?? (isWeb(item.url) && item.kind !== "action" ? { ...item, side: item.kind === "project" ? "Project" : "Profile" } : []));
    const shown = new Set(recent.map((item) => item.id));
    const rest = (list) => list.filter((item) => !shown.has(item.id));
    return [["Recent", recent], ["Pages", rest(data.pages)], ["Actions", rest(data.actions).map((item) => ({ ...item, side: "" }))]].filter(([, list]) => list.length);
  }
  // Une personne proposée par le site. Un ami garde sa ligne d'ami, et toi, ta page.
  function person(data, { login, photo, name }) {
    if (login === data.me) return data.pages.find(({ id }) => id === "page:me");
    return data.items.find(({ id }) => id === `user:${login}`)
      ?? { id: `user:${login}`, kind: "person", name: login, url: userUrl(login), icon: "user", photo: isWeb(photo) ? photo : "", side: name };
  }
  // Avec un texte : les noms trouvés, les personnes, ce qui ressemble de loin, puis le profil de ce login et la recherche du site.
  // Toujours les mêmes groupes, même vides. Les personnes arrivent après les autres : la première ligne, choisie d'office, reste au-dessus d'elles.
  function results(data, text) {
    const typed = text.trim();
    const login = typed.toLowerCase();
    const found = P.rank([...data.items, ...data.actions], typed, data.recent.map((item) => item.id)).slice(0, 40);
    const far = found.findIndex((item) => !P.sure(item, typed));
    const top = far < 0 ? found.length : Math.max(1, far);
    const people = P.people.list(typed).map((one) => person(data, one)).filter((item) => !found.some(({ id }) => id === item.id));
    const known = login === data.me || [...found, ...people].some((item) => item.id === `user:${login}`);
    const more = [
      ...(P.isLogin(login) && !known ? [{ id: `user:${login}`, kind: "profile", name: `Open ${login}'s profile`, url: userUrl(login), icon: "user" }] : []),
      { id: "search", kind: "search", name: `Search “${typed}” on the intra`, url: `${PROFILE}/searches/search?query=${encodeURIComponent(typed)}`, icon: "search" },
      ...(data.full ? [] : [{ id: "page:projects", kind: "page", name: "Open the project list once to search every project", url: `${PROJECTS}/#projects`, icon: "list" }]),
    ];
    return [["", found.slice(0, top)], ["People", people], ["", found.slice(top)], ["", more]];
  }

  Object.assign(P, { load, remember, start, results, more: [] });
})();
