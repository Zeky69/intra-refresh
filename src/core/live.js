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
    root.toggleAttribute("data-i42-pointer", Boolean(effectOf("cursor"))); // styles/effects/mouse.css
    if (state.on) I42.late.need(I42.late.more(elsewhere() ? visit.more : state.deco));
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
  // Une image coûte plus que le script qui la prépare : le navigateur recalcule les styles, repeint, et suit au passage toutes les
  // animations de la page. « load » est ce prix entier, en ms. Sur une machine lente ou avec beaucoup d'effets, les dessins du décor
  // espacent leurs images : ils ne prennent jamais plus d'un cinquième du temps. Ce qui suit la souris (sans « fps ») n'attend pas.
  // Un dessin prévu à 60 images par seconde (cadre en 3D) en garde au moins 25 : moins, un feu paraît figé.
  const [SHARE, SLOWEST, SMOOTH, TOGETHER] = [5, 200, 40, 14];
  const running = new Set(); // { fn, least, before, last : sa dernière image, told : l'heure qu'on lui a donnée }
  let [frame, nap, load, began, ready] = [0, 0, 0, 0, false];
  const early = (wait) => Math.min(TOGETHER, wait * 0.4);
  const waitOf = ({ least }) => (least ? Math.max(least, Math.min(least < 20 ? SMOOTH : SLOWEST, load * SHARE)) : 0);

  // Appelle ceux dont c'est l'heure, ou presque : dessinés ensemble, ils ne réveillent pas la page une fois par effet.
  function play(before, now) {
    let drawn = false;
    for (const item of running) {
      const wait = waitOf(item);
      if (item.before !== before || now - item.last < wait - early(wait)) continue;
      const step = Math.min(SLOWEST, item.told ? now - item.told : 16);
      item.last = item.told = now;
      drawn = true;
      try { if (item.fn(now, step, step - Math.max(16, wait)) === false) running.delete(item); } catch (error) { running.delete(item); console.debug("Intra Refresh", error); }
    }
    return drawn;
  }
  function turn(now) {
    frame = 0;
    const started = performance.now();
    if (ready) for (const item of running) if (item.before && item.last > now - 14) item.last = now; // calé sur l'image, pas sur la minuterie
    if (play(false, now) || ready) began = started;
    ready = false;
    after.port2.postMessage(0);
  }
  const after = new MessageChannel(); // son message passe juste après le dessin de l'image
  after.port1.onmessage = () => {
    if (began) { const price = Math.min(100, performance.now() - began); load += (price - load) * (price > load ? 0.3 : 0.1); }
    began = 0;
    ask();
  };
  // Avancer une animation CSS pendant l'image ferait recalculer les styles deux fois : « before » le fait juste avant.
  function go() {
    nap = 0;
    ready = play(true, performance.now() + 8) || ready;
    frame = requestAnimationFrame(turn);
  }
  // Entre deux dessins, la page dort : demander chaque image pour ne rien y faire la réveillerait 60 ou 120 fois par seconde.
  function ask() {
    clearTimeout(nap);
    nap = 0;
    if (frame || !running.size || document.hidden) return;
    const now = performance.now();
    let rest = Infinity;
    for (const item of running) rest = Math.min(rest, item.last + waitOf(item) - now);
    if (rest > TOGETHER) nap = setTimeout(go, rest - 8);
    else go();
  }
  document.addEventListener("visibilitychange", ask);
  // fn(maintenant, durée, retard) au plus « fps » fois par seconde, ou à chaque image de l'écran sans « fps » (ce qui suit la souris) ;
  // rend de quoi arrêter. fn peut aussi rendre false. Rien ne tourne dans un onglet caché.
  function loop(fn, fps = Infinity, before = false) {
    const item = { fn, least: 1000 / fps, last: 0, told: 0, before };
    running.add(item);
    // Pas tout de suite : celui qui appelle n'a pas encore reçu de quoi arrêter.
    queueMicrotask(ask);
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
