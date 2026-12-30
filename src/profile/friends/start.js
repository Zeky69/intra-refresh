// Amis : démarrage. Lit la liste enregistrée, puis suit les réglages, la page et l'horloge.
(() => {
  const F = globalThis.I42.friendList;
  const { state, refresh } = F;
  const { isOn } = globalThis.I42.settings;
  const draw = (F.draw = () => { F.drawButton(); F.drawCard(); });

  chrome.storage.sync.get({ on: true, plain: {}, friendsCard: true, friends: [] }, (saved) => {
    chrome.storage.local.get({ friendInfos: {} }, (local) => {
      Object.assign(state, { on: isOn(saved), shown: saved.friendsCard, friends: saved.friends, infos: local.friendInfos });
      draw();
      refresh();
    });
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync" || !state.friends) return;
    state.on = globalThis.I42.state.on; // déjà relu par core/settings.js
    if (changes.friendsCard) state.shown = changes.friendsCard.newValue ?? true;
    const list = changes.friends?.newValue;
    const changed = list && list.join() !== state.friends.join(); // ajout ou retrait dans un autre onglet
    if (changed) state.friends = list;
    draw();
    if (changed || changes.on || changes.plain) refresh();
  });
  document.addEventListener("visibilitychange", refresh);
  setInterval(() => { if (location.pathname === "/" || document.querySelector('[data-i42-card^="friends-"]')) refresh(); }, 6e4);

  let queued = false;
  new MutationObserver(() => {
    if (queued || !state.friends) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; draw(); });
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
