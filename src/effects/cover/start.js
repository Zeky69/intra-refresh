// Bannières dessinées : pose le dessin choisi (réglage fx.cover) derrière le contenu de la bannière, et le refait quand
// les données, la taille ou le contenu changent. Le dessin s'assombrit autour des textes : on les lit partout, et le reste garde ses couleurs.
(() => {
  const I42 = globalThis.I42;
  const { $, el, svg, calm } = I42.dom;
  const { covers } = I42;
  // Les données qu'il faut attendre avant de dessiner ; les autres bannières n'ont besoin que du login.
  const NEEDS = {
    cretes: ["days"], spectre: ["days"], ville: ["projects"], astres: ["projects"], billet: ["trip"], code: ["projects", "trip"],
    heure: ["hour"], saisons: ["month"],
  };
  const PATIENCE = 2500; // au-delà, on dessine sans les données qui manquent
  let active = null; // { name, box, key, since, watcher, timer, last }

  // ---------- Ce que le contenu occupe ----------
  const SOLID = ".user-image, .v-photo";
  const OBJECTS = "select, .i42-line, .v-bar, .icon, .coalition-flag-mini";
  function zonesOf(banner) {
    const frame = banner.getBoundingClientRect();
    const zones = [];
    const add = (rect, solid) => {
      if (rect.width < 2 || rect.height < 2) return;
      zones.push({ x: Math.round(rect.left - frame.left), y: Math.round(rect.top - frame.top), w: Math.round(rect.width), h: Math.round(rect.height), solid });
    };
    const walker = document.createTreeWalker(banner, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => (node.data.trim() && !node.parentElement.closest(".i42-cover, .i42-tools, option") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
    });
    const range = document.createRange();
    while (walker.nextNode()) {
      range.selectNodeContents(walker.currentNode);
      for (const rect of range.getClientRects()) add(rect, false);
    }
    for (const node of banner.querySelectorAll(OBJECTS)) add(node.getBoundingClientRect(), false);
    for (const node of banner.querySelectorAll(SOLID)) add(node.getBoundingClientRect(), true);
    return zones;
  }

  // ---------- Dessiner ----------
  const stop = (offset, color, opacity) => svg("stop", { offset, "stop-color": color, "stop-opacity": opacity });
  const defs = () => svg("defs", {}, [
    svg("radialGradient", { id: "i42-cv-halo" }, [stop(0, "var(--cv-accent)", 0.32), stop(1, "var(--cv-accent)", 0)]),
    svg("linearGradient", { id: "i42-cv-glow", x1: 0, y1: 0, x2: 0, y2: 1 }, [
      stop(0, "color-mix(in oklab, var(--cv-accent) 42%, var(--cv-base))", 1), stop(0.8, "var(--cv-base)", 1),
    ]),
    svg("linearGradient", { id: "i42-cv-spray", x1: 0, y1: 0, x2: 1, y2: 0 }, [stop(0, "var(--cv-accent)", 0.5), stop(0.7, "var(--cv-accent)", 1)]),
  ]);
  // node.above : déjà placé dans un vide, donc dessiné par-dessus l'ombre.
  const shade = (zones) => svg("g", { class: "i42-cover-shade" }, I42.coverMath.blocksOf(zones, 26, 22)
    .map(({ x, y, w, h }) => svg("rect", { x, y, width: w, height: h, rx: 24 })));

  function paint(banner, d) {
    const [w, h] = [banner.clientWidth, banner.clientHeight];
    if (!w || !h) return;
    const zones = zonesOf(banner);
    const nodes = covers.draw[active.name](d, { w, h, zones });
    const drawing = svg("svg", { viewBox: `0 0 ${w} ${h}`, width: w, height: h, class: "i42-cover-art" }, [defs(), ...nodes.filter((node) => !node.above), shade([...zones, ...nodes.flatMap((node) => node.area ?? [])]), ...nodes.filter((node) => node.above)]);
    const old = $("svg", active.box);
    active.box.replaceChildren(...(old && !calm() ? [old] : []), drawing);
    for (const node of nodes) node.fit?.();
    if (old && !calm()) {
      drawing.classList.add("i42-cover-in");
      setTimeout(() => old.remove(), 420);
    }
  }

  // Le contenu de la bannière et les réglages de sa carte : quand ils changent, les textes ont bougé.
  function looksOf(banner) {
    const { i42Hide = "", i42Size = "" } = banner.closest("[data-i42-card]")?.dataset ?? {};
    return [banner.clientWidth, banner.clientHeight, banner.dataset.i42View, $(":scope > .i42-view", banner)?.className, i42Hide, i42Size, document.documentElement.dataset.i42Look, I42.logtime ? 1 : 0];
  }
  function check() {
    if (!active) return;
    const banner = $(".profile-item > .profile-banner") ?? $(".profile-banner:not(.i42-fake)");
    if (!banner) return;
    if (active.box.parentElement !== banner) {
      banner.append(active.box);
      active.watcher.disconnect();
      active.watcher.observe(banner);
    }
    const d = covers.read(banner, NEEDS[active.name] ?? []);
    if (!d.login) return;
    const waiting = d.wait && performance.now() - active.since < PATIENCE;
    if (waiting) { active.timer ??= setTimeout(() => { if (active) { active.timer = null; later(); } }, PATIENCE + 50); return; }
    // Sans compter les lettres du dessin lui-même, sinon il se referait sans fin.
    const key = JSON.stringify([d, looksOf(banner), banner.textContent.length - active.box.textContent.length]);
    if (key === active.key) return;
    active.key = key;
    paint(banner, d);
  }
  // Tout de suite la première fois, puis quatre fois par seconde au plus.
  let queued = 0;
  function later() {
    if (!active || queued) return;
    if (!active.key) return check();
    queued = setTimeout(() => { queued = 0; check(); }, 250);
  }

  function start(name) {
    const root = document.documentElement;
    root.style.setProperty("--cv-pace", I42.fx.more("coverSpeed", 100) / 100);
    active = { name, box: el("div", "i42-cover", "", { "aria-hidden": "true" }), key: "", since: performance.now(), timer: null, watcher: new ResizeObserver(later) };
    const mine = active;
    const clock = ["heure", "saisons"].includes(name) && setInterval(later, 300000); // la page peut rester ouverte longtemps
    later();
    // Les lettres se mesurent avec leur vraie police.
    document.fonts.ready.then(() => { if (active === mine && mine.key) { mine.key = "again"; later(); } });
    return () => {
      mine.watcher.disconnect();
      clearTimeout(mine.timer);
      clearInterval(clock);
      clearTimeout(queued);
      queued = 0;
      mine.box.remove();
      root.style.removeProperty("--cv-pace");
      if (active === mine) active = null;
    };
  }

  I42.onScan(later);
  I42.fx.add("cover", Object.fromEntries(Object.keys(covers.draw).map((name) => [name, () => start(name)])), ["coverColor", "coverStill"]);
  // La couleur seule : le dessin garde sa place et son mouvement. Le drapeau, lui, prend sa couleur dans son dessin.
  I42.fx.detail("cover colour", () => (I42.fx.of("cover") && I42.fx.more("coverColor")) || "", (color) => {
    const root = document.documentElement;
    root.style.setProperty("--cv-seed", color);
    if (active?.name === "drapeau") { active.key = "again"; later(); }
    return () => { root.style.removeProperty("--cv-seed"); if (active?.name === "drapeau") { active.key = "again"; later(); } };
  });
})();
