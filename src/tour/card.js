// Tuto : la petite carte, la même partout. Elle montre un endroit de la page sans rien bloquer : on peut continuer à se servir du site.
// Chargée aussi sur le profil v3 (tour/v3.js), où rien d'autre de l'extension n'est là : elle ne prend que I42.dom et les langues.
(() => {
  const I42 = globalThis.I42;
  const { $, el, button } = I42.dom;
  const GAP = 14; // entre la carte et ce qu'elle montre, et avec le bord de la fenêtre
  let open = null; // { node, ring, near }

  function place() {
    if (!open) return;
    const { node, ring, near } = open;
    const box = near?.isConnected ? near.getBoundingClientRect() : null;
    const seen = Boolean(box?.width && box.height);
    const { offsetWidth: width, offsetHeight: height } = node;
    const round = seen ? getComputedStyle(near).borderRadius : "";
    node.classList.toggle("near", seen);
    ring.hidden = !seen;
    if (!seen) { node.style.left = node.style.top = ""; return; }
    const left = Math.max(GAP, Math.min(box.left, innerWidth - width - GAP));
    const below = box.bottom + GAP;
    const top = below + height + GAP > innerHeight && box.top - GAP - height > GAP ? box.top - GAP - height : below;
    Object.assign(node.style, { left: `${left}px`, top: `${top}px` });
    Object.assign(ring.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`, borderRadius: round });
  }
  function close() {
    open?.node.remove();
    open?.ring.remove();
    open = null;
  }
  // words : [titre, texte]. step : [1, 3]. actions : [nom, fonction], la principale en dernier. near : l'élément montré. top : en haut à droite.
  function show({ words: [title, text], step, actions, near = null, top = false }) {
    if (!open && $(".i42-tour")) return; // une autre copie de l'extension la montre déjà
    const held = open?.node.contains(document.activeElement); // au clavier, on reste dans la carte
    if (!open) {
      const node = el("section", "i42-tour", null, { "aria-live": "polite" });
      const ring = el("div", "i42-tour-ring", null, { "aria-hidden": "true" });
      open = { node, ring };
      document.documentElement.append(ring, node); // hors de <body> : le profil v3 redessine le sien
    }
    const { node } = open;
    open.near = near;
    node.classList.toggle("top", top);
    node.setAttribute("aria-label", title);
    const buttons = actions.map(([name, run], i) => button(i === actions.length - 1 ? "main" : "", name, run));
    node.replaceChildren(
      el("strong", "", title), el("p", "", text),
      el("footer", "", [...(step ? [el("span", "", step.join(" / "))] : []), ...buttons]),
    );
    place();
    if (held) buttons.at(-1)?.focus();
  }
  addEventListener("resize", place);
  addEventListener("scroll", place, { capture: true, passive: true });

  // « v3 », gardé dans ce navigateur. old : dernière fois que l'ancien accueil s'est ouvert. left : retour demandé. stay : « rester sur la v3 ».
  const read = (then) => chrome.storage.sync.get({ on: true, lang: "" }, ({ on, lang }) => {
    const { TEXTS, pick } = globalThis.I42_LANGS;
    chrome.storage.local.get({ v3: {}, tour: null }, ({ v3, tour }) => then({ on, v3, tour, texts: TEXTS[pick(lang, chrome.i18n.getUILanguage())] }));
  });
  const note = (change) => chrome.storage.local.get({ v3: {} }, ({ v3 }) => chrome.storage.local.set({ v3: { ...v3, ...change } }));
  const WAIT = 10 * 6e4; // le site dit que le changement peut prendre quelques minutes
  const leaving = ({ left = 0 }) => Date.now() - left < WAIT;
  const HOME = "https://profile.intra.42.fr/";
  const goHome = (texts) => show({ words: texts.tour.wait, actions: [[texts.tour.home, () => location.assign(HOME)]] });

  I42.tour = { show, close, place, read, note, leaving, goHome, isOpen: () => Boolean(open) };
})();
