// Signatures : les pose autour de la photo (cadre) et sur tout l'écran (arrivée). Une seule horloge : l'arrivée finit là où le cadre continue.
(() => {
  const I42 = globalThis.I42;
  const { $, el } = I42.dom;
  const { all, tools: { clamp, seg } } = I42.signature;
  const root = document.documentElement;
  const clock = () => (performance.now() / 1000) % 1200;

  // Une couleur choisie, en lumière linéaire. Sans choix, la matière garde sa couleur à elle.
  function tint(key) {
    const own = I42.fx.more(key);
    return own ? [...[1, 3, 5].map((at) => (parseInt(own.slice(at, at + 2), 16) / 255) ** 2.2), 1] : [0, 0, 0, 0];
  }
  // Ce que reçoit un dessin : tailles en pixels de la toile, uniformes communs prêts.
  function scene(G, color, more) {
    const s = { look: { x: 0, y: 0 }, force: 1, p: 1, t: 0, dt: 1 / 60, length: 1, ...more };
    s.base = (uniforms, spot = s.spot) => ({ uT: s.t, uP: s.p, uSpot: [spot.x, s.h - spot.y, spot.r], uTint: color, uMouse: [s.look.x, s.look.y], ...(G.images.studio ? { uStudio: G.images.studio } : {}), ...uniforms });
    return s;
  }

  // Un design aux nombreuses pièces (run.ready) les construit un peu à chaque image. L'arrivée passe d'abord ; combien de ms pour les autres :
  I42.signature.pace = () => (I42.arrive.waiting() ? 0 : I42.arrive.playing() ? 4 : 8);

  // ---------- Le cadre ----------
  const live = new Set();
  const force = () => clamp(I42.fx.more("frameSize", 100) / 100, 0.6, 1.4);
  function open(name) {
    const canvas = el("canvas", "f-3d", "", { "data-soft": "1" });
    const G = I42.gl.open(canvas, { light: I42.fx.paint().light });
    if (!G) return null;
    const design = all[name], item = { name, canvas, G, scale: 1, slow: 0, last: 0, box: null, seen: true, still: false, from: 0 };
    let run = null;
    try { run = design.make(G, "frame"); } catch (error) { console.debug("Intra Refresh", name, error); return null; }
    const watch = new IntersectionObserver((entries) => { item.seen = entries.at(-1).isIntersecting; }); // la dernière nouvelle : une page occupée en reçoit plusieurs d'un coup, et la première fige le cadre
    watch.observe(canvas);
    item.close = () => { live.delete(item); watch.disconnect(); unloop(); G.close(); canvas.remove(); };
    canvas.addEventListener("webglcontextlost", () => { const { box } = item; item.close(); box?.classList.add("f-flat"); });

    let s = null, checked = -1e9;
    function measure(now) {
      if (now - checked < 400) return;
      checked = now;
      item.place = canvas.getBoundingClientRect(); // pas à chaque image : le lire oblige à recalculer les styles
      const wide = item.box?.isConnected ? $(".f-photo", item.box).offsetWidth : 0;
      if (!wide) { s = null; return; }
      const size = Math.round(wide * design.span), px = Math.max(48, Math.round(size * Math.min(2, devicePixelRatio || 1) * (design.fine ?? 1) * item.scale));
      canvas.style.width = canvas.style.height = `${size}px`;
      if (canvas.width !== px) canvas.width = canvas.height = px;
      G.size(px, px);
      s = scene(G, tint("frameColor"), { kind: "frame", w: px, h: px, far: px, spot: { x: px / 2, y: px / 2, r: (wide / size) * px / 2 }, look: s?.look ?? { x: 0, y: 0 }, force: force() });
    }
    function draw(now, ms, late) {
      if (!canvas.isConnected) return;
      if (!item.seen || item.still || !G.settled() || run.ready && !run.ready(I42.signature.pace())) return;
      measure(now);
      if (!s) return;
      // Une machine lente reçoit une image un peu moins fine, puis moins d'images.
      item.slow = late > 14 ? item.slow + 1 : Math.max(0, item.slow - 0.5);
      if (item.slow > 24 && item.scale > 0.5) { item.scale *= 0.8; item.slow = 0; checked = -1e9; }
      const { mouse } = I42.fx, box = item.place, quiet = I42.fx.still("frame");
      const want = mouse.inside && !quiet ? { x: clamp((mouse.x - box.x - box.width / 2) / 500, -1, 1), y: clamp((box.y + box.height / 2 - mouse.y) / 400, -1, 1) } : { x: 0, y: 0 };
      const ease = 1 - Math.exp(-ms / 140);
      s.look = { x: s.look.x + (want.x - s.look.x) * ease, y: s.look.y + (want.y - s.look.y) * ease };
      const steps = !item.from && design.warm ? 60 : 1; // un feu ne démarre pas éteint
      item.from ||= now;
      for (let i = steps; i > 0; i--) { s.t = quiet ? 3 : clock() - (i - 1) / 30; s.dt = steps > 1 ? 1 / 30 : Math.min(ms, 50) / 1000; run(s); }
      canvas.classList.add("on");
      item.still = quiet;
    }
    const unloop = I42.fx.loop(draw, 60);
    item.refresh = () => { checked = -1e9; item.still = false; };
    live.add(item);
    return item;
  }
  // Appelé par frame/start.js : la toile déjà ouverte passe d'une photo redessinée à l'autre.
  function dress(box, name) {
    if (!all[name]) return;
    let item = [...live].find((one) => one.name === name && !one.canvas.isConnected) ?? [...live].find((one) => one.name === name && !one.box?.isConnected);
    if (!item && live.size > 1) return void box.classList.add("f-flat"); // deux photos à la fois, pas plus
    item ??= open(name);
    if (!item) return void box.classList.add("f-flat");
    item.box = box;
    item.refresh();
    box.append(item.canvas);
  }
  const undress = () => { for (const item of [...live]) item.close(); };

  // ---------- L'arrivée ----------
  const MOST = 1.5e6; // pixels : au-delà, l'œil ne voit plus la différence, la carte graphique si
  function prepare(name, layer) {
    const design = all[name], canvas = el("canvas", "a-3d");
    const G = I42.gl.open(canvas, { light: false });
    if (!G) return null;
    layer.style.background = design.ground;
    layer.append(canvas);
    let run = null, lost = false;
    canvas.addEventListener("webglcontextlost", () => { lost = true; });
    try { run = design.make(G, "arrive"); } catch (error) { console.debug("Intra Refresh", name, error); return null; }
    root.dataset.i42Signature = ""; // le cadre attend dessous, caché
    let scale = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(MOST / (innerWidth * innerHeight)));
    // Les pièces se construisent dès que la page est lue : il faut savoir où est la photo.
    const from = performance.now();
    function ready() {
      if (!G.settled()) return false;
      if (!run.ready) return true;
      if (!G.plan && document.readyState === "loading" && performance.now() - from < 120) return false;
      const at = G.plan ? null : I42.arrive.focus();
      G.plan ??= { w: Math.round(innerWidth * scale), h: Math.round(innerHeight * scale), spot: { x: at.x * scale, y: at.y * scale, r: at.r * scale } };
      return run.ready(20); // l'écran est couvert : on peut avancer d'un bon pas
    }
    function start(S) {
      let spot = S.focus(), looked = 0;
      const color = tint("arriveColor");
      let s = null, last = 0, late = 0, count = 0;
      const aim = () => ({ far: S.far(spot.x, spot.y) * scale, spot: { x: spot.x * scale, y: spot.y * scale, r: spot.r * scale } });
      function size() {
        const [w, h] = [Math.round(S.w * scale), Math.round(S.h * scale)];
        Object.assign(canvas, { width: w, height: h });
        G.size(w, h);
        s = scene(G, color, { kind: "arrive", w, h, ...aim(), length: S.length / 1000 });
      }
      size();
      G.plan ??= { w: s.w, h: s.h, spot: { ...s.spot } };
      let first = true;
      return (p) => {
        if (lost) throw new Error("carte graphique perdue");
        const now = performance.now(), ms = last ? now - last : 16;
        last = now;
        // Trop lent : l'image devient moins fine, l'animation reste fluide.
        if (count++ > 2) late += ms > 24 ? 1 : -0.4;
        if (late > 3 && scale > 0.45) { scale *= 0.78; late = 0; size(); }
        // La page finit de se placer dessous : l'arrivée suit la photo, pour finir pile dans le cadre.
        if (now - looked > 100 && p < 0.7) {
          looked = now;
          const next = S.focus();
          if (Math.hypot(next.x - spot.x, next.y - spot.y, next.r - spot.r) > 1) { spot = next; Object.assign(s, aim()); }
        }
        s.p = p; s.t = clock(); s.dt = Math.min(ms, 50) / 1000;
        run(s);
        if (first) { first = false; layer.style.background = "none"; }
        // Le cadre reparaît dessous pendant que l'arrivée s'efface.
        if (p > 0.88) delete root.dataset.i42Signature;
        canvas.style.opacity = 1 - seg(p, 0.92, 1);
      };
    }
    return { ready, building: () => !!run.ready && G.settled(), start, close: () => { delete root.dataset.i42Signature; G.close(); } };
  }
  for (const [name, { time }] of Object.entries(all)) I42.arrive.add(name, { time, prepare: (layer) => prepare(name, layer) });

  Object.assign(I42.signature, { dress, undress, scene, tint });
})();
