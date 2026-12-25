// Liste des projets : lecture et mémoire. La page d'origine met 8 s à répondre pour 20 projets ;
// celle-ci prend les données du Holy Graph : tous les projets du cursus en une seule lecture, gardés en mémoire pour la fois d'après.
(() => {
  const L = I42.projectList;
  const CACHE = "i42-projects";
  const INDEX = "projectIndex"; // version courte, lue par la recherche rapide depuis toutes les pages

  const state = {
    store: { login: "", campus: "", cursus: [], lists: {}, picked: "", sort: "state" },
    past: {}, // adresse du projet -> { stars, tries, at }
  };
  try { state.store = { ...state.store, ...JSON.parse(localStorage.getItem(CACHE)) }; } catch {}
  const save = () => { try { localStorage.setItem(CACHE, JSON.stringify(state.store)); } catch {} };
  const read = (url) => fetch(url, { credentials: "same-origin" }).then((r) => (r.ok ? r : Promise.reject(r.status)));

  // Le cursus et le campus de la personne sont écrits dans la page du Holy Graph.
  async function readCursus() {
    const page = new DOMParser().parseFromString(await (await read("/projects/graph")).text(), "text/html");
    const campus = page.querySelector("#graph_campus")?.value ?? "";
    const options = [...page.querySelectorAll("#graph_cursus option")].filter((o) => /^\d+$/.test(o.value));
    if (!/^\d+$/.test(campus) || !options.length) throw 0;
    const { store } = state;
    store.campus = campus;
    store.cursus = options.map((o) => [o.value, o.textContent.trim()]);
    if (!store.cursus.some(([id]) => id === store.picked)) {
      store.picked = (options.find((o) => o.hasAttribute("selected")) ?? options[0]).value;
    }
  }

  function project(p) {
    const duration = p.duration ?? "";
    return {
      name: String(p.name).trim(),
      slug: String(p.slug),
      state: p.state,
      mark: p.final_mark ?? null,
      xp: Number(p.difficulty) || 0,
      time: /[1-9]/.test(duration) || /^(an? |half)/.test(duration) ? p.duration : "",
      kind: p.kind,
      rules: p.rules || "",
    };
  }

  const running = new Map();
  const failed = new Set();
  const fresh = new Set(); // cursus déjà relus depuis l'ouverture de la page
  function load(id) {
    if (!running.has(id)) running.set(id, (async () => {
      if (!state.store.campus || !state.store.cursus.length) await readCursus();
      const cursus = id || state.store.picked;
      const list = await (await read(`/project_data.json?cursus_id=${cursus}&campus_id=${state.store.campus}`)).json();
      if (!Array.isArray(list)) throw 0;
      state.store.lists[cursus] = list.filter((p) => p && p.name && p.slug).map(project);
      fresh.add(cursus);
      failed.clear();
      save();
      saveIndex();
    })().catch(() => { failed.add(id || state.store.picked); }).finally(() => { running.delete(id); L.draw(); }));
    return running.get(id);
  }

  // Un échec ici ne doit pas faire croire que la liste n'a pas été lue.
  function saveIndex() {
    try {
      const list = L.shorten(Object.values(state.store.lists));
      chrome.storage.local.get({ [INDEX]: null }, (saved) => {
        if (!L.sameIndex(saved?.[INDEX]?.list, list)) chrome.storage.local.set({ [INDEX]: { at: Date.now(), list } });
      });
    } catch {}
  }

  // Autre compte sur ce navigateur : on ne garde pas ses projets.
  function setLogin(login) {
    if (!login || state.store.login === login) return;
    if (state.store.login) {
      state.store = { ...state.store, campus: "", cursus: [], lists: {}, picked: "" };
      try { chrome.storage.local.remove(INDEX); } catch {}
    }
    state.store.login = login;
  }

  // Étoiles et essais : lus sur le profil par les cartes, rangés par adresse de projet.
  chrome.storage.local.get({ stars: {}, doneProjects: null }, ({ stars, doneProjects }) => {
    for (const { id, href, stars: own, tries, at } of doneProjects?.list ?? []) {
      const slug = decodeURIComponent(href.match(/\/projects\/([^/]+)/)?.[1] ?? "");
      if (slug) state.past[slug] = { stars: Math.max(own ?? 0, stars[id] ?? 0), tries: tries ?? [], at };
    }
    L.redraw();
  });

  Object.assign(L, { state, save, load, failed, fresh, setLogin });
})();
