// Panneau « Add a card » : remettre une carte masquée, ou en ajouter une nouvelle.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { el: h, calm } = I42.dom;
  const { CARDS, WIDGETS } = I42;
  const { state, grid, page, copy, defOf, isWidget, styleOf, floats, elementOf, withRows, button, section, say, commit, preview } = B;

  const present = (type) => state.edit.items.some((item) => item.id === type && (elementOf(item) || !CARDS[type].setting));

  // Une carte que le site n'a pas sur cette page (les amis, sur le profil) n'y vit que comme une carte ajoutée.
  const extra = (type) => Boolean(CARDS[type]?.twice) && page === "profile";
  function gallery() {
    const entry = (type, hint, text) => {
      const item = { id: type };
      const about = h("div", "", [h("strong", "", defOf(type).name), h("span", "", hint)]);
      const node = button("i42-entry", [preview(item, styleOf(item)), about], () => add(type), `${text} ${defOf(type).name}`);
      node.removeAttribute("title");
      node.dataset.key = `add-${type}`;
      return node;
    };
    const gone = Object.keys(CARDS).filter((type) => CARDS[type].pages.includes(page) && !extra(type) && !present(type));
    const fresh = Object.keys(WIDGETS).filter((type) => (WIDGETS[type].pages ?? [page]).includes(page));
    const again = Object.keys(CARDS).filter((type) => CARDS[type].twice && CARDS[type].pages.includes(page) && (extra(type) || present(type))); // déjà là : une de plus
    const hidden = () => section("Hidden cards", [h("div", "i42-gallery", gone.map((type) => entry(type, "Put it back on the page", "Show")))]);
    return [
      ...(gone.length ? [hidden()] : []),
      section("New cards", [h("div", "i42-gallery", [...again, ...fresh].map((type) => entry(type, extra(type) ? "Your friends, shown to the people who see your profile" : defOf(type).hint, "Add")))]),
    ];
  }

  // Taille d'une carte d'origine remise sur la page : [largeur, hauteur].
  const SIZES = {
    banner: [24, 20], milestone: [24, 21], agenda: [9, 44], evals: [8, 22], projects: [8, 22], friends: [6, 44],
    logtime: [24, 30], wins: [8, 26], skills: [8, 40], expertises: [8, 16], marks: [12, 46],
  };
  // Carte coupée depuis le popup : on la réactive, et Cancel remettra le réglage.
  // La valeur est lue dans le stockage : I42.state ne connaît pas tous les réglages (friendsCard n'y est pas).
  async function switchOn(setting) {
    const { edit } = state;
    const saved = await chrome.storage.sync.get({ [setting]: true });
    if (saved[setting] || edit.cancelled) return; // déjà affichée, ou Cancel cliqué avant la réponse
    edit.settings[setting] = false;
    chrome.storage.sync.set({ [setting]: true });
  }
  // like : la carte à dupliquer.
  function add(type, like = null) {
    const { edit } = state;
    const def = defOf(type);
    const id = isWidget(type) || extra(type) || (def.twice && present(type)) ? `${type}-${Date.now().toString(36)}` : type;
    if (def.setting) switchOn(def.setting);
    const [w, height] = like ? [like.w, like.h] : def.size ?? SIZES[type];
    const base = withRows(edit.items).filter((item) => item.id !== id);
    const taken = [...state.boxes].filter(([other]) => other !== id).map(([, box]) => box);
    const item = { ...(like ? copy(like) : {}), id, ...grid.freeSpot(taken, w, height), w, h: height };
    if (like && floats(like)) { // deux bulles dans le même coin se cacheraient
      const { side, ...o } = item.o ?? {};
      item.o = side === "left" ? o : { ...o, side: "left" };
    }
    commit(grid.settle(grid.inOrder([...base, item])));
    edit.selected = id;
    requestAnimationFrame(() => {
      if (!state.edit) return;
      B.select(id);
      elementOf(item)?.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" });
    });
    say(`${def.name} added.`);
  }

  Object.assign(B, { gallery, add });
})();
