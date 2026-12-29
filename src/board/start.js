// Page à la carte : démarrage. Chargé en dernier du dossier : suit les changements de la page et ouvre « Customize » sur demande.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { $ } = I42.dom;
  const { state, page, html, defOf, optionsOf, shownItems, mine, container, enter } = B;

  new MutationObserver((records) => { if (I42.matters(records)) I42.refresh(); }).observe(html, { childList: true, subtree: true });
  addEventListener("resize", I42.refresh);
  document.addEventListener("readystatechange", I42.refresh);
  setTimeout(I42.refresh, 6100); // fin de l'attente des données
  // Horloges, minuteurs, comptes à rebours.
  setInterval(() => {
    if (document.hidden) return;
    for (const item of shownItems() ?? []) {
      const def = defOf(item.id);
      const node = def.tick && state.widgets.get(item.id);
      const view = node && $(".i42-view", node);
      if (view) def.tick(view, optionsOf(item), item.id);
    }
  }, 1000);
  setInterval(() => { if (!document.hidden) I42.refresh(); }, 3e4);
  document.addEventListener("visibilitychange", I42.refresh);

  // « Personnaliser », dans la fenêtre de l'extension : ton accueil ou ton profil, au choix. panel : le panneau à ouvrir tout de suite.
  const profile = () => { const me = I42.myLogin(); return me && `/users/${encodeURIComponent(me)}`; };
  const start = (panel) => { enter(); if (panel && state.edit) B.openPanel(panel); };
  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    const { customize, panel } = message ?? {};
    if (!customize) return;
    if (customize === page && mine() && container()) { reply(true); start(panel); return; }
    const path = customize === "home" ? "/" : profile(); // une autre page : la fenêtre l'ouvre à cette adresse
    reply(path && { path: `${path}#customize${panel ? `-${panel}` : ""}` });
  });
  // #customize ouvre cette page ; #customize-profile, à l'accueil, mène à ton profil (la fenêtre ne connaît pas toujours ton login).
  const fromLink = () => {
    const [found, toProfile, panel = ""] = location.hash.match(/^#customize(-profile)?(?:-(looks))?$/) ?? [];
    if (!found) return;
    if (toProfile && page === "home" && profile()) return location.replace(`${profile()}${found.replace(toProfile, "")}`);
    history.replaceState(null, "", location.pathname);
    if (!state.edit) setTimeout(start, 600, panel);
  };
  // Sur téléphone, la photo arrive après coup et agrandit la bannière.
  document.addEventListener("load", (event) => { if (event.target.matches?.(".profile-mobile-image")) I42.refresh(); }, true);
  if (document.readyState === "complete") fromLink(); else addEventListener("load", fromLink);
  addEventListener("hashchange", fromLink);
})();
