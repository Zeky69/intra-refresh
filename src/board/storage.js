// Page à la carte : la disposition enregistrée (compte du navigateur, ou ce navigateur seul si elle est trop grosse) et sa copie locale.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { state, page, known } = B;
  const KEY = `board-${page}`;
  const MIRROR = "intra-refresh-board"; // copie lue avant le premier affichage, comme pour les réglages

  function mirror(list) {
    try { localStorage.setItem(MIRROR, JSON.stringify({ ...JSON.parse(localStorage.getItem(MIRROR) || "{}"), [page]: list })); } catch {}
  }
  function receive(list) {
    state.saved = known(list);
    I42.late.need(I42.late.cards(state.saved));
    mirror(state.saved);
  }
  function store(list) {
    state.saved = list;
    mirror(list);
    if (!list) { chrome.storage.sync.remove(KEY); chrome.storage.local.remove(KEY); return; }
    chrome.storage.sync.set({ [KEY]: list }, () => {
      // Trop gros pour la synchronisation : gardé dans ce navigateur.
      if (chrome.runtime.lastError) { chrome.storage.sync.remove(KEY); chrome.storage.local.set({ [KEY]: list }); } else chrome.storage.local.remove(KEY);
    });
  }

  try { state.saved = known(JSON.parse(localStorage.getItem(MIRROR) || "{}")[page]); } catch {}
  if (I42.state.on && B.mine()) I42.late.need(I42.late.cards(state.saved)); // avant le premier affichage
  chrome.storage.sync.get({ [KEY]: null }, (sync) => {
    chrome.storage.local.get({ [KEY]: null }, (local) => {
      receive(sync[KEY] ?? local[KEY]);
      I42.refresh();
    });
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    const change = changes[KEY];
    if (change && !state.edit) {
      if (change.newValue) receive(change.newValue);
      else if (area === "sync") chrome.storage.local.get({ [KEY]: null }, (local) => { receive(local[KEY]); I42.refresh(); });
    }
    if ("on" in changes && changes.on.newValue === false && state.edit) B.leave(false);
    setTimeout(I42.refresh);
  });

  Object.assign(B, { store });
})();
