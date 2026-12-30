// Mode « Customize » : bouton d'entrée, ouverture, fermeture et barre du bas.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { $, $$, el: h } = I42.dom;
  const { state, html, copy, WIDE, known, mine, container, render, store, button, icon, say, skin } = B;

  // Ton accueil et ton profil se personnalisent à part : la page ouverte dit toujours son nom.
  const NAMES = { home: "home page", profile: "profile" };
  const OTHER = B.page === "home" ? "profile" : "home";
  const TITLE = `Customize your ${NAMES[B.page]}`;

  // Bouton « Customize » dans la barre du haut.
  function addButton() {
    const nav = $(".main-navbar-user-nav");
    if (!mine()) return $(".i42-customize")?.remove();
    if (!nav || !container() || $(".i42-customize", nav)) return;
    const open = button("i42-customize", [icon("grid")], () => (state.edit ? leave(true) : enter()), TITLE);
    for (const type of ["pointerenter", "focus"]) open.addEventListener(type, () => I42.late.need("+all"), { once: true }); // d'avance : le clic répond aussitôt
    nav.prepend(open);
  }

  // Appelé par account.js : null pour revenir à ta propre vue.
  I42.setGuest = (profile) => {
    if (state.edit) return false;
    state.guest = profile && { login: profile.login, items: known(profile.items), kept: profile.kept ?? {}, friends: profile.friends ?? [] };
    I42.dressAs(profile?.skin ?? null, profile?.more);
    I42.refresh();
    return true;
  };

  // La largeur des cartes, suivie par le navigateur : la lire au milieu d'un changement l'obligerait à recalculer toute la page.
  const watcher = new ResizeObserver(() => {
    const now = container()?.clientWidth ?? 0;
    if (!state.edit || now === state.room) return;
    state.room = now;
    drawBar();
    I42.refresh();
  });

  function enter() {
    if (!I42.late.full()) return I42.late.need("+all").then(enter); // les feuilles de l'éditeur, et tout ce qu'il montre
    const root = container();
    if (state.edit || !root || !I42.state.on || !mine()) return;
    if (state.guest) { I42.setGuest(null); I42.guestLeft?.(); } // on personnalise toujours sa propre vue
    I42.state.pointerAll = I42.settings.onePointer();
    const items = state.saved ? copy(state.saved) : B.measure();
    const start = JSON.stringify(items);
    state.edit = {
      items,
      start, // pour savoir si quelque chose a changé
      worn: JSON.stringify(skin()), // style du site à l'ouverture
      pristine: state.saved ? null : start, // la vue par défaut, si on la connaît : inutile de l'enregistrer
      undo: [], redo: [],
      selected: "", // carte choisie
      mode: "", // panneau ouvert : "", card, add, looks, effects ou deco
      settings: {}, // réglages du popup changés en route, remis par Cancel
    };
    state.room = root.clientWidth;
    watcher.observe(root);
    html.classList.add("i42-editing");
    const bar = state.bar = h("div", "i42-toolbar");
    bar.setAttribute("role", "toolbar");
    bar.setAttribute("aria-label", TITLE);
    document.body.append(bar);
    drawBar();
    render();
    say("Customizing. Use Tab to reach a card, arrow keys to move it, Shift and arrow keys to resize it, Enter to change its style.");
    $(".i42-main", bar).focus({ preventScroll: true });
  }

  function leave(keep) {
    if (!state.edit) return;
    B.settle(); // une couleur encore en train de glisser
    if (keep && B.pending) return void B.pending.then(() => leave(keep)); // une image recadrée, bientôt prête (crop.js)
    const { edit, saved } = state;
    const now = JSON.stringify(edit.items);
    if (JSON.stringify(skin()) !== edit.worn) { if (keep) B.keepSkin(); else I42.wear(JSON.parse(edit.worn)); }
    if (keep) { if (now === edit.pristine) { if (saved) store(null); } else if (now !== edit.start || !saved) store(edit.items); }
    // Cartes réactivées pendant l'édition puis annulées : le réglage d'origine revient.
    edit.cancelled = !keep;
    if (!keep && Object.keys(edit.settings).length) chrome.storage.sync.set(edit.settings);
    state.edit = null;
    watcher.disconnect();
    html.classList.remove("i42-editing");
    state.bar.remove();
    state.panel?.remove();
    state.panel = null;
    B.forgetPanel();
    for (const node of $$(".i42-tools, .i42-slot")) node.remove();
    for (const node of $$("[inert]", container())) node.inert = false;
    render();
    say(keep ? "Page saved." : "Changes discarded.");
    $(".i42-customize")?.focus({ preventScroll: true });
  }
  function dirty() {
    const { edit } = state;
    return edit && (JSON.stringify(edit.items) !== edit.start || JSON.stringify(skin()) !== edit.worn);
  }
  addEventListener("beforeunload", (event) => { if (dirty()) event.preventDefault(); });

  // ---------- Quelle page, et qui la voit ----------
  let account = null;
  const isShared = () => Boolean(account?.token && account.public);
  const seenBy = () => (B.page === "home" ? "Only you see it" : isShared() ? "Others see it"
    : account?.token ? "Sharing is off: only you see your style" : "Only you see your style: sign in from the extension's window to share it");
  // Partage coupé : le bouton est ici aussi, sinon on croit son style visible. Le partage reste un choix.
  async function share() {
    const node = $(".i42-share", state.bar);
    node.disabled = true;
    const answer = await chrome.runtime.sendMessage({ i42: "share", on: true }).catch(() => null);
    node.disabled = false;
    if (!answer || answer.error) {
      if (state.bar && !isShared()) $(".i42-where span", state.bar).textContent = "Sharing failed: try again";
      say("Sharing failed: try again.");
    } else say("Others see your profile's style.");
  }
  const canShare = () => B.page === "profile" && Boolean(account?.token) && !account.pending && !isShared();
  const readShared = (now) => {
    account = now;
    B.sharing = isShared() ? account.open : undefined; // panel-card.js : les cartes personnelles sont-elles montrées ?
    if (!state.bar) return;
    $(".i42-where span", state.bar)?.replaceChildren(seenBy());
    const node = $(".i42-share", state.bar);
    if (node) node.hidden = !canShare();
  };
  chrome.storage.local.get({ account: null }, (kept) => readShared(kept.account));
  chrome.storage.onChanged.addListener((changes, area) => { if (area === "local" && changes.account) readShared(changes.account.newValue); });

  // Vers l'autre page, en gardant ce qui vient d'être fait ici.
  async function swap() {
    const me = I42.myLogin();
    B.settle();
    if (B.pending) await B.pending; // une image recadrée, bientôt prête
    if (!state.edit) return;
    leave(true);
    // Relire après avoir écrit : la page ne se ferme pas avant la fin de l'enregistrement, même quand il passe d'un stockage à l'autre.
    for (const area of ["sync", "local"]) await chrome.storage[area].get("on");
    location.assign(`${OTHER === "home" ? "/" : `/users/${encodeURIComponent(me)}`}#customize`);
  }
  function where() {
    const go = button("i42-swap", `Go to your ${NAMES[OTHER]}`, swap);
    go.title = "Your changes here are kept";
    const reachable = !I42.state.plain?.[OTHER] && (OTHER === "home" || I42.myLogin()); // gardée d'origine, elle ne se personnalise pas
    const show = button("i42-share", "Show it to others", share);
    show.title = "Your layout, your pictures and everything you put on your profile";
    show.hidden = !canShare();
    return h("div", "i42-where", [h("strong", "", `Your ${NAMES[B.page]}`), h("span", "", seenBy()), show, ...(reachable ? [go] : [])]);
  }

  // Construite une fois, puis seulement remise à jour : la refaire à chaque clic obligerait à recalculer toute la page.
  function drawBar() {
    const { edit, bar } = state;
    if (!bar.firstChild) buildBar(bar);
    const one = (name) => $(`[data-key="${name}"]`, bar);
    const set = (node, off) => { if (node.disabled !== off) node.disabled = off; };
    set(one("undo"), !edit.undo.length);
    set(one("redo"), !edit.redo.length);
    for (const node of $$("[data-mode]", bar)) node.setAttribute("aria-expanded", String(edit.mode === node.dataset.mode));
    const help = state.room >= WIDE
      ? "Click a card, your picture, your name or your level to change it. Drag a card to move it, pull its edges to resize it."
      : "Click a card, your picture, your name or your level to change it. Widen the window to move and resize cards.";
    const line = $(":scope > p", bar);
    if (line.textContent !== help) line.textContent = help;
  }
  function buildBar(bar) {
    const undo = button("icon", [icon("undo")], B.undo, "Undo");
    const redo = button("icon", [icon("redo")], B.redo, "Redo");
    undo.dataset.key = "undo";
    redo.dataset.key = "redo";
    const toggle = (mode, className, content) => {
      const node = button(className, content, () => B.openPanel(state.edit.mode === mode ? "" : mode));
      node.dataset.mode = mode;
      return node;
    };
    const add = toggle("add", "i42-main", [icon("plus"), "Add a card"]);
    const looks = toggle("looks", "", "Style");
    const effects = toggle("effects", "", "Effects");
    const deco = B.page === "profile" ? [toggle("deco", "", "Stickers")] : [];
    const cancel = button("", "Cancel", () => leave(false));
    const done = button("i42-done", "Done", () => leave(true));
    const back = button("", "Reset page", () => {
      B.reset();
      if (state.panel) B.drawPanel();
      say("The page is back to its default view. Choose Done to keep it.");
    });
    back.title = "Put every card back to its default place and look";
    bar.replaceChildren(
      where(),
      h("p", "", ""),
      h("div", "", [h("div", "", [add, looks, effects, ...deco, back]), h("div", "", [undo, redo, h("i", ""), cancel, done])]),
    );
  }

  Object.assign(B, { addButton, enter, leave, drawBar });
})();
