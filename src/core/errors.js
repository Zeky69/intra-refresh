// Journal des erreurs de l'extension : les 5 dernières, gardées dans ce navigateur (chrome.storage.local, « errors »).
// Rien n'est envoyé. « Signaler un problème », dans le popup, les montre et propose de les joindre.
// Premier script de chaque page, et premier import du fond et du popup : il n'attend aucun autre fichier. Il ne fait rien tant que
// tout va bien : deux écouteurs, et aucune lecture.
(() => {
  const I42 = (globalThis.I42 ??= {});
  if (I42.errors) return; // profil v3 : deux blocs de scripts sur la même page
  const KEEP = 5;
  const PER_PAGE = 5; // une erreur qui se répète ne doit pas écrire sans fin

  // ---------- Quelle page ? ----------
  // Un genre de page, jamais son adresse : elle peut contenir un login.
  function pageType({ protocol = "", hostname = "", pathname = "", hash = "" } = {}) {
    if (/-extension:$/.test(protocol)) return "extension";
    const path = pathname.replace(/\/+$/, "") || "/";
    const site = hostname.match(/^([\w-]+)\.intra\.42\.fr$/)?.[1];
    if (site === "profile") return path === "/" ? "home" : /^\/users\/[^/]+$/.test(path) ? "profile" : path === "/slots" ? "slots" : /^\/blocs\/[^/]+\/(coalitions|scores)(\/|$)/.test(path) ? "coalitions" : "intra";
    if (site === "projects") {
      if (path === "/projects/graph") return "graph";
      // Notre liste de projets est posée sur l'accueil du site (« /#projects ») : deux pages différentes à la même adresse.
      if (path === "/projects/list" || (path === "/" && hash === "#projects")) return "list";
      if (path === "/" || path === "/projects") return "projects";
      return /^\/projects\/[^/]+$/.test(path) ? "project" : "intra";
    }
    if (site === "meta") return /^(\/campus\/[^/]+)?\/clusters$/.test(path) ? "clusters" : path.startsWith("/articles") ? "articles" : "intra";
    if (site) return { shop: "shop", elearning: "elearning", "profile-v3": "v3", companies: "companies" }[site] ?? "intra";
    return /^(42intra\.codeky\.fr|localhost)$/.test(hostname) ? "site" : "other";
  }

  // ---------- Nettoyage ----------
  // Retire les adresses, ce qui suit « users/ », les logins connus et les morceaux de page que le navigateur cite dans ses messages.
  function scrub(message, logins = []) {
    let text = String(message)
      .replace(/\b[a-z][\w+.-]*:\/\/[^\s"'`)\]]+/gi, "[address]")
      .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[address]")
      .replace(/users\/[^\s"'`)\]]*/gi, "users/[…]")
      .replace(/"([^"]*)"|`([^`]*)`/g, (all, a, b) => (/^[\w$.]{1,40}$/.test(a ?? b) ? all : "[…]"));
    for (const login of logins) {
      if (typeof login !== "string" || !/^[\w-]{2,40}$/.test(login)) continue;
      text = text.replace(new RegExp(`(?<![\\w-])${login}(?![\\w-])`, "gi"), "[login]");
    }
    return text.replace(/\s+/g, " ").trim().slice(0, 200);
  }
  // null si l'erreur ne vient pas de nos fichiers. root : l'adresse interne de l'extension.
  function describe(error, root) {
    const stack = String(error?.stack ?? "");
    const at = root ? stack.indexOf(root) : -1;
    if (at < 0) return null;
    const place = stack.slice(at + root.length).match(/^\/?([\w./-]+(?::\d+)?)/)?.[1] ?? "";
    return { message: `${error.name ?? "Error"}: ${error.message ?? ""}`, place };
  }
  // La plus récente d'abord. La même erreur au même endroit ne compte qu'une fois.
  const merge = (list, entry) => [
    entry, ...(Array.isArray(list) ? list : []).filter((old) => old?.message !== entry.message || old?.place !== entry.place),
  ].slice(0, KEEP);

  // Les pages que l'extension redessine, donc celles qu'on peut garder d'origine. « intra » : toutes les autres.
  const PAGES = ["home", "profile", "v3", "clusters", "graph", "projects", "list", "project", "slots", "coalitions", "articles", "shop", "elearning", "companies", "intra"];
  Object.assign(I42, { errors: { pageType, PAGES, scrub, describe, merge } });
  const runtime = globalThis.chrome?.runtime;
  if (!runtime?.id) return; // tests

  // ---------- Écoute ----------
  const root = runtime.getURL("");
  const page = globalThis.document ? pageType(location) : "background";
  const seen = new Set();
  let line = Promise.resolve();

  async function known() {
    const near = await chrome.storage.local.get({ friendInfos: {}, account: null, publicProfiles: null, marks: null, doneProjects: null });
    const { friends } = await chrome.storage.sync.get({ friends: [] });
    const here = [
      globalThis.document?.querySelector(".main-navbar-user-nav .dropdown > a > span, .App .dropdown > span")?.textContent.trim(),
      globalThis.location?.pathname.match(/^\/users\/([\w-]+)/)?.[1],
    ];
    return [
      ...here, near.account?.login, near.doneProjects?.login, ...(Array.isArray(friends) ? friends : []),
      ...Object.keys(near.friendInfos ?? {}), ...Object.keys(near.publicProfiles?.list ?? {}), ...(near.marks?.list ?? []),
    ];
  }
  function note(error) {
    const found = describe(error, root);
    // Extension mise à jour ou retirée pendant que la page est ouverte : ses anciens scripts échouent, ce n'est pas un bug.
    if (!found || seen.size >= PER_PAGE || !runtime.id || /context invalidated/i.test(found.message)) return;
    const key = `${found.message} ${found.place}`;
    if (seen.has(key)) return;
    seen.add(key);
    line = line.then(async () => {
      const message = scrub(found.message, await known());
      const { errors } = await chrome.storage.local.get({ errors: [] });
      const entry = { message, place: found.place, version: runtime.getManifest().version, page, at: Date.now() };
      await chrome.storage.local.set({ errors: merge(errors, entry) });
    }).catch(() => {}); // une erreur d'ici ne doit pas revenir ici
  }
  globalThis.addEventListener("error", (event) => note(event.error));
  globalThis.addEventListener("unhandledrejection", (event) => note(event.reason));

  // Le popup demande le genre de la page ouverte : il n'a pas le droit de lire son adresse.
  if (globalThis.document && page !== "extension" && globalThis.top === globalThis) {
    runtime.onMessage.addListener((message, sender, reply) => { if (message === "page") reply(pageType(location)); });
  }
})();
