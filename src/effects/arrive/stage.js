// Arrivée sur un profil : la scène. Une couche plein écran que la souris traverse, un seul effet à la fois, et un nettoyage garanti.
//   I42.arrive.add("mercure", { time: 1500, prepare: (couche) => ({ ready, start: (S) => (p) => dessiner, close }) })
//   time : durée en ms à vitesse normale ; prepare rend null quand la machine ne peut pas : la page s'affiche alors sans arrivée.
(() => {
  const I42 = globalThis.I42;
  const { $$, el, calm } = I42.dom;
  const root = document.documentElement;
  const LIMIT = 3800; // ms : passé ce temps après son départ, la page est libre, quoi qu'il arrive
  const PATIENCE = 3500; // ms : attente d'une page calme, au plus ; ensuite elle part quand même
  const TOO_SLOW = 4500; // ms : dessin toujours pas prêt, on montre la page sans arrivée
  const LOADED = 1200; // ms après la lecture de la page : on n'attend plus ses dernières images
  const CALM = 8; // images de suite à l'heure : la page a fini ses gros calculs
  const ON_TIME = 34; // ms entre deux images, au plus, pour être « à l'heure »
  const NOISE = 150; // ms : l'élan du défilement d'avant ne la coupe pas
  const FADE = 170; // ms : la couche se pose en douceur sur une page déjà affichée
  const shows = {};
  let run = null; // l'arrivée en cours

  // ---------- La page ----------
  // La photo de la personne, sinon le milieu de l'écran.
  function focus() {
    // La photo dans son cadre d'abord : l'arrivée doit finir à la taille exacte du cadre.
    const boxes = [...$$(".profile-banner .f-photo"), ...$$(".profile-banner :is(.user-image, .v-photo), .profile-mobile-image")].map((node) => node.getBoundingClientRect());
    const box = boxes.find(({ x, y, width, height }) => width > 24 && height > 24 && y + height / 2 > 0 && y + height / 2 < innerHeight && x < innerWidth && x + width > 0);
    return box ? { x: box.x + box.width / 2, y: box.y + box.height / 2, r: Math.min(box.width, box.height) / 2 } : { x: innerWidth / 2, y: innerHeight * 0.45, r: Math.min(innerWidth, innerHeight) * 0.12 };
  }
  function sceneOf(length) {
    const [w, h] = [innerWidth, innerHeight];
    return { w, h, length, focus, far: (x, y) => Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) }; // far : du point au coin le plus loin
  }

  // ---------- Jouer ----------
  // Prête : le dessin est construit et la page a fini de travailler. Partir avant, c'est saccader : l'intra bloque la page jusqu'à 2 secondes
  // en se chargeant. En attendant, la couche cache la page, et l'arrivée se joue ensuite aussi bien que dans « Customize ».
  function ready(item) {
    const now = performance.now(), spent = now - item.from;
    item.calm = now - item.seen < ON_TIME ? item.calm + 1 : 0;
    item.seen = now;
    if (document.readyState !== "loading") item.read ??= now;
    if (spent < (item.soft ? FADE : 0) || !(item.built ||= item.kit.ready())) return false;
    if (!item.wait || spent > PATIENCE) return true;
    const loaded = document.readyState === "complete" || now - item.read > LOADED;
    return loaded && item.calm >= CALM;
  }
  // Le filet de sécurité, même si plus aucune image n'est dessinée.
  function guard(item, ms) {
    clearTimeout(item.guard);
    item.guard = setTimeout(() => { if (run === item) stop(); }, ms);
  }
  function begin(item) {
    const speed = Math.max(40, Math.min(200, I42.fx.more("arriveSpeed", 100))) / 100;
    item.length = Math.min(shows[item.name].time / speed, LIMIT - 60);
    item.scene = sceneOf(item.length);
    item.started = true;
    guard(item, LIMIT);
    item.onStart?.();
    item.draw = item.kit.start(item.scene);
  }
  function step(item, ms) {
    if (run !== item) return false;
    try {
      if (!item.started) {
        if (!ready(item)) return true;
        begin(item);
      }
      // Une image en retard ralentit l'effet au lieu d'en sauter un morceau.
      item.time += Math.min(ms, 50);
      const p = item.time / item.length;
      if (p >= 1) { stop(); return false; }
      item.draw(p);
      return true;
    } catch (error) { stop(); console.debug("Intra Refresh", item.name, error); return false; }
  }

  // wait : attendre que la page soit prête. soft : la page est déjà à l'écran. onStart, onHidden : pour start.js.
  function play(name, { wait = false, soft = false, onStart, onHidden } = {}) {
    stop();
    if (!Object.hasOwn(shows, name) || !document.body || document.hidden || calm() || !I42.state.on) return;
    const layer = el("div", `i42-arrive a-${name}`, "", { "aria-hidden": "true" });
    const kit = shows[name].prepare(layer);
    if (!kit) return;
    const item = run = { name, layer, kit, wait, soft, onStart, onHidden, from: performance.now(), time: 0, seen: 0, calm: 0, built: false, after: [kit.close], started: false };
    root.dataset.i42Arriving = "";
    root.append(layer); // après <body> : posée avant le contenu, son départ ferait recalculer toute la page, juste quand elle se découvre
    if (soft) layer.animate({ opacity: [0, 1] }, { duration: FADE, fill: "backwards" });
    guard(item, TOO_SLOW);
    const unloop = I42.fx.loop((_, ms) => step(item, ms));
    item.after.push(() => clearTimeout(item.guard), unloop);
    listen(item);
  }
  function stop() {
    const item = run;
    if (!item) return;
    run = null;
    delete root.dataset.i42Arriving;
    for (const fn of item.after) try { fn(); } catch {}
    item.layer.remove();
  }

  // ---------- Un geste la termine ----------
  function listen(item) {
    const off = new AbortController();
    const quiet = { capture: true, passive: true, signal: off.signal };
    item.after.push(() => off.abort());
    let rolled = 0;
    addEventListener("keydown", (e) => { if (!e.repeat && !["Meta", "Control", "Alt", "Shift"].includes(e.key)) stop(); }, quiet); // ⌘ seule : on vient de recharger
    addEventListener("wheel", (e) => { if (performance.now() - item.from > NOISE && (rolled += Math.abs(e.deltaY)) > 40) stop(); }, quiet);
    for (const name of ["pointerdown", "touchmove"]) addEventListener(name, stop, quiet);
    addEventListener("resize", () => { if (item.scene && (innerWidth !== item.scene.w || innerHeight !== item.scene.h)) stop(); }, quiet);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) return; stop(); if (!item.started) item.onHidden?.(); }, quiet);
  }

  I42.arrive = { focus, add: (name, show) => { shows[name] = show; }, play, stop, playing: () => run?.name ?? "", building: () => !!run && !run.built };
})();
