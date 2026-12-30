// Page à la carte : l'état partagé par les fichiers de ce dossier, et l'accès aux cartes.
// Placer, agrandir, masquer et changer de style chaque carte de l'accueil et du profil.
// Tant que rien n'a été personnalisé, ce dossier ne touche pas à la page : la vue par défaut reste celle de styles/parts/.
(() => {
  const I42 = globalThis.I42;
  const page = location.pathname === "/" ? "home" : /^\/users\/[^/]+\/?$/.test(location.pathname) ? "profile" : "";
  if (!I42?.CARDS || !page) return; // sans I42.board, les autres fichiers du dossier s'arrêtent aussi

  const { CARDS, WIDGETS } = I42;
  const { $ } = I42.dom;
  const ROW = 10; // hauteur d'une rangée, en pixels
  const WIDE = 1000; // en dessous, les cartes se rangent seules (deux colonnes, puis une)
  const html = document.documentElement;
  const copy = (value) => JSON.parse(JSON.stringify(value));

  // Toujours lu au moment de l'appel (state.edit…) : ces champs changent.
  const state = {
    guest: null, // { login, items } : profil affiché avec le style choisi par cette personne
    saved: null, // liste enregistrée ; null = vue par défaut
    edit: null, // personnalisation en cours, voir enter() : { items, worn, start, pristine, undo, redo, selected, mode, settings }
    boxes: new Map(), // id -> { x, y, w, h } réellement affichés
    needs: new Map(), // id -> rangées nécessaires pour tout montrer
    widgets: new Map(), // id -> <section>
    drawn: new WeakMap(), // carte -> clé de la dernière vue dessinée
    bar: null, // barre du mode « Customize »
    panel: null, // panneau de droite
    live: null, // annonces pour les lecteurs d'écran
  };

  // ---------- Une carte ----------
  const typeOf = (id) => id.split("-")[0];
  const defOf = (id) => CARDS[typeOf(id)] ?? WIDGETS[typeOf(id)];
  // Un double d'une carte du site (« twice » : « friends-m1abc ») vit comme une carte ajoutée.
  const isWidget = (id) => typeOf(id) in WIDGETS || id.includes("-");
  const optionsOf = (item) => item.o ?? {};
  const firstStyle = (id) => Object.keys(defOf(id).styles)[0];
  // Une carte de l'intra 42 peut rester telle que le site la fait (skin : « plain »). « ours » : les cartes que l'extension a ajoutées.
  const canBePlain = (item) => !isWidget(item.id) && !defOf(item.id).ours;
  const isPlain = (item) => optionsOf(item).skin === "plain" && canBePlain(item);
  const styleOf = (item) => (defOf(item.id).styles[item.s] && !isPlain(item) ? item.s : firstStyle(item.id));
  const floats = (item) => Boolean(defOf(item.id).styles[styleOf(item)].floats);
  // La bannière ne défile jamais : elle prend toujours la hauteur de son contenu, quelle que soit la hauteur choisie.
  // « whole » : une carte toujours montrée en entier, qui ne défile jamais.
  const grows = (item) => Boolean(defOf(item.id).whole) || item.id === "banner" || (optionsOf(item).grow ?? defOf(item.id).grow ?? false);
  const nameOf = (item) => optionsOf(item).label || defOf(item.id).name;
  function minOf(item) {
    const def = defOf(item.id);
    const own = def.styles[styleOf(item)].min ?? def.min;
    return [Math.max(own[0], def.min[0]), Math.max(own[1], def.min[1])];
  }
  const allowed = (item) => item && defOf(item.id) && (defOf(item.id).pages ?? [page]).includes(page);
  // Une disposition faite sur l'ancien profil : sa carte de profil d'origine y est « Classic », écrite ou non. Sur la v3, elle le reste ;
  // les panneaux de la v3 sont un choix à part (native : v3/cards.js).
  const kept = (item) => (defOf(item.id).native && !item.s && optionsOf(item).skin !== "plain" ? { ...item, s: "classic" } : item);
  const known = (list) => (Array.isArray(list) ? list.filter(allowed).map(kept) : null);
  // Le style que le site dessine lui-même : rien n'est redessiné.
  const isNative = (id, style) => !isWidget(id) && style === (defOf(id).native ?? "classic");

  // ---------- À qui est la page ----------
  // Ta disposition ne vaut que sur ton accueil et ton profil.
  // Celui de quelqu'un d'autre a la sienne, ou celle par défaut, et ne se personnalise pas.
  const ME = "intra-refresh-me"; // ton login, connu avant que la barre du haut soit là
  const owner = page === "profile" ? location.pathname.split("/")[2].toLowerCase() : "";
  const mine = I42.mine = () => {
    if (!owner) return true;
    let last = "";
    try { last = JSON.parse(localStorage.getItem(ME)) ?? ""; } catch {}
    const me = I42.myLogin().toLowerCase();
    if (me && last !== me) try { localStorage.setItem(ME, JSON.stringify(me)); } catch {}
    return (me || last) === owner;
  };
  const shownItems = () => state.edit?.items ?? (state.guest ? state.guest.items : mine() ? state.saved : null);

  // ---------- Dans la page ----------
  const container = () => $(".container-item.profile-item")?.parentElement ?? null;
  // Une carte masquée depuis le popup reste masquée.
  const switchedOff = (id) => (typeOf(id) === "logtime" && !I42.state.calendar)
    || (typeOf(id) === "skills" && page === "profile" && !I42.state.skills)
    || (typeOf(id) === "friends" && I42.friendList?.state.shown === false);
  function elementOf(item) {
    if (isWidget(item.id)) return state.widgets.get(item.id) ?? null;
    return switchedOff(item.id) ? null : defOf(item.id).find(page);
  }
  const gap = () => parseFloat(getComputedStyle(html).getPropertyValue("--i-d") || "1") * 14;
  // Liste dont les rangées sont celles affichées (des cartes ont pu grandir avec leur contenu).
  const withRows = (list) => list.map((item) => (state.boxes.has(item.id) ? { ...item, y: state.boxes.get(item.id).y } : item));

  const grid = I42.makeGrid({ floats, grows, minOf, nameOf, needs: state.needs });

  I42.board = {
    state, grid, page, html, copy, COLUMNS: grid.COLUMNS, ROW, WIDE,
    typeOf, defOf, isWidget, optionsOf, firstStyle, canBePlain, isPlain, styleOf, floats, grows, nameOf, minOf, known, isNative,
    mine, shownItems, container, switchedOff, elementOf, gap, withRows,
  };
})();
