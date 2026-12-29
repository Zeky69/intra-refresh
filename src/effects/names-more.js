// Effets du nom, suite : or, glace, feu, liquide, craie, arc-en-ciel, étincelles, balayage, vague, glitch, ombre, tampon.
// Le vrai texte est entouré d'un <span class="i42-nameink"> (names.js) qui porte la matière ; ce qui déborde des lettres
// (flammes, stalactites, étoiles, poussière…) est dans une couche sans texte, .i42-namedeck, posée derrière ou devant.
(() => {
  const I42 = globalThis.I42;
  const { $, el, svg } = I42.dom;
  const { names, nameMatter: matter } = I42;
  const PAD = { x: 14, top: 26, bottom: 16 };
  const decks = new Map(); // nom -> { nodes, size, stop, laid }

  // Hasard toujours pareil : le même nom a toujours les mêmes éclats.
  function dice(seed) {
    let n = seed * 7919;
    return () => { n = (n * 16807 + 11) % 2147483647; return n / 2147483647; };
  }
  const px = (n) => n.toFixed(1);
  const STAR = "M0-1Q.1-.1 1 0 .1.1 0 1-.1.1-1 0-.1-.1 0-1z";
  const star = (x, y, size, late, more = "") => svg("g", { transform: `translate(${px(x)} ${px(y)}) scale(${px(size)})` }, [svg("path", { d: STAR, class: `n-star ${more}`, style: `--late:${late.toFixed(2)}s` })]);
  // Un dessin aligné sur la forme des lettres : un point du dessin = un point de « box ».
  function sheet(box, kids) {
    const node = svg("svg", { width: box.w, height: box.h, viewBox: `0 0 ${box.w} ${box.h}` }, kids);
    node.style.cssText = `left:${px(box.left)}px;top:${px(box.top)}px`;
    return node;
  }
  // Le milieu du haut de chaque lettre, là où la lumière accroche.
  const tops = (box, places) => places.map((p) => {
    let best = null;
    for (let x = Math.round(p.x - box.left); x < p.x + p.w - box.left; x++) { const y = box.edge(x, 1); if (y >= 0 && (!best || y < best[1] - .5)) best = [x, y]; }
    return best;
  }).filter(Boolean);

  // ---------- Ce qui déborde des lettres ----------
  // Chacun reçoit { back, front, box, places, k } et remplit les couches ; il peut rendre de quoi s'arrêter.
  const DECKS = {
    or({ front, box, places, k }) {
      const spots = tops(box, places);
      const chosen = [0, .42, .8].map((at) => spots[Math.floor(at * spots.length)]);
      front.append(sheet(box, chosen.map(([x, y], i) => star(x + k, y + 1.5 * k, (i === 1 ? 5.5 : 7.5) * k, .55 + 1.1 * x / box.w))));
    },

    // Des stalactites sous les pieds des lettres, et quelques éclats.
    glace({ front, box, places, k }) {
      const any = dice(places.length + 3);
      const feet = [];
      for (let x = 0; x < box.w; x++) {
        const y = box.edge(x, -1);
        if (y < box.line - 3 * k) continue;
        const last = feet.at(-1);
        if (last && x - last.to <= 1 && Math.abs(last.y - y) < 2) { last.to = x; last.y = Math.max(last.y, y); } else feet.push({ from: x, to: x, y });
      }
      const spikes = feet.filter(({ from, to }) => to - from >= 1.5 * k).flatMap(({ from, to, y }) => {
        const wide = to - from + 1;
        const count = wide > 7 * k ? 2 : 1;
        return Array.from({ length: count }, (_, i) => {
          const w = Math.min(wide / count, (2.6 + any() * 1.2) * k), long = (3 + any() * any() * 9) * Math.min(k, 1.3);
          const x = from + wide * (i + .5) / count - w / 2;
          return svg("path", { d: `M${px(x)} ${px(y)}h${px(w)}q${px(-w * .32)} ${px(long * .35)} ${px(-w / 2)} ${px(long)}q${px(-w * .18)} ${px(-long * .65)} ${px(-w / 2)} ${px(-long)}z`, class: "n-spike" });
        });
      });
      const spots = tops(box, places);
      const glints = [.12, .5, .9].map((at, i) => { const [x, y] = spots[Math.floor(at * spots.length)]; return star(x + (any() * 6 - 1) * k, y + (i === 1 ? 9 : 1) * k, (4 + any() * 2.5) * k, i * 1.3); });
      front.append(sheet(box, [...spikes, ...glints]));
    },

    feu({ back, box }) {
      const node = el("canvas", "", "", { width: box.w, height: box.h });
      node.style.cssText = `left:${px(box.left)}px;top:${px(box.top)}px`;
      back.append(node);
      const burn = matter.fire(node, box, I42.fx.more("nameColor"));
      for (let i = 0; i < 46; i++) burn(); // déjà en feu à la première image
      return I42.fx.still("name") ? null : I42.fx.loop(burn, 24);
    },

    // Un trait sous le nom, fait à la main, et la poussière qui tombe.
    craie({ back, box, places, k }) {
      const any = dice(places.length + 11);
      const [from, to, y] = [PAD.x - 2 * k, box.w - PAD.x + 3 * k, box.line + Math.min(6.5 * k, 8)];
      const bend = (n) => px(y + (any() - .5) * n * k);
      const line = `M${px(from)} ${bend(1.5)}Q${px((from + to) / 2)} ${bend(4)} ${px(to)} ${bend(2)}`;
      const again = `M${px(to)} ${bend(2)}Q${px((from + to) / 2)} ${px(y + 3 * k)} ${px(from + (to - from) * .38)} ${px(y + 2.4 * k)}`;
      const specks = Array.from({ length: 16 }, () => svg("circle", { cx: px(from + any() * (to - from)), cy: px(box.line - any() * 12 * k), r: px((.4 + any() * .6) * k), class: "n-dust", style: `--late:${(any() * 1.1).toFixed(2)}s;--fall:${px((9 + any() * 9) * k)}px` }));
      back.append(sheet(box, [svg("g", { class: "n-chalk" }, [svg("path", { d: line, pathLength: 1, "stroke-width": 1.9 * k }), svg("path", { d: again, pathLength: 1, "stroke-width": 1.3 * k })]), ...specks]));
    },

    etincelles({ back, front, box, places, k }) {
      const any = dice(places.length + 5);
      const count = Math.min(26, Math.max(9, Math.round(places.length * 1.1)));
      const [wide, high] = [box.w - PAD.x * 2, box.line - PAD.top];
      const stars = Array.from({ length: count }, (_, i) => {
        const x = PAD.x + ((i + .15 + any() * .7) / count) * wide, high0 = i % 2 ? PAD.top + high * (.02 + any() * .16) : box.line + (1 + any() * 5) * k;
        return star(x, high0, [7.5, 3, 4.6, 2.4, 6, 3.4][i % 6] * k * (.85 + any() * .3), any() * 2.6, i % 3 === 1 ? "tint" : "");
      });
      const ends = [star(PAD.x - 6 * k, PAD.top + high * .34, 6 * k, .4), star(box.w - PAD.x + 6 * k, PAD.top + high * .2, 7.5 * k, 1.5, "tint")];
      back.append(sheet(box, stars.filter((_, i) => i % 2 === 0)));
      front.append(sheet(box, [...stars.filter((_, i) => i % 2), ...ends]));
    },

    balayage({ back, box, k }) {
      const beam = el("b", "n-beam");
      beam.style.cssText = `left:${px(box.left + PAD.x - 9 * k)}px;top:${px(box.top + PAD.top - 9)}px;height:${px(box.line - PAD.top + 24)}px;--far:${px(box.w - PAD.x * 2 + 18 * k)}px`;
      back.append(beam);
    },

    vague({ front, places }) { front.append(...places.map(names.letter)); },

    // Le nom en trois bandes qui glissent, et deux copies de couleur.
    glitch({ front, places, box }) {
      front.style.setProperty("--w", `${px(box.w)}px`);
      const copy = (name) => { const node = el("b", name); node.append(...places.map(names.letter)); return node; };
      const [top, high] = [places[0].y, places[0].h];
      const cut = (node, from, to) => { node.style.clipPath = `inset(${px(top + high * from)}px ${px(-box.w)}px ${px(100 - top - high * to)}px -40px)`; return node; };
      front.append(copy("n-red"), copy("n-blue"), cut(copy("n-cut c1"), -.3, .42), cut(copy("n-cut c2"), .42, .64), cut(copy("n-cut c3"), .64, 1.5));
      const any = dice(places.length);
      front.append(...[0, 1, 2, 3].map((i) => { const bit = el("s", `n-bit b${i % 2}`); bit.style.cssText = `left:${px(any() * box.w * .85)}px;top:${px(top + high * (.2 + any() * .6))}px;width:${px(6 + any() * 16)}px`; return bit; }));
    },

    tampon({ front, places, box, k }) {
      const press = el("b", "n-press");
      const high = Math.min(...tops(box, places).map(([, top]) => top)); // des capitales hautes ne touchent pas le cadre
      const [x, w, y] = [PAD.x - 6 * k, box.w - PAD.x * 2 + 12 * k, Math.min(PAD.top + 1.2 * k, high - 5.5 * k)];
      const h = PAD.top + places[0].h - 1.2 * k - y;
      press.style.transformOrigin = `${px(box.w / 2 - PAD.x)}px ${px(h / 2)}px`;
      const any = dice(places.length + 2);
      const drops = Array.from({ length: 9 }, () => { const side = any() < .5 ? -1 : 1; return svg("circle", { cx: px(box.w / 2 + side * (w / 2 + (1 + any() * 5) * k)), cy: px(y + any() * h), r: px((.4 + any() * .8) * k), class: "n-drop" }); });
      press.append(sheet(box, [
        svg("rect", { x: px(x), y: px(y), width: px(w), height: px(h), rx: 4 * k, "stroke-width": 2 * k }),
        svg("rect", { x: px(x + 2.6 * k), y: px(y + 2.6 * k), width: px(w - 5.2 * k), height: px(h - 5.2 * k), rx: 2 * k, "stroke-width": .7 * k }), ...drops,
      ]), ...places.map(names.letter));
      front.append(press);
    },
  };
  const LETTERS = new Set(["vague", "glitch", "tampon"]); // le vrai nom est transparent, ses lettres sont redessinées
  const PLAIN = ["liquide", "arcenciel", "ombre"]; // rien ne dépasse

  // ---------- Poser et retirer ----------
  let kind = "";
  let later = 0;
  const again = () => { clearTimeout(later); later = setTimeout(draw, 150); };
  const sizeOf = (host) => `${host.textContent} ${host.offsetWidth}×${host.offsetHeight} ${getComputedStyle(host).fontSize}`;
  let pool = null; // la réserve des filtres
  function strip(host) {
    const deck = decks.get(host);
    decks.delete(host);
    deck?.stop?.();
    deck?.nodes.forEach((node) => node.remove());
    host.classList.remove("i42-laid", "i42-decked");
  }
  function dress(host) {
    const size = sizeOf(host);
    const make = (where) => { const node = el("span", `i42-letters i42-namedeck ${where} n-${kind}`, "", { "aria-hidden": "true" }); node.style.setProperty("--n-at", `${-Math.round(names.elapsed())}ms`); return node; };
    host.classList.add("i42-decked");
    const [back, front] = [make("back"), make("front")];
    host.prepend(back);
    host.append(front);
    decks.set(host, { nodes: [back, front], size, stop: null });
    const places = names.measure(host, front);
    if (!places?.length) { strip(host); again(); return; } // carte pliée par une animation : on repasse
    const box = matter.shape(host, places, PAD);
    const k = Math.min(3, Math.max(.6, (box.line - PAD.top) / 25)); // 1 pour un nom de 26 px
    if (matter.has(kind) && (!pool || pool.dataset.k !== k.toFixed(2))) {
      pool?.remove();
      pool = matter.filters(kind, k, I42.fx.more("nameColor"));
      pool.dataset.k = k.toFixed(2);
      document.body.append(pool);
    }
    if (LETTERS.has(kind)) host.classList.add("i42-laid");
    decks.get(host).stop = DECKS[kind]?.({ back, front, box, places, k }) ?? null;
  }
  function draw() {
    if (!kind) return;
    if (!LETTERS.has(kind)) names.wrap(); else names.begin();
    for (const [host, { nodes, size }] of decks) if (!host.isConnected || nodes.some((node) => !node.isConnected) || size !== sizeOf(host)) strip(host);
    for (const host of names.hosts()) if (!decks.has(host)) dress(host);
  }
  const start = (name) => () => {
    kind = name;
    names.restart();
    const sizes = new ResizeObserver(draw); // la taille du nom suit celle de la carte
    let seen = null;
    const watch = () => { const banner = $(".profile-banner"); if (banner !== seen) { sizes.disconnect(); seen = banner; if (banner) sizes.observe(banner); } };
    const redo = () => { for (const host of [...decks.keys()]) strip(host); draw(); };
    pass = () => { watch(); draw(); };
    pass();
    document.fonts.addEventListener("loadingdone", redo);
    return () => {
      kind = "";
      pass = null;
      clearTimeout(later);
      sizes.disconnect();
      document.fonts.removeEventListener("loadingdone", redo);
      for (const host of [...decks.keys()]) strip(host);
      pool?.remove();
      pool = null;
      names.unwrap();
    };
  };
  let pass = null;
  I42.fx.add("name", Object.fromEntries([...Object.keys(DECKS), ...PLAIN].map((name) => [name, start(name)])));
  I42.onScan(() => pass?.(), { measures: true });
})();
