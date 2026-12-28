// Bannières en 3D : la matière d'un design de effects/signature/ sur toute la bannière (papier, kintsugi, papillons).
// Une seule toile, gardée quand la bannière est redessinée. Elle dort hors de l'écran et une fois figée ; une machine lente reçoit une image
// moins fine. Sans carte graphique : un dessin simple dans le même esprit.
(() => {
  const I42 = globalThis.I42;
  const { el, svg } = I42.dom;
  const { clamp, seedOf, randomOf, roomFor } = I42.coverMath;
  const { covers } = I42;
  const MOST = 1.3e6; // pixels : au-delà, l'œil ne voit plus la différence. En dessous, un peu plus fin que l'écran : les bords restent lisses
  const PACE = { papier: 20, kintsugi: 24, papillons: 30 }; // images par seconde : une lumière qui glisse en demande moins qu'une aile

  // ---------- Sans carte graphique ----------
  const n1 = (n) => n.toFixed(1), times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  const tone = (light, colour = "c") => `oklch(from var(--cv-accent) ${light} ${colour} h)`;
  const plain = {
    papier(d, { w, h }, room) {
      const random = randomOf(`${d.login} paper`), hill = (i) => { const y = h * (0.28 + i * 0.17); let path = `M0 ${n1(y)}`; for (let x = 0; x < w; x += 14) path += `L${n1(x + 14)} ${n1(y + Math.sin(x * 0.006 + i * 2.3) * h * 0.09 + (random() - 0.5) * 5)}`; return `${path}V${h + 4}H0z`; };
      const sheet = (i) => svg("path", { d: hill(i), fill: tone(0.20 + i * 0.045, "min(c, .08)"), stroke: "#e9e2d3", "stroke-opacity": 0.8, "stroke-width": 2 });
      return [sheet(0), svg("circle", { cx: n1(room.x * w), cy: n1(h * 0.4), r: n1(h * 0.22), fill: "#d9cfb8" }), ...times(4, (i) => sheet(i + 1))];
    },
    kintsugi(d, { w, h }, room) {
      const random = randomOf(`${d.login} gold`), [x, y] = [room.x * w, room.y * h];
      const crack = (i) => { let [a, b, turn] = [x, y, (i / 9) * Math.PI * 2 + random() * 0.5], path = `M${n1(x)} ${n1(y)}`; for (let k = 0; k < 26; k++) { turn += (random() - 0.5) * 0.7; a += Math.cos(turn) * h * 0.14; b += Math.sin(turn) * h * 0.08; path += `L${n1(a)} ${n1(b)}`; } return path; };
      return [svg("rect", { width: w, height: h, fill: tone(0.21, "min(c, .06)") }), ...times(9, (i) => svg("path", { d: crack(i), stroke: "#c8942f", "stroke-width": n1(1.4 + random() * 2.4), "stroke-linejoin": "round" }))];
    },
    papillons(d, { w, h }, room) {
      const random = randomOf(`${d.login} morpho`), wing = "M0 0C10-22 30-34 46-32 52-22 42-6 36 2 40 14 30 24 22 24 10 24 2 10 0 2z";
      const one = (i) => { const k = i ? 0.35 + random() * 0.5 : 1.2, [x, y] = i ? [random() * w, h * (0.15 + random() * 0.6)] : [room.x * w, room.y * h];
        return svg("g", { transform: `translate(${n1(x)} ${n1(y)}) rotate(${n1(random() * 80 - 40)}) scale(${n1(k * 10) / 10})`, fill: tone(0.62, "max(c, min(.16, c * 8))"), stroke: "#05070d", "stroke-width": 3 }, [svg("path", { d: wing }), svg("path", { d: wing, transform: "scale(-1 1)" }), svg("path", { d: "M0-10V22", "stroke-width": 4, "stroke-linecap": "round" })]); };
      return [svg("ellipse", { cx: n1(room.x * w), cy: n1(room.y * h), rx: n1(w * 0.4), ry: n1(h * 0.9), fill: "url(#i42-cv-halo)" }), ...times(11, one)];
    },
  };

  // ---------- La toile ----------
  let live = null; // une bannière à la fois
  let broken = false;
  function open(name) {
    const design = I42.signature.all[name], canvas = el("canvas"), sheet = el("div", "i42-cover-3d", [canvas]);
    const G = I42.gl.open(canvas);
    if (!G) return null;
    const item = live = { name, sheet, design, scale: 1, slow: 0, seen: true, place: null, room: { x: 0.7, y: 0.45 }, seed: 1 };
    let run = null, s = null, unloop = null, t = 0, looked = 0;
    try { run = design.make(G, "cover"); } catch (error) { console.debug("Intra Refresh", name, error); G.close(); live = null; return null; }
    sheet.style.background = `color-mix(in oklab, ${design.cover} 22%, #05070c)`; // le temps que la matière soit prête

    function draw(now, ms, late) {
      if (!sheet.isConnected || !G.settled()) return true;
      const { signature, fx } = I42, still = fx.still("cover");
      item.slow = late > 20 ? item.slow + 1 : Math.max(0, item.slow - 0.5);
      if (item.slow > 16 && item.scale > 0.5) { item.scale *= 0.8; item.slow = 0; }
      const ratio = Math.min(1.5, Math.sqrt(MOST / (item.w * item.h))) * item.scale, [w, h] = [Math.round(item.w * ratio), Math.round(item.h * ratio)];
      if (canvas.width !== w || canvas.height !== h) { Object.assign(canvas, { width: w, height: h }); G.size(w, h); }
      const { mouse } = fx, over = mouse.inside && !still;
      if (over && now - looked > 500) { looked = now; item.place = sheet.getBoundingClientRect(); } // pas à chaque image : le lire recalcule les styles
      const want = over && item.place ? { x: clamp((mouse.x - item.place.x) / item.place.width * 2 - 1, -1, 1), y: clamp(1 - (mouse.y - item.place.y) / item.place.height * 2, -1, 1) } : { x: 0, y: 0 };
      const look = s?.look ?? { x: 0, y: 0 }, ease = 1 - Math.exp(-ms / 260);
      t += (ms / 1000) * (fx.more("coverSpeed", 100) / 100);
      s = signature.scene(G, signature.tint("coverColor"), {
        kind: "cover", w, h, far: w, spot: { x: w / 2, y: h / 2, r: h / 2 }, unit: Math.min(item.h, 340, item.w * 0.62) * (h / item.h), room: item.room, seed: item.seed, t: still ? 3 : 3 + (t % 3000), dt: Math.min(ms, 50) / 1000,
        look: { x: look.x + (want.x - look.x) * ease, y: look.y + (want.y - look.y) * ease },
      });
      try { run(s); } catch (error) { console.debug("Intra Refresh", name, error); broken = true; item.close(); covers.again(); return false; }
      canvas.classList.add("on");
      if (still) { unloop = null; return false; }
      return true;
    }
    item.wake = () => { if (item.seen) unloop ??= I42.fx.loop(draw, PACE[name] ?? 30); };
    const watch = new IntersectionObserver((entries) => {
      item.seen = entries.at(-1).isIntersecting;
      if (item.seen) item.wake(); else { unloop?.(); unloop = null; }
    }, { rootMargin: "80px" });
    watch.observe(sheet);
    item.close = () => { if (live === item) live = null; watch.disconnect(); unloop?.(); unloop = null; G.close(); sheet.remove(); };
    canvas.addEventListener("webglcontextlost", () => { if (live !== item) return; broken = true; item.close(); covers.again(); });
    return item;
  }

  function paint(name, d, { w, h, zones }) {
    // Le plus beau se montre dans le vide de la bannière, à droite de préférence.
    const free = roomFor(zones, w, h, { w: h * 0.9, h: h * 0.62 }, { gap: 6, enough: 1 }), room = free.scale > 0.4 ? { x: (free.x + free.w / 2) / w, y: clamp((free.y + free.h / 2) / h, 0.25, 0.7) } : { x: 0.78, y: 0.45 };
    if (live && live.name !== name) live.close();
    const item = live ?? (broken ? null : open(name));
    if (!item) return plain[name](d, { w, h, zones }, room);
    Object.assign(item, { w, h, room, place: null, seed: seedOf(d.login) });
    item.wake();
    return [item.sheet];
  }
  for (const name of Object.keys(plain)) covers.draw[name] = (d, area) => paint(name, d, area);
  covers.close = () => live?.close();
  // Une couleur ou « figée » : la toile suit sans repartir de zéro.
  covers.wake = () => live?.wake();
})();
