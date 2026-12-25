// Tes images à la place de celles du site : la bannière et la photo de profil. Chez quelqu'un qui partage son profil, les siennes.
// Les réglages (deco.pictures) ne portent que l'empreinte de chaque image. Le contenu est à part, dans ce navigateur : « pictureFiles ».
// Choisir une image : src/board/panel-pictures.js. L'envoyer ou la recevoir : src/background/pictures.js.
(() => {
  const I42 = globalThis.I42;
  const { $$ } = I42.dom;
  const { state } = I42;
  const files = new Map(); // empreinte -> « data:image/webp;base64,… »
  const urls = new Map(); // empreinte -> adresse courte (blob:), la même tant que la page est ouverte
  const asked = new Set(); // images d'une autre personne déjà demandées
  const worn = new Map(); // élément -> { before : ce que le site y avait mis, now : ce que nous y avons mis, url }

  const mine = () => (state.on && state.deco?.pictures) || {};
  const shown = () => I42.deco.shown("pictures") ?? {};
  const visited = () => location.pathname.match(/^\/users\/([\w-]+)\/?$/)?.[1]?.toLowerCase() ?? "";

  // ---------- Contenu ----------
  function urlOf(id) {
    if (!id || !files.has(id)) return "";
    if (!urls.has(id)) {
      const [head, body] = files.get(id).split(",");
      const bytes = Uint8Array.from(atob(body), (letter) => letter.charCodeAt(0));
      urls.set(id, URL.createObjectURL(new Blob([bytes], { type: head.slice(5, head.indexOf(";")) })));
    }
    return urls.get(id);
  }
  function add(found) {
    for (const [id, data] of Object.entries(found ?? {})) files.set(id, data);
    I42.scan();
    I42.refresh?.(); // les cartes redessinées reprennent la photo
  }
  const load = () => chrome.storage.local.get({ pictureFiles: {} }, ({ pictureFiles }) => add(pictureFiles));
  // L'image d'une autre personne passe par le fond, seul à parler au serveur.
  async function ask(id) {
    if (asked.has(id)) return;
    asked.add(id);
    const answer = await chrome.runtime.sendMessage({ i42: "picture", login: visited(), id }).catch(() => null);
    if (answer?.value) add({ [id]: answer.value });
  }

  // ---------- Dans la page ----------
  const isImage = (node) => node.tagName === "IMG";
  const read = (node) => (isImage(node) ? node.getAttribute("src") ?? "" : node.style.backgroundImage);
  function write(node, value) {
    if (!isImage(node)) node.style.backgroundImage = value;
    else if (value) node.setAttribute("src", value); else node.removeAttribute("src");
  }
  // Pose l'image, ou remet celle du site. Si le site a changé la sienne entre-temps, c'est la nouvelle qui reviendra.
  function dress(node, url) {
    const was = worn.get(node);
    const ours = Boolean(was) && read(node) === was.now;
    if (!url) {
      if (!was) return;
      if (ours) write(node, was.before);
      worn.delete(node);
      node.classList.remove("i42-pictured");
      return;
    }
    if (ours && was.url === url) return;
    const before = ours ? was.before : read(node);
    write(node, isImage(node) ? url : `url("${url}")`);
    worn.set(node, { before, now: read(node), url });
    node.classList.add("i42-pictured");
  }
  function apply() {
    const [own, here] = [mine(), shown()];
    if (!worn.size && !own.photo && !here.photo && !here.banner) return;
    for (const id of [here.banner, here.photo]) if (id && !files.has(id) && id !== own.banner && id !== own.photo) ask(id);
    for (const node of worn.keys()) if (!node.isConnected) worn.delete(node);
    const kept = (node) => node.closest(".i42-plain"); // bannière gardée d'origine
    for (const node of $$(".profile-item > .profile-banner")) dress(node, kept(node) ? "" : urlOf(here.banner));
    for (const node of $$(".profile-on-users .user-image, .profile-item > .profile-mobile-image")) dress(node, kept(node) ? "" : urlOf(here.photo));
    for (const node of $$(".main-navbar .user-profile-picture")) dress(node, urlOf(own.photo)); // la barre du haut : toujours toi
  }

  I42.pictures = {
    add, urlOf,
    ids: mine,
    photo: () => urlOf(shown().photo), // la photo choisie pour cette page, ou rien
    // Ce qu'il faut garder dans ce navigateur pour cette décoration : seulement les images portées. Rien n'est jeté tant qu'il en manque une.
    kept(deco) {
      const ids = Object.values(deco?.pictures ?? {});
      return ids.every((id) => files.has(id)) ? { pictureFiles: Object.fromEntries(ids.map((id) => [id, files.get(id)])) } : {};
    },
  };

  if (Object.keys(mine()).length) load(); // tout de suite : avant le premier affichage
  I42.settings.onLoaded(() => { if (Object.values(mine()).some((id) => !files.has(id))) load(); else I42.scan(); });
  I42.settings.onChanged(() => I42.scan());
  chrome.storage.onChanged.addListener((changes, area) => { if (area === "local" && changes.pictureFiles) add(changes.pictureFiles.newValue); });
  I42.onScan(apply);
})();
