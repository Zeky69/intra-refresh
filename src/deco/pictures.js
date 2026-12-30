// Tes images à la place de celles du site : la bannière et la photo de profil. Chez quelqu'un qui partage son profil, les siennes.
// Les réglages (deco.pictures) ne portent que l'empreinte de chaque image. Le contenu est à part, dans ce navigateur : « pictureFiles ».
// Sa place dans son cadre : deco.crop. Une image zoomée garde ici son originale, pour être recadrée plus tard : « pictureSources ».
// Choisir une image : src/board/panel-pictures.js. La recadrer : src/board/crop.js. L'envoyer ou la recevoir : src/background/pictures.js.
(() => {
  const I42 = globalThis.I42;
  const { $$ } = I42.dom;
  const { state } = I42;
  const files = new Map(); // empreinte -> « data:image/webp;base64,… »
  const urls = new Map(); // contenu -> adresse courte (blob:), la même tant que la page est ouverte
  const sources = new Map(); // empreinte -> { data : l'image entière, zoom }
  const asked = new Set(); // images d'une autre personne déjà demandées
  const missing = new Set(); // celles qui ne sont pas venues
  let looked = false; // les images de ce navigateur ont été lues
  const worn = new Map(); // élément -> { before : ce que le site y avait mis, now : ce que nous y avons mis, url }

  const mine = () => (state.on && state.deco?.pictures) || {};
  const shown = () => I42.deco.shown("pictures") ?? {};
  const visited = () => location.pathname.match(/^\/users\/([\w-]+)\/?$/)?.[1]?.toLowerCase() ?? "";

  // ---------- Contenu ----------
  function blobOf(data) {
    const [head, body] = data.split(",");
    return new Blob([Uint8Array.from(atob(body), (letter) => letter.charCodeAt(0))], { type: head.slice(5, head.indexOf(";")) });
  }
  function urlOfData(data) {
    if (!urls.has(data)) urls.set(data, URL.createObjectURL(blobOf(data)));
    return urls.get(data);
  }
  // Un lien direct (clean.js, pictureLink) : l'image vient du site qui l'héberge. Il est essayé une fois ; mort, celle du site revient.
  // Même forme que pictureLink, écrite ici : ce fichier sert aussi sur les sites où clean.js n'est pas chargé (la photo de la barre du haut).
  const isLink = (id) => typeof id === "string" && /^https:\/\/[^\s"'()\\]+$/.test(id);
  const links = new Map(); // lien -> true tant qu'il marche
  function linkOf(link) {
    if (!links.has(link)) {
      links.set(link, true);
      const probe = new Image();
      probe.onerror = () => { links.set(link, false); I42.scan(); I42.refresh?.(); };
      probe.src = link;
    }
    return links.get(link) ? link : "";
  }
  // Chez quelqu'un d'autre, un lien n'est jamais ouvert directement : son hébergeur saurait qui regarde. L'image passe par le serveur.
  const relayed = new Map(); // lien -> son adresse sur le serveur
  const elsewhere = () => Boolean(I42.settings.onProfile) && !(I42.mine ?? I42.onMyProfile)();
  const has = (id) => files.has(id) || (isLink(id) && (!elsewhere() || relayed.has(id)));
  const urlOf = (id) => (isLink(id) ? linkOf(id) : id && files.has(id) ? urlOfData(files.get(id)) : "");
  const urlHere = (id) => (isLink(id) && elsewhere() ? (relayed.has(id) ? linkOf(relayed.get(id)) : "") : urlOf(id)); // pour la page affichée
  function add(found) {
    for (const [id, data] of Object.entries(found ?? {})) files.set(id, data);
    I42.scan();
    I42.refresh?.(); // les cartes redessinées reprennent la photo
  }
  const load = () => chrome.storage.local.get({ pictureFiles: {} }, ({ pictureFiles }) => { looked = true; add(pictureFiles); });
  // Une image choisie pour cette page, pas encore là : sa place reste vide, plutôt que de montrer celle du site puis de la changer.
  function waiting(kind) {
    const id = shown()[kind];
    if (!id || has(id) || missing.has(id)) return false;
    return Object.values(mine()).includes(id) ? !looked : true;
  }
  // Les originales ne servent qu'à recadrer : elles ne sont lues qu'à ce moment-là, jamais au chargement d'une page.
  let read = null, ready = false;
  const readSources = () => (read ??= chrome.storage.local.get({ pictureSources: {} }).catch(() => ({})).then(({ pictureSources }) => {
    for (const [id, source] of Object.entries(pictureSources ?? {})) if (!sources.has(id) && globalThis.I42_CLEAN.isPicture(source?.data)) sources.set(id, { data: source.data, zoom: Math.min(4, Math.max(1, Number(source.zoom) || 1)) });
    ready = true;
  }));
  // L'image d'une autre personne passe par le fond, seul à parler au serveur.
  async function ask(id) {
    if (asked.has(id)) return;
    asked.add(id);
    const answer = await chrome.runtime.sendMessage({ i42: "picture", login: visited(), id }).catch(() => null);
    if (answer?.value && isLink(id)) { relayed.set(id, answer.value); return add(); }
    if (answer?.value) return add({ [id]: answer.value });
    missing.add(id);
    add();
  }

  // ---------- Dans la page ----------
  let faced = "";
  const isImage = (node) => node.tagName === "IMG";
  const worth = (node) => (isImage(node) ? node.getAttribute("src") ?? "" : node.style.backgroundImage);
  function write(node, value) {
    if (!isImage(node)) node.style.backgroundImage = value;
    else if (value) node.setAttribute("src", value); else node.removeAttribute("src");
  }
  // Pose l'image, ou remet celle du site. Si le site a changé la sienne entre-temps, c'est la nouvelle qui reviendra.
  // at : sa place dans son cadre, « 50% 20% », ou rien pour la place habituelle.
  const place = (node, at) => { const name = isImage(node) ? "object-position" : "background-position"; if (at) node.style.setProperty(name, at, "important"); else node.style.removeProperty(name); };
  function dress(node, url, at = "") {
    const was = worn.get(node);
    const ours = Boolean(was) && worth(node) === was.now;
    if (!url) {
      if (!was) return;
      if (ours) write(node, was.before);
      if (was.at) place(node, "");
      worn.delete(node);
      node.classList.remove("i42-pictured");
      return;
    }
    if (at !== (was?.at ?? "")) place(node, at);
    if (ours && was.url === url) { was.at = at; return; }
    const before = ours ? was.before : worth(node);
    write(node, isImage(node) ? url : `url("${url}")`);
    worn.set(node, { before, now: worth(node), url, at });
    node.classList.add("i42-pictured");
  }
  const [BANNERS, PHOTOS] = [".profile-item > .profile-banner", ".profile-on-users .user-image, .profile-item > .profile-mobile-image"];
  const spot = (crop, kind) => (crop?.[kind] ? crop[kind].map((n) => `${n / 10}%`).join(" ") : "");
  function apply() {
    const [own, here] = [mine(), shown()];
    const crop = I42.deco.shown("crop");
    // Les cartes redessinées et les cadres prennent la même place (view-banner.css, frames.css).
    const face = here.photo ? spot(crop, "photo") : "";
    if (face !== faced) { faced = face; if (face) document.documentElement.style.setProperty("--pic-at", face); else document.documentElement.style.removeProperty("--pic-at"); }
    if (!worn.size && !own.photo && !here.photo && !here.banner) return;
    for (const id of [here.banner, here.photo]) if (id && !has(id) && (isLink(id) || (id !== own.banner && id !== own.photo))) ask(id);
    for (const node of worn.keys()) if (!node.isConnected) worn.delete(node);
    const kept = (node) => node.closest(".i42-plain"); // bannière gardée d'origine
    for (const [kind, where] of [["banner", BANNERS], ["photo", PHOTOS]]) for (const node of $$(where)) node.classList.toggle("i42-picture-wait", waiting(kind) && !kept(node));
    for (const node of $$(BANNERS)) dress(node, kept(node) ? "" : urlHere(here.banner), spot(crop, "banner"));
    for (const node of $$(PHOTOS)) dress(node, kept(node) ? "" : urlHere(here.photo), face);
    for (const node of $$(".main-navbar .user-profile-picture")) dress(node, urlOf(own.photo), spot(state.deco?.crop, "photo")); // la barre du haut : toujours toi
  }

  I42.pictures = {
    add, waiting, urlOf, isLink, urlOfData, blobOf, readSources,
    dataOf: (id) => files.get(id) ?? "",
    sourcesRead: () => ready,
    sourceOf: (id) => sources.get(id),
    source: (id, value) => { sources.set(id, value); },
    ids: mine,
    photo: () => urlHere(shown().photo), // la photo choisie pour cette page, ou rien
    // Ce qu'il faut garder dans ce navigateur pour cette décoration : seulement les images portées. Rien n'est jeté tant qu'il en manque une.
    kept(deco) {
      const ids = Object.values(deco?.pictures ?? {}).filter((id) => !isLink(id));
      const pick = (from) => Object.fromEntries(ids.filter((id) => from.has(id)).map((id) => [id, from.get(id)]));
      return ids.every((id) => files.has(id)) ? { pictureFiles: pick(files), ...(ready ? { pictureSources: pick(sources) } : {}) } : {};
    },
  };

  if (Object.keys(mine()).length) load(); // tout de suite : avant le premier affichage
  I42.settings.onLoaded(() => { if (Object.values(mine()).some((id) => !has(id))) load(); else I42.scan(); });
  I42.settings.onChanged(() => I42.scan());
  chrome.storage.onChanged.addListener((changes, area) => { if (area === "local" && changes.pictureFiles) add(changes.pictureFiles.newValue); });
  I42.onScan(apply);
})();
