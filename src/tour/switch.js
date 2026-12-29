// Tuto, sur le réglage « Profile V3 » de l'intra : montre les deux boutons qui ramènent l'ancien profil. Il ne clique jamais à ta place.
(() => {
  const I42 = globalThis.I42;
  const { $, $$ } = I42.dom;
  const T = I42.tour;
  if (location.hostname !== "profile.intra.42.fr" || !/^\/v3_early_access\/?$/.test(location.pathname)) return;

  // Le site écrit en gras « you are using the old version ». La même phrase existe en maigre, quelle que soit la version.
  const onV3 = () => {
    const now = $$("#profile-v3-early-access-container .font-weight-bold").map((node) => node.textContent).join(" ");
    return Boolean(now) && !/\bold\b/i.test(now);
  };
  T.read(({ on, v3, texts }) => {
    if (!on) return;
    const start = () => {
      const first = $("#pv3-early-access-button-1"), second = $("#pv3-early-access-button-2");
      if (!onV3()) {
        if (T.leaving(v3)) T.goHome(texts);
        else if (location.hash === "#tour") T.show({ words: texts.tour.already, actions: [[texts.tour.done, T.close]] }); // demandé depuis la fenêtre
        return;
      }
      if (!first || !second) return;
      T.note({ old: 0 });
      const { leave, confirm, skip } = texts.tour;
      let closed = false;
      const draw = () => {
        if (closed) return;
        const asked = second.getBoundingClientRect().width > 0; // la fenêtre de confirmation est ouverte
        T.show({ words: asked ? confirm : leave, step: [asked ? 2 : 1, 2], near: asked ? second : first, actions: [[skip, () => { closed = true; T.close(); }]] });
      };
      const modal = $("#profile-v3-early-accessModal");
      new MutationObserver(draw).observe(modal, { attributes: true, attributeFilter: ["class", "style"] });
      modal.addEventListener("transitionend", T.place); // elle glisse en s'ouvrant
      second.addEventListener("click", () => T.note({ left: Date.now(), stay: false }));
      draw();
    };
    if (document.readyState === "complete") start(); else addEventListener("load", start);
  });
})();
