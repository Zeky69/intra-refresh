// Page à la carte : démarrage. Chargé en dernier du dossier : suit les changements de la page et ouvre « Customize » sur demande.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { $ } = I42.dom;
  const { state, html, defOf, optionsOf, shownItems, mine, container, enter } = B;

  new MutationObserver(() => I42.refresh()).observe(html, { childList: true, subtree: true });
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

  // Bouton « Customize » du popup.
  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (message !== "customize") return;
    const me = I42.myLogin();
    reply(mine() ? Boolean(container()) : me && `/users/${encodeURIComponent(me)}`); // chez quelqu'un d'autre : le popup ouvre ton profil
    enter();
  });
  const fromLink = () => {
    if (location.hash !== "#customize") return;
    history.replaceState(null, "", location.pathname);
    if (!state.edit) setTimeout(enter, 600);
  };
  // Sur téléphone, la photo arrive après coup et agrandit la bannière.
  document.addEventListener("load", (event) => { if (event.target.matches?.(".profile-mobile-image")) I42.refresh(); }, true);
  if (document.readyState === "complete") fromLink(); else addEventListener("load", fromLink);
  addEventListener("hashchange", fromLink);
})();
