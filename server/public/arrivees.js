// Les vraies arrivées sur le site : le moteur de l'extension (WebGL) dessine l'arrivée, puis la bannière et le cadre vivants, autour d'une image nette du profil.
//   ARRIVEES.fetch(thème)                      télécharge le code et l'image
//   const show = await ARRIVEES.prepare({ id, mark, place, profile, host, wide, still })     refuse (exception) si la machine ne suit pas : la vidéo prend le relais
//   show.play(fini)                            still : aucune animation, le profil posé
// place : { cover: [x, y, largeur, hauteur], photo: [x, y, diamètre], pose: [x, y, graine] }, en parts du profil (1600 × 900).
(() => {
  const PAGE = { w: 1600, h: 900 }, PATIENCE = 9000, READY = 14;
  const MOST = { arrive: 3.4e6, cover: 2.2e6 }; // pixels dessinés au plus
  const PLAIN = [0, 0, 0, 0]; // pas de couleur choisie : la matière garde la sienne
  const clock = () => (performance.now() / 1000) % 1200;
  const near = (n, low, high) => Math.max(low, Math.min(high, n));
  const frame = () => new Promise(requestAnimationFrame);
  const el = (tag, name) => Object.assign(document.createElement(tag), { className: name });

  // ---------- Télécharger ----------
  const asked = new Map();
  const once = (key, make) => { if (!asked.has(key)) asked.set(key, make().catch((error) => { asked.delete(key); throw error; })); return asked.get(key); };
  const script = (src) => once(src, () => new Promise((done, fail) => { document.head.append(Object.assign(document.createElement("script"), { src, onload: done, onerror: () => fail(new Error(src)) })); }));
  const picture = (src) => once(src, async () => { const image = Object.assign(new Image(), { src, alt: "" }); await image.decode(); return image; });
  const engine = document.currentScript.dataset.engine;
  const fetch_ = async (id, mark) => { const image = picture(`/arrivees/${id}.webp`); await script(`/arrivees/moteur.js?${engine}`); await script(`/arrivees/${id}.js?${mark}`); return image; };

  // ---------- Dessiner ----------
  const mouse = { x: 0, y: 0, inside: false };
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") Object.assign(mouse, { x: e.clientX, y: e.clientY, inside: true }); }, { passive: true });
  document.addEventListener("pointerleave", () => { mouse.inside = false; });

  function sceneOf(G, more) {
    const s = { look: { x: 0, y: 0 }, force: 1, p: 1, t: 0, dt: 1 / 60, length: 1, ...more };
    s.base = (uniforms, spot = s.spot) => ({ uT: s.t, uP: s.p, uSpot: [spot.x, s.h - spot.y, spot.r], uTint: PLAIN, uMouse: [s.look.x, s.look.y], ...(G.images.studio ? { uStudio: G.images.studio } : {}), ...uniforms });
    return s;
  }
  function piece(id, kind, canvas) {
    const G = I42.gl.open(canvas, { light: false });
    if (!G) throw new Error("pas de carte graphique");
    const one = { G, canvas, design: I42.signature.all[id], lost: false, late: 0, scale: 1, s: null };
    canvas.addEventListener("webglcontextlost", () => { one.lost = true; });
    one.run = one.design.make(G, kind);
    one.ready = (ms) => G.settled() && (!one.run.ready || one.run.ready(ms));
    one.close = () => { G.close(); canvas.remove(); };
    return one;
  }
  // Regarde doucement la souris, comme dans l'extension.
  function follow(s, box, ms, calm) {
    const want = mouse.inside && !calm ? { x: near((mouse.x - box.x - box.width / 2) / (box.width * .8), -1, 1), y: near((box.y + box.height / 2 - mouse.y) / (box.height * .9), -1, 1) } : { x: 0, y: 0 };
    const k = 1 - Math.exp(-ms / 200);
    s.look = { x: s.look.x + (want.x - s.look.x) * k, y: s.look.y + (want.y - s.look.y) * k };
  }
  // Une image en retard baisse un peu la définition, jamais la fluidité.
  function pace(one, ms, limit) {
    one.late = ms > limit ? one.late + 1 : Math.max(0, one.late - .4);
    if (one.late < 12 || one.scale <= .5) return false;
    one.scale *= .8; one.late = 0;
    return true;
  }
  const density = () => Math.min(devicePixelRatio || 1, 2);

  let current = null; // le profil vivant à l'écran

  async function prepare({ id, mark, place, profile, host, wide, still = false }) {
    const image = (await fetch_(id, mark)).cloneNode();
    const all = [], parts = { cover: el("canvas", "p-cover"), image: Object.assign(image, { className: "p-page" }), ring: el("canvas", "p-ring") };
    const [cx, cy, cw, ch] = place.cover, [px, py, pd] = place.photo, [rx, ry, seed] = place.pose;
    const pose = (node, x, y, w, h) => Object.assign(node.style, { left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` });
    const group = el("div", "p-group");
    group.append(parts.cover, parts.image, parts.ring);
    profile.append(group);
    const layer = el("div", `arrivee${wide ? " wide" : ""}`), sheet = el("canvas", "");
    layer.append(sheet);
    if (!still) (wide ? document.body : host).append(layer);
    const drop = () => { for (const one of all) one.close(); layer.remove(); group.remove(); };
    try {
      const cover = piece(id, "cover", parts.cover), ring = piece(id, "frame", parts.ring), show = still ? null : piece(id, "arrive", sheet);
      all.push(...[cover, ring, show].filter(Boolean));
      parts.ring.dataset.soft = "1";
      layer.style.background = cover.design.ground;
      const span = cover.design.span * pd;
      pose(parts.cover, cx, cy, cw, ch);
      pose(parts.ring, px - span / 2, py - span * PAGE.w / PAGE.h / 2, span, span * PAGE.w / PAGE.h);

      const size = () => {
        const w = profile.offsetWidth, bw = cw * w, bh = ch * w * PAGE.h / PAGE.w;
        const k = Math.min(density(), Math.sqrt(MOST.cover / (bw * bh))) * cover.scale, W = Math.round(bw * k), H = Math.round(bh * k);
        Object.assign(parts.cover, { width: W, height: H }); cover.G.size(W, H);
        const real = { w: cw * PAGE.w, h: ch * PAGE.h };
        cover.s = sceneOf(cover.G, { kind: "cover", w: W, h: H, far: W, spot: { x: W / 2, y: H / 2, r: H / 2 }, unit: Math.min(real.h, 340, real.w * .62) * (H / real.h), room: { x: rx, y: ry }, seed, look: cover.s?.look });
        const wide_ = span * w, px_ = Math.max(48, Math.round(wide_ * density() * (ring.design.fine ?? 1) * ring.scale));
        parts.ring.width = parts.ring.height = px_; ring.G.size(px_, px_);
        ring.s = sceneOf(ring.G, { kind: "frame", w: px_, h: px_, far: px_, spot: { x: px_ / 2, y: px_ / 2, r: px_ / 2 / ring.design.span }, look: ring.s?.look });
        for (const one of [cover, ring]) one.s.look ??= { x: 0, y: 0 };
      };
      size();

      // L'arrivée : tout l'écran, ou seulement le cadre. Elle finit pile sur la photo.
      const box = wide ? { w: innerWidth, h: innerHeight } : { w: host.clientWidth, h: host.clientHeight };
      const k = wide ? Math.max(box.w, box.h * PAGE.w / PAGE.h) : box.w, left = (box.w - k) / 2, spot = { x: left + px * k, y: py * k * PAGE.h / PAGE.w, r: pd * k / 2 };
      const measure = () => {
        const z = Math.min(density(), Math.sqrt(MOST.arrive / (box.w * box.h))) * show.scale, w = Math.round(box.w * z), h = Math.round(box.h * z), at = { x: spot.x * z, y: spot.y * z, r: spot.r * z };
        Object.assign(sheet, { width: w, height: h }); show.G.size(w, h);
        show.G.plan ??= { w, h, spot: { ...at } };
        show.s = sceneOf(show.G, { kind: "arrive", w, h, spot: at, far: Math.hypot(Math.max(at.x, w - at.x), Math.max(at.y, h - at.y)), length: show.design.time / 1000 });
      };
      if (show) measure();

      for (const from = performance.now(); !all.every((one) => one.ready(READY));) {
        if (all.some((one) => one.lost)) throw new Error("carte graphique perdue");
        if (performance.now() - from > PATIENCE) throw new Error("trop long");
        await frame();
      }
      const drawCover = (ms) => { cover.s.t = still ? 3 : 3 + clock(); cover.s.dt = Math.min(ms, 50) / 1000; cover.run(cover.s); };
      const drawRing = (ms) => { ring.s.t = still ? 3 : clock(); ring.s.dt = Math.min(ms, 50) / 1000; ring.run(ring.s); };
      // Tout est dessiné une fois, caché : le premier passage est toujours le plus long.
      drawCover(16); await frame(); drawRing(16); await frame();
      if (show) { show.s.t = clock(); show.s.p = 0; show.run(show.s); await frame(); }

      const live = { stop: false, seen: true, close() { live.stop = true; watch.disconnect(); drop(); if (current === live) current = null; } };
      const watch = new IntersectionObserver((entries) => { live.seen = entries.at(-1).isIntersecting; }, { rootMargin: "80px" });
      watch.observe(profile);
      let width = profile.offsetWidth;

      function play(done = () => {}) {
        current?.close();
        current = live;
        group.classList.add("on");
        layer.classList.add("on");
        if (still) return done();
        let time = 0, last = 0, turn = 0, playing = true;
        live.skip = () => { if (playing) { playing = false; layer.animate({ opacity: 0 }, { duration: 160, fill: "forwards" }).finished.then(() => { show.close(); layer.remove(); }, () => {}); done(); } };
        const step = (now) => {
          if (live.stop) return;
          requestAnimationFrame(step);
          const ms = last ? now - last : 16;
          last = now; turn++;
          if (playing) {
            time += Math.min(ms, 50);
            const p = Math.min(1, time / show.design.time);
            if (p >= 1 || show.lost) { playing = false; show.close(); layer.remove(); done(); }
            else {
              if (turn > 3 && pace(show, ms, 24)) measure();
              Object.assign(show.s, { p, t: clock(), dt: Math.min(ms, 50) / 1000 });
              show.run(show.s);
              layer.style.background = "none";
              sheet.style.opacity = 1 - near((p - .92) / .08, 0, 1);
              parts.ring.style.opacity = p > .88 ? 1 : 0; // le cadre attend que l'arrivée se pose dessus
              if (p > .4 && turn % 2) drawCover(ms * 2);
              if (p > .86) drawRing(ms);
              return;
            }
          }
          if (!live.seen || document.hidden) return;
          if (cover.lost || ring.lost) return void (live.stop = true); // la dernière image reste
          if (width !== profile.offsetWidth || pace(cover, ms, 30) | pace(ring, ms, 30)) { width = profile.offsetWidth; size(); }
          const at = profile.getBoundingClientRect();
          follow(ring.s, { x: at.x + (px - span / 2) * at.width, y: at.y + (py - pd) * at.height, width: span * at.width, height: span * at.width }, ms);
          drawRing(ms);
          if (turn % 2) { follow(cover.s, { x: at.x + cx * at.width, y: at.y + cy * at.height, width: cw * at.width, height: ch * at.height }, ms * 2); drawCover(ms * 2); }
        };
        requestAnimationFrame(step);
      }
      return { play, drop: () => { if (current === live) live.close(); else { watch.disconnect(); drop(); } }, skip: () => live.skip?.() };
    } catch (error) { drop(); throw error; }
  }
  globalThis.ARRIVEES = { fetch: fetch_, prepare, close: () => current?.close() };
})();
