// Carte « Shortcuts » : l'icône de chaque lien. Une page de 42 a son icône, prise chez 42 (intra/icons.js), sinon toutes auraient le même « 42 » ;
// un autre site a la sienne (favicon), et la lettre du nom quand il n'en a pas.
(() => {
  const I42 = (globalThis.I42 ??= {});

  // ---------- Les pages de 42 ----------
  // [sous-domaine, chemin, icône]. La première ligne qui convient gagne, donc le plus précis d'abord.
  const PAGES = [
    ["profile", /^\/slots/, "slots"], ["profile", /^\/(events|exams)/, "agenda"], ["profile", /\/achievements/, "trophy"], ["profile", /^\/blocs\//, "flag"],
    ["profile", /\/coalitions/, "flag"], ["profile", /\/edit$|^\/settings|v3_early_access/, "settings"], ["profile", /^\/notifications/, "bell"], ["profile", /correction_point_historics/, "list"],
    ["profile", /^\/($|users\/)/, "person"],
    ["projects", /^\/projects\/graph/, "graph"], ["projects", /feedbacks|scale_teams/, "chat"], ["projects", /^\//, "projects"],
    ["meta", /\/clusters/, "clusters"], ["meta", /^\/articles/, "book"], ["meta", /^\//, "compass"],
    ["shop", /^\//, "shop"], ["elearning", /^\//, "video"], ["companies", /^\//, "case"], ["translate", /^\//, "chat"], ["signin", /^\//, "person"],
  ];
  // Rend le nom de l'icône, ou « » si l'adresse n'est pas une page de 42.
  function pageOf42(address) {
    const { hostname, pathname } = new URL(address);
    if (hostname === "stackoverflowteams.com" && /^\/c\/42/.test(pathname)) return "chat";
    if (!/(^|\.)(42\.fr|42mulhouse\.fr)$/.test(hostname)) return "";
    const site = hostname.match(/^([\w-]+)\.intra\.42\.fr$/)?.[1].replace(/-v3$/, "");
    return PAGES.find(([name, path]) => name === site && path.test(pathname))?.[2] ?? "page";
  }
  I42.siteIcons = { pageOf42 };
  if (!I42.kit) return; // tests

  const { h } = I42.kit;

  // ---------- Les autres sites ----------
  // Sur tes pages, demandée au site lui-même, aux adresses habituelles, sans passer par un autre service. En attendant, et s'il n'en a pas : la lettre.
  // Beaucoup de sites récents (Next.js) la mettent dans « /icon.svg ». L'adresse écrite dans leur page, elle, ne peut pas se lire d'ici.
  const PLACES = ["/favicon.ico", "/icon.svg", "/favicon.svg", "/icon.png", "/apple-touch-icon.png", "/favicon.png", "/apple-icon.png"];
  const known = new Map(); // site -> adresse de l'icône ; "" : aucune ; promesse : en route
  const tries = (url) => new Promise((done) => {
    const picture = Object.assign(new Image(), { referrerPolicy: "no-referrer" });
    picture.onload = () => done(picture.naturalWidth > 1);
    picture.onerror = () => done(false);
    picture.src = url;
  });
  async function find(origin) {
    for (const place of PLACES) if (await tries(origin + place)) return origin + place;
    return "";
  }
  function iconOf(url) {
    const { origin, protocol } = new URL(url);
    if (protocol !== "https:") return ""; // la page est en https : le navigateur refuserait l'image
    if (!known.has(origin)) known.set(origin, find(origin).then((found) => { known.set(origin, found); return found; }));
    return known.get(origin);
  }
  // Chez quelqu'un d'autre : par le serveur, pour que ces sites ne voient pas qui ouvre le profil.
  const relayed = new Map();
  function iconAt(url, login) {
    const { origin, protocol } = new URL(url);
    if (protocol !== "https:") return "";
    const key = `${login} ${origin}`;
    if (!relayed.has(key)) relayed.set(key, chrome.runtime.sendMessage({ i42: "icon", login, origin }).catch(() => null)
      .then(async (answer) => { const found = answer?.value && await tries(answer.value) ? answer.value : ""; relayed.set(key, found); return found; }));
    return relayed.get(key);
  }
  function mark(name, url, o) {
    const page = o.icons === false ? "" : pageOf42(url);
    if (page) return h("i", "drawn", [I42.glyph(page)]);
    const node = h("i", "", name.slice(0, 1).toUpperCase());
    const show = (src) => { if (src) { const picture = Object.assign(new Image(), { alt: "", referrerPolicy: "no-referrer", src }); node.replaceChildren(picture); node.classList.add("site"); } };
    const guest = I42.board?.state.guest;
    const icon = o.icons === false ? "" : guest ? iconAt(url, guest.login) : iconOf(url);
    if (icon instanceof Promise) icon.then(show); else show(icon);
    return node;
  }
  Object.assign(I42.siteIcons, { mark });
})();
