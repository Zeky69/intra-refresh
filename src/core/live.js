// Effets et décoration : démarre ce qui est choisi, arrête ce qui ne l'est plus, et prête une seule boucle d'animation à tout le monde.
//   I42.fx.add("bg", { courants: () => { …; return arrêter; } })      un effet de la liste shared/effects.js
//   I42.deco.watch("stickers", (valeur) => { …; return arrêter; })    les autocollants et le dessin : les tiens, ou ceux de la personne visitée
// Le démarrage attend que <body> existe. Quand la valeur change, « arrêter » est appelé, puis le nouveau démarrage.
(() => {
  const I42 = globalThis.I42;
  const { state } = I42;
  const { visit } = I42.settings;
  const { calm } = I42.dom;
  const FX = globalThis.I42_FX;
  const root = document.documentElement;

  // ---------- Valeurs portées ----------
  // Chez quelqu'un qui partage son style, « state.fx » contient déjà ses effets : fond, cadre, souris… Tu vois son profil comme il l'a fait.
  const known = Object.fromEntries(FX.map(({ key, options }) => [key, new Set(options.map(([value]) => value))]));
  const effectOf = (key) => (state.on && known[key].has(state.fx?.[key]) ? state.fx[key] : "");
  // Figé par la personne (réglage nameStill, frameStill…), ou par son ordinateur, qui demande moins de mouvement.
  const STILL = ["bg", "cover", "frame", "name"];
  const still = (key) => calm() || Boolean(state.fx?.[`${key}Still`]);
  // Un détail d'effet (couleur, vitesse, taille…), ou sa valeur de départ.
  const moreOf = (key, otherwise) => state.fx?.[key] ?? otherwise;
  // Sur le profil d'une autre personne : ce qu'elle montre, jamais ce qui est à toi.
  const own = (key) => state.deco?.[key];
  const elsewhere = () => Boolean(visit.guest) || (I42.settings.onProfile && !(I42.mine ?? I42.onMyProfile)());
  const shown = (key) => (!state.on ? undefined : elsewhere() ? visit.more?.[key] : own(key));

  // ---------- Démarrer et arrêter ----------
  const watched = []; // { read, start, now, stop }
  const text = (value) => JSON.stringify(value) ?? "";
  function check(item) {
    const value = item.read();
    const next = text(value);
    if (next === item.now) return;
    if (item.stop) { const { stop } = item; item.stop = null; try { stop(); } catch (error) { console.debug("Intra Refresh", error); } }
    item.now = next;
    if (!value) return;
    try { item.stop = item.start(value) || null; } catch (error) { console.debug("Intra Refresh", item.name, error); }
  }
  function sync() {
    const words = FX.flatMap(({ key }) => (effectOf(key) ? [`${key}-${effectOf(key)}`] : [])).join(" ");
    if (words) { if (root.dataset.i42Fx !== words) root.dataset.i42Fx = words; } else delete root.dataset.i42Fx;
    const quiet = STILL.filter((key) => effectOf(key) && state.fx[`${key}Still`]).join(" ");
    if (quiet) { if (root.dataset.i42Still !== quiet) root.dataset.i42Still = quiet; } else delete root.dataset.i42Still;
    // Des cartes un peu transparentes, pour voir le fond au travers.
    const see = effectOf("bg") && state.fx.seeCards;
    root.toggleAttribute("data-i42-see", Boolean(see));
    if (see) root.style.setProperty("--i-see", `${see}%`); else root.style.removeProperty("--i-see");
    paint.cache = null;
    if (document.body) for (const item of watched) check(item);
  }
  function watch(name, read, start) {
    const item = { name, read, start, now: "", stop: null };
    watched.push(item);
    if (document.body) check(item);
  }
  const detail = (name, read, start) => watch(`fx ${name}`, read, start);
  // Un effet repart quand un de ses détails change : bg suit bgColor, bgSpeed…
  // Sauf les détails de « live » : l'effet les suit tout seul, sans repartir de zéro.
  const detailsOf = (key, live) => Object.entries(state.fx ?? {}).filter(([name]) => name.length > key.length && name.startsWith(key) && !live.includes(name)).sort();
  const add = (key, starts, live = []) => watch(`fx ${key}`, () => (Object.hasOwn(starts, effectOf(key)) ? [effectOf(key), detailsOf(key, live)] : ""), ([value]) => starts[value]());

  // ---------- Une seule boucle ----------
  const running = new Set();
  let frame = 0;
  function turn(now) {
    frame = 0;
    for (const item of running) {
      if (now - item.last < item.wait) continue;
      const step = Math.min(100, item.last ? now - item.last : 16);
      item.last = now;
      try { if (item.fn(now, step) === false) running.delete(item); } catch (error) { running.delete(item); console.debug("Intra Refresh", error); }
    }
    ask();
  }
  const ask = () => { if (!frame && running.size && !document.hidden) frame = requestAnimationFrame(turn); };
  document.addEventListener("visibilitychange", ask);
  // fn(maintenant, durée) à chaque image, au plus « fps » par seconde ; rend de quoi arrêter. fn peut aussi rendre false. Rien ne tourne dans un onglet caché.
  function loop(fn, fps = 60) {
    const item = { fn, wait: fps >= 60 ? 0 : 1000 / fps - 2, last: 0 };
    running.add(item);
    ask();
    return () => running.delete(item);
  }

  // ---------- Souris et couleurs ----------
  const mouse = { x: -1e4, y: -1e4, inside: false }; // place dans la fenêtre
  addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") Object.assign(mouse, { x: e.clientX, y: e.clientY, inside: true }); }, { passive: true, capture: true });
  root.addEventListener("pointerleave", () => { mouse.inside = false; });
  // Les couleurs du style porté, lisibles par un canvas : { ink, soft, bg, card, raise, line, accent } en « rgb(…) », et light.
  // paint("bgColor") : les mêmes, avec cette couleur choisie à la place de « accent ».
  function paint(key = "") {
    const base = paint.cache ?? colours();
    const own = key && state.fx?.[key];
    if (!own) return base;
    const rgb = [1, 3, 5].map((at) => parseInt(own.slice(at, at + 2), 16)).join(" ");
    return (base[own] ??= { ...base, accent: `rgb(${rgb} / 1)`, of: (name, alpha = 1) => (name === "accent" ? `rgb(${rgb} / ${alpha})` : base.of(name, alpha)) });
  }
  function colours() {
    const probe = document.createElement("i");
    probe.style.display = "none";
    (document.body ?? root).append(probe);
    const read = (name) => { probe.style.color = `color-mix(in srgb, var(--i-${name}) 100%, transparent)`; return getComputedStyle(probe).color; };
    const pen = paint.pen ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const rgb = (color) => { pen.clearRect(0, 0, 1, 1); pen.fillStyle = color; pen.fillRect(0, 0, 1, 1); return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3); };
    const parts = Object.fromEntries(["ink", "soft", "bg", "card", "raise", "line", "accent"].map((name) => [name, rgb(read(name))]));
    probe.remove();
    const cache = { light: root.classList.contains("i42-light"), of: (name, alpha = 1) => `rgb(${parts[name].join(" ")} / ${alpha})` };
    for (const name in parts) cache[name] = cache.of(name);
    return (paint.cache = cache);
  }
  // Une toile qui couvre la fenêtre et ne reçoit jamais la souris. redraw(ctx, largeur, hauteur) après chaque changement de taille.
  function canvas(className, redraw = () => {}) {
    const node = I42.dom.el("canvas", className, "", { "aria-hidden": "true" });
    const ctx = node.getContext("2d");
    const size = () => {
      const ratio = Math.min(2, devicePixelRatio || 1);
      const [w, h] = [innerWidth, innerHeight];
      Object.assign(node, { width: Math.round(w * ratio), height: Math.round(h * ratio) });
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      redraw(ctx, w, h);
    };
    document.body.append(node);
    size();
    addEventListener("resize", size);
    return { node, ctx, remove: () => { removeEventListener("resize", size); node.remove(); } };
  }

  I42.fx = { of: effectOf, more: moreOf, add, detail, loop, mouse, paint, canvas, calm, still, sync };

  // ---------- Autocollants et dessin ----------
  // En cours de « Customize », un changement passe par l'historique (Undo, Cancel). Rangés à part : trop gros pour le stockage synchronisé du navigateur.
  function set(key, value, tag) {
    const { [key]: gone, ...rest } = state.deco ?? {};
    const deco = Object.keys(value ?? {}).length ? { ...rest, [key]: value } : rest;
    if (I42.board?.state.edit) return I42.board.wear({ deco }, tag);
    state.deco = deco;
    chrome.storage.local.set({ deco });
    I42.theme.apply();
  }
  I42.deco = { shown, set, watch: (key, start) => watch(`deco ${key}`, () => shown(key), start) };

  sync();
  if (!document.body) {
    const wait = new MutationObserver(() => { if (document.body) { wait.disconnect(); sync(); } });
    wait.observe(root, { childList: true });
  }
})();
