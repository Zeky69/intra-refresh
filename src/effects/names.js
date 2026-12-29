// Effets du nom de la bannière : joués une fois à l'ouverture, puis le nom reste stable.
// Le vrai texte ne bouge jamais et reste lisible par tous : « .name » garde le même textContent. Deux façons de faire :
//   wrap : le nom est entouré d'un <span class="i42-nameink">, tout le reste est en CSS (marqueur, evide, chrome, decale, neon, degrade) ;
//   lay  : des lettres dessinées par-dessus (attr(data-c), donc sans texte), à la place exacte des vraies (frappe, volets, decode, graisse).
(() => {
  const I42 = globalThis.I42;
  const { $, $$, el, calm } = I42.dom;
  const NAMES = ".profile-name .name, .i42-view.w-banner .v-name";
  const SIGNS = "42{}()*<>/=+?!;";
  const REST = 440, FAT = 800, REACH = 95; // graisse au repos, au plus près de la souris, et portée en pixels
  let kind = "";
  let start = 0; // début de l'effet : une bannière redessinée le reprend où il en était
  const laid = new Map(); // nom -> { layer, letters, text, stop }

  const elapsed = () => performance.now() - start;
  const hosts = () => $$(NAMES).filter((node) => !node.closest(".i42-panel") && node.getClientRects().length);
  const begin = () => { start ||= performance.now(); };

  // ---------- Un seul <span> autour du nom ----------
  function wrap() {
    for (const host of hosts()) {
      if ($(":scope > .i42-nameink", host) || !host.textContent.trim()) continue;
      begin();
      const ink = el("span", "i42-nameink");
      ink.style.setProperty("--n-at", `${-Math.round(elapsed())}ms`);
      ink.append(...host.childNodes);
      host.append(ink);
    }
  }
  const unwrap = () => { for (const ink of $$(`:is(${NAMES}) > .i42-nameink`)) ink.replaceWith(...ink.childNodes); };

  // ---------- Des lettres par-dessus ----------
  // La place de chaque lettre, dans le repère de la couche. null si la carte est en train d'être pliée ou grossie par une animation.
  function measure(host, layer) {
    const probe = layer.getBoundingClientRect(); // la couche fait 100 px de côté
    const [sx, sy] = [probe.width / 100, probe.height / 100];
    if (sx < 0.5 || sy < 0.5) return null;
    const list = [];
    const casing = getComputedStyle(host).textTransform; // l'intra met des majuscules sur téléphone, certains styles partout
    let before = " ";
    const shown = (char) => { const up = casing === "uppercase" || (casing === "capitalize" && /[\s-]/.test(before)); before = char; return up ? char.toUpperCase() : char; };
    const walk = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode;
      let from = 0;
      for (const char of node.data) {
        const range = document.createRange();
        range.setStart(node, from);
        range.setEnd(node, (from += char.length));
        const rect = char.trim() && range.getClientRects()[0];
        const seen = shown(char);
        if (rect?.width) list.push({ char: seen, x: (rect.left - probe.left) / sx, y: (rect.top - probe.top) / sy, w: rect.width / sx, h: rect.height / sy });
      }
    }
    return list;
  }
  // Une lettre dessinée (attr(data-c) : sans texte), à la place mesurée de la vraie.
  function letter({ char, x, y, w, h }, i) {
    const node = el("i", "", "", { "data-c": char });
    node.style.cssText = `left:${x.toFixed(2)}px;top:${y.toFixed(2)}px;width:${w.toFixed(2)}px;height:${h.toFixed(2)}px;line-height:${h.toFixed(2)}px;--n:${i}`;
    return node;
  }
  function lay(host) {
    const layer = el("span", `i42-letters n-${kind}`, "", { "aria-hidden": "true" });
    host.append(layer);
    host.classList.add("i42-laid"); // avant de mesurer : la couche se place par rapport au nom
    const places = measure(host, layer);
    if (!places?.length) { layer.remove(); host.classList.remove("i42-laid"); return null; }
    begin();
    layer.style.setProperty("--n-at", `${-Math.round(elapsed())}ms`);
    const letters = places.map(({ char, x, y, w, h }, i) => ({ node: letter(places[i], i), char, x: x + w / 2, y: y + h / 2, weight: REST }));
    layer.append(...letters.map(({ node }) => node));
    const item = { layer, letters, text: host.textContent, stop: null };
    laid.set(host, item);
    return item;
  }
  function lift(host) {
    const item = laid.get(host);
    laid.delete(host);
    item?.stop?.();
    item?.layer.remove();
    host.classList.remove("i42-laid");
  }
  const liftAll = () => { for (const host of [...laid.keys()]) lift(host); };
  function layAll(play) {
    for (const [host, item] of laid) if (!host.isConnected || !item.layer.isConnected || host.textContent !== item.text) lift(host);
    for (const host of hosts()) if (!laid.has(host)) { const item = lay(host); if (item) play(host, item); else again(); }
  }
  let later = 0;
  const again = () => { clearTimeout(later); later = setTimeout(() => I42.scan(), 150); };

  // Frappe, volets, décodage : une fois finis, il ne reste que le vrai nom.
  const pace = (letters, most, total) => Math.min(most, total / letters.length);
  const ONCE = {
    frappe: ({ layer, letters }) => { const step = pace(letters, 75, 1300); layer.style.setProperty("--n-step", `${step}ms`); return step * letters.length + 700; },
    volets: ({ layer, letters }) => { const step = pace(letters, 45, 700); layer.style.setProperty("--n-step", `${step}ms`); return step * letters.length + 520; },
    decode(item) {
      const step = pace(item.letters, 90, 1300);
      item.stop = I42.fx.loop(() => {
        const known = elapsed() / step - 2;
        item.letters.forEach(({ node, char }, i) => {
          const done = i < known;
          node.dataset.c = done ? char : SIGNS[Math.floor(Math.random() * SIGNS.length)];
          node.classList.toggle("off", !done);
        });
      }, 20);
      return step * (item.letters.length + 3);
    },
  };
  function once(host, item) {
    const left = ONCE[kind](item) - elapsed();
    const stop = item.stop;
    const timer = setTimeout(() => { over = true; lift(host); }, Math.max(0, left));
    item.stop = () => { clearTimeout(timer); stop?.(); };
  }
  let over = false;

  // ---------- Graisse vivante ----------
  let near = null; // la bannière sous la souris
  let turning = null;
  const wave = () => elapsed() / 1100; // à l'ouverture, une vague passe sur le nom
  function swell() {
    let busy = Boolean(near) || wave() < 1;
    const { x, y } = I42.fx.mouse;
    for (const [host, { layer, letters }] of laid) {
      if (!host.isConnected) continue;
      const box = layer.getBoundingClientRect();
      const width = letters.at(-1).x + 2 * REACH;
      for (const letter of letters) {
        const far = wave() < 1 ? Math.abs(letter.x + REACH - wave() * width) : near ? Math.hypot(box.left + letter.x - x, (box.top + letter.y - y) * 0.7) : Infinity;
        const goal = REST + (FAT - REST) * Math.max(0, 1 - far / REACH) ** 0.8;
        const next = Math.abs(goal - letter.weight) < 2 ? goal : letter.weight + (goal - letter.weight) * 0.22;
        if (next !== letter.weight) { letter.weight = next; letter.node.style.fontWeight = Math.round(next); busy = true; }
      }
    }
    if (!busy) { turning = null; return false; }
  }
  const wake = () => { turning ??= I42.fx.loop(swell); };
  function graisse() {
    const still = I42.fx.still("name");
    const play = (host, { letters }) => { for (const { node } of letters) node.style.fontWeight = REST; if (!still) wake(); };
    const move = (event) => {
      const banner = event.pointerType === "touch" ? null : event.target.closest?.(".profile-banner") ?? null;
      if (banner === near) return;
      near = banner;
      if (near) wake();
    };
    // La taille du nom suit celle de la carte et la police : les lettres sont replacées.
    const redo = () => { liftAll(); layAll(play); };
    const size = new ResizeObserver(() => { if (laid.size) redo(); });
    const watched = new WeakSet();
    draw = () => {
      layAll(play);
      const banner = $(".profile-banner");
      if (banner && !watched.has(banner)) { watched.add(banner); size.observe(banner); }
    };
    document.fonts.addEventListener("loadingdone", redo);
    if (!still) document.addEventListener("pointermove", move, { passive: true });
    return () => {
      document.fonts.removeEventListener("loadingdone", redo);
      document.removeEventListener("pointermove", move);
      size.disconnect();
      turning?.();
      turning = near = null;
    };
  }

  // ---------- Démarrer, repasser, arrêter ----------
  let draw = null;
  function begins(name) {
    return () => {
      kind = name;
      start = 0;
      over = false;
      let stop = null;
      if (name === "graisse") stop = graisse();
      else if (name in ONCE) {
        if (calm()) return undefined; // l'état final est le nom lui-même
        // La police d'abord : les lettres se posent sur les vraies.
        let ready = false;
        draw = () => { if (ready && !over) layAll(once); };
        document.fonts.ready.then(() => { ready = true; draw?.(); });
      } else draw = wrap;
      draw?.();
      return () => { draw = null; stop?.(); clearTimeout(later); liftAll(); unwrap(); };
    };
  }
  I42.fx.add("name", Object.fromEntries(["graisse", "frappe", "volets", "marqueur", "evide", "decode", "chrome", "decale", "neon", "degrade"].map((name) => [name, begins(name)])));
  I42.onScan(() => draw?.(), { measures: true });

  // Pour names-more.js : les mêmes outils. restart : l'effet recommence du début.
  I42.names = { hosts, measure, letter, wrap, unwrap, elapsed, begin, restart: () => { start = 0; } };
})();
