// Arrivée sur un profil : la scène. Une couche plein écran que la souris traverse, un seul effet à la fois, et un nettoyage garanti.
//   I42.arrive.add("mercure", { time: 1500, prepare: (couche) => ({ ready, start: (S) => (p) => dessiner, close }) })
//   time : durée en ms à vitesse normale ; prepare rend null quand la machine ne peut pas : la page s'affiche alors sans arrivée.
(() => {
  const I42 = globalThis.I42;
  const { $$, el, calm } = I42.dom;
  const root = document.documentElement;
  const LIMIT = 3800; // ms : passé ce temps, la page est libre, quoi qu'il arrive
  const PATIENCE = 250; // ms : attente de la page, au plus ; elle finit de se charger sous l'arrivée
  const TOO_SLOW = 600; // ms : dessin toujours pas compilé, on montre la page sans arrivée
  const BUILDING = 1100; // ms : pareil, quand il est compilé et finit de construire ses pièces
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
  // Prête : le dessin est compilé, la page est lue et les cartes ont eu trois images pour se placer.
  function ready(item) {
    const spent = performance.now() - item.from;
    if (document.readyState !== "loading") item.frames += 1;
    if (spent < (item.soft ? FADE : 0) || !item.kit.ready()) return false;
    if (!item.wait || spent > PATIENCE) return true;
    return item.frames > 3;
  }
  function begin(item) {
    const speed = Math.max(40, Math.min(200, I42.fx.more("arriveSpeed", 100))) / 100;
    item.length = Math.min(shows[item.name].time / speed, LIMIT - 60 - (performance.now() - item.from));
    item.scene = sceneOf(item.length);
    item.started = true;
    item.onStart?.();
    item.draw = item.kit.start(item.scene);
  }
  function step(item, ms) {
    if (run !== item) return false;
    try {
      if (!item.started) {
        if (!ready(item)) { if (performance.now() - item.from > (item.kit.building?.() ? BUILDING : TOO_SLOW)) stop(); return true; }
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
    const item = run = { name, layer, kit, wait, soft, onStart, onHidden, from: performance.now(), time: 0, frames: 0, after: [kit.close], started: false };
    root.dataset.i42Arriving = "";
    document.body.append(layer);
    if (soft) layer.animate({ opacity: [0, 1] }, { duration: FADE, fill: "backwards" });
    const guard = setTimeout(() => { if (run === item) stop(); }, LIMIT);
    const unloop = I42.fx.loop((_, ms) => step(item, ms));
    item.after.push(() => clearTimeout(guard), unloop);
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

  I42.arrive = { focus, add: (name, show) => { shows[name] = show; }, play, stop, playing: () => run?.name ?? "", waiting: () => !!run && !run.started };
})();
