// Mode « Customize » : chaque changement passe par ici, pour pouvoir l'annuler et le rétablir.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { calm } = I42.dom;
  const { state, optionsOf, elementOf, render, say, glide } = B;

  // Style du site porté en ce moment. Il fait partie de l'historique, comme les cartes.
  // Avec lui, la décoration du profil : autocollants, dessin et images.
  // « pointerAll » : le pointeur est-il le même partout ? (panel-effects.js) Il ne vit que le temps de « Customize ».
  const skin = () => Object.fromEntries([...Object.keys(I42.SKIN), "deco", "pointerAll"].map((key) => [key, I42.state[key]]));
  function keepSkin() {
    const { deco, pointerAll, ...look } = skin();
    const { deco: gone, pointerAll: was, ...before } = JSON.parse(state.edit.worn);
    // Une image ou un autocollant ne change pas le style : le profil garde alors celui de l'intra, s'il le suivait.
    // Sur un profil, seul ton profil change, et le pointeur s'il est le même partout.
    if (JSON.stringify(look) !== JSON.stringify(before) || pointerAll !== was) chrome.storage.sync.set(I42.settings.toKeep(look, pointerAll));
    const kept = { deco, ...I42.pictures.kept(deco) };
    // Plus de place : les images des autres, gardées pour aller plus vite, laissent la leur.
    chrome.storage.local.set(kept).catch(() => chrome.storage.local.remove("guestPictures").then(() => chrome.storage.local.set(kept)))
      .catch(() => say("Your browser has no room left for these pictures."));
  }
  const snapshot = () => JSON.stringify([state.edit.items, skin()]);

  // tag : des changements de même nature et rapprochés (un curseur, une flèche tenue) ne comptent que pour une annulation.
  function commit(items, tag = "") {
    const { edit } = state;
    if (JSON.stringify(items) === JSON.stringify(edit.items)) return;
    if (!tag || tag !== edit.tag || Date.now() - edit.at > 1500) edit.undo.push(snapshot());
    edit.undo.splice(0, edit.undo.length - 80);
    Object.assign(edit, { tag, at: Date.now(), redo: [] });
    show(items);
  }
  // Même chose pour le style du site. Avec un tag, le panneau n'est pas redessiné sous la souris.
  function wear(change, tag = "") {
    const { edit } = state;
    if (Object.entries(change).every(([key, value]) => JSON.stringify(I42.state[key]) === JSON.stringify(value))) return;
    if (!tag || tag !== edit.tag || Date.now() - edit.at > 1500) edit.undo.push(snapshot());
    Object.assign(edit, { tag, at: Date.now(), redo: [] });
    I42.wear(change);
    B.drawBar();
    if (!tag) B.drawPanel();
  }
  function travel(from, to) {
    const { edit } = state;
    B.settle();
    const past = edit[from].pop();
    if (!past) return;
    edit[to].push(snapshot());
    edit.tag = "";
    const [items, worn] = JSON.parse(past);
    if (JSON.stringify(worn) !== JSON.stringify(skin())) I42.wear(worn);
    show(items);
    if (edit.mode) B.drawPanel();
    say(from === "undo" ? "Undone." : "Redone.");
  }
  const undo = () => travel("undo", "redo");
  const redo = () => travel("redo", "undo");

  // Affiche une liste ; les cartes glissent vers leur nouvelle place. moving : la carte tenue, qui suit la souris.
  function show(items, moving = "") {
    const before = new Map([...state.boxes.keys()].map((id) => [id, elementOf({ id })?.getBoundingClientRect()]));
    state.edit.items = items;
    render();
    B.drawBar();
    if (calm()) return;
    for (const [id, was] of before) {
      const node = id === moving || !state.boxes.has(id) ? null : elementOf({ id });
      const now = node?.getBoundingClientRect();
      if (!was || !now || (Math.abs(was.left - now.left) < 1 && Math.abs(was.top - now.top) < 1)) continue;
      glide(node, was, now);
    }
  }

  const change = (id, patch, tag) => commit(state.edit.items.map((item) => (item.id === id ? { ...item, ...patch } : item)), tag);
  function setOption(id, key, value, tag, blank = false) { // blank : un champ vidé est un choix, il se garde
    const o = { ...optionsOf(state.edit.items.find((item) => item.id === id)) };
    if (value === undefined || (value === "" && !blank) || (Array.isArray(value) && !value.length && key !== "links")) delete o[key];
    else o[key] = value;
    change(id, { o: Object.keys(o).length ? o : undefined }, tag);
  }

  Object.assign(B, { skin, keepSkin, commit, wear, undo, redo, show, change, setOption });
})();
