// Effet « Pointing at a card » : suit la carte sous la souris. Le dessin est dans styles/effects/hover.css.
// Un seul écouteur pour toute la page. Trois façons d'agir : bouger la carte (data-i42-hover), estomper les autres
// (data-i42-dim sur <html>), ou poser un calque par-dessus, hors de la carte, pour ne rien changer à son contenu.
(() => {
  const I42 = globalThis.I42;
  const { el, svg, calm } = I42.dom;
  const root = document.documentElement;
  const CARDS = ".container-inner-item.boxed, .scale-div, .i42-track, .i42-friends, .i42-widget:not(.bare)";
  const BOXES = ".container-item:not(.profile-item, .scale-team-container), .panel, .well"; // les autres pages du site

  // Une carte dans une carte : c'est la plus grande qui compte.
  function cardAt(target) {
    if (!target?.closest || target.closest("[data-i42-float]")) return null;
    let card = null;
    for (let node = target.closest(CARDS); node; node = node.parentElement?.closest(CARDS)) card = node;
    return card ?? target.closest(BOXES);
  }
  const boxOf = (card) => {
    const { left, top, width, height } = card.getBoundingClientRect();
    return { x: left + scrollX, y: top + scrollY, w: width, h: height };
  };
  const inside = (box, x, y) => x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;

  // take(carte, place, souris), move(carte, place, souris), leave(carte). « place » est celle de la carte au repos :
  // une carte qui se déplace sous la souris ne se met pas à trembler sur son bord.
  function follow({ take, move, leave }) {
    let card = null, box = null;
    function release() {
      if (!card) return;
      const old = card;
      card = box = null;
      leave(old);
    }
    function on(e) {
      if (e.pointerType !== "mouse" || root.classList.contains("i42-editing")) return release();
      const point = { x: e.pageX, y: e.pageY };
      const next = cardAt(e.target);
      if (next !== card && (next || !card?.isConnected || !inside(box, point.x, point.y))) {
        release();
        if (next) { card = next; box = boxOf(card); take(card, box, point); }
      }
      if (card && !e.buttons) move?.(card, box, point);
    }
    const quiet = { passive: true, capture: true };
    document.addEventListener("pointermove", on, quiet);
    document.addEventListener("pointerover", on, quiet); // la page défile sous une souris immobile
    root.addEventListener("pointerleave", release);
    return () => {
      document.removeEventListener("pointermove", on, quiet);
      document.removeEventListener("pointerover", on, quiet);
      root.removeEventListener("pointerleave", release);
      release();
    };
  }

  // ---------- La carte bouge ----------
  const VARS = ["--h-x", "--h-y", "--h-shadow"];
  // back : le temps du retour, en ms, le même que dans la feuille de style.
  function moving(place, back = 340) {
    if (calm()) return undefined;
    const leaving = new Map(); // carte : minuterie de fin
    function clean(card) {
      clearTimeout(leaving.get(card));
      leaving.delete(card);
      delete card.dataset.i42Hover;
      for (const name of VARS) card.style.removeProperty(name);
      if (!card.getAttribute("style")) card.removeAttribute("style");
    }
    const stop = follow({
      take(card) {
        clearTimeout(leaving.get(card));
        // L'ombre du style porté est gardée : celle de l'effet s'y ajoute.
        if (!leaving.delete(card)) {
          const shadow = getComputedStyle(card).boxShadow;
          card.style.setProperty("--h-shadow", shadow === "none" ? "0 0 0 0 transparent" : shadow);
        }
        card.dataset.i42Hover = "on";
      },
      move: place && ((card, box, point) => {
        const [x, y] = place((point.x - box.x) / box.w - .5, (point.y - box.y) / box.h - .5, box);
        card.style.setProperty("--h-x", x);
        card.style.setProperty("--h-y", y);
      }),
      leave(card) {
        card.dataset.i42Hover = "off";
        leaving.set(card, setTimeout(clean, back, card)); // puis plus aucune trace
      },
    });
    return () => { stop(); for (const card of [...leaving.keys()]) clean(card); };
  }
  const round = (value) => Math.round(value * 100) / 100;
  const pull = (x, y) => [`${round(x * 12)}px`, `${round(y * 10)}px`]; // 6 px au plus
  // Une grande carte penche moins : son bord se déplacerait trop.
  const tilt = (x, y, { w, h }) => [`${round(-y * 2 * Math.min(4, 900 / h))}deg`, `${round(x * 2 * Math.min(4, 1500 / w))}deg`];

  // ---------- Les autres s'effacent ----------
  function dim() {
    let timer = 0;
    const stop = follow({
      take(card) { clearTimeout(timer); card.dataset.i42Hover = "on"; root.dataset.i42Dim = "on"; },
      leave(card) {
        delete card.dataset.i42Hover;
        timer = setTimeout(() => { root.dataset.i42Dim = "off"; timer = setTimeout(() => { delete root.dataset.i42Dim; }, 320); }, 90);
      },
    });
    return () => { stop(); clearTimeout(timer); delete root.dataset.i42Dim; };
  }

  // ---------- Un calque sur la carte ----------
  // Deux calques à tour de rôle : l'un finit sa sortie pendant que l'autre commence.
  // enter et stir(calque, place, souris) : à l'arrivée sur la carte, puis à chaque mouvement (hover-more.js).
  function overlay(fill = () => [], { enter, stir } = {}) {
    const layers = [0, 1].map(() => el("div", "i42-hover-layer", fill(), { "aria-hidden": "true" }));
    let at = 0;
    const put = (layer, card, box) => {
      const { borderRadius } = getComputedStyle(card);
      Object.assign(layer.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px`, borderRadius });
      layer.style.setProperty("--h-r", borderRadius.split(" ")[0]); // le contour tracé suit le même arrondi
    };
    const point = (layer, box, { x, y }) => { layer.style.setProperty("--h-x", `${round(x - box.x)}px`); layer.style.setProperty("--h-y", `${round(y - box.y)}px`); };
    const stop = follow({
      take(card, box, mouse) {
        const layer = layers[(at = 1 - at)];
        if (!layer.isConnected) document.body.append(...layers);
        layer.classList.remove("on");
        put(layer, card, box);
        layer.style.setProperty("--h-far", `${Math.ceil(Math.hypot(box.w, box.h))}px`);
        layer.style.setProperty("--h-x0", `${round(mouse.x - box.x)}px`);
        layer.style.setProperty("--h-y0", `${round(mouse.y - box.y)}px`);
        point(layer, box, mouse);
        void layer.offsetWidth; // le départ est pris en compte avant l'arrivée
        layer.classList.add("on");
        enter?.(layer, box, mouse);
      },
      move(card, box, mouse) {
        const now = boxOf(card); // la carte a pu grandir ou glisser
        if (now.x !== box.x || now.y !== box.y || now.w !== box.w || now.h !== box.h) put(layers[at], card, Object.assign(box, now));
        point(layers[at], box, mouse);
        stir?.(layers[at], box, mouse);
        layers[at].classList.toggle("on", !card.getElementsByClassName("open").length); // un menu ouvert passe devant
      },
      leave() { layers[at].classList.remove("on"); },
    });
    return () => { stop(); for (const layer of layers) layer.remove(); };
  }
  const outline = () => [svg("svg", {}, [svg("rect", { x: 0, y: 0, width: "100%", height: "100%", pathLength: 100 })])];

  I42.hover = { moving, overlay };
  I42.fx?.add("hover", {
    lever: () => moving(),
    attire: () => moving(pull),
    inclinaison: () => moving(tilt),
    estompe: dim,
    trace: () => overlay(outline),
    bord: () => overlay(),
    encre: () => overlay(),
    reflet: () => (calm() ? undefined : overlay(() => [el("i", "")])),
  });
})();
