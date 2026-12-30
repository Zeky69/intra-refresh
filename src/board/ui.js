// Mode « Customize » : petites briques communes (boutons, icônes, sections, annonces).
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { el: h, svg } = I42.dom;
  const { state } = B;

  // Le nom lu par les lecteurs d'écran sert aussi d'info-bulle.
  function button(className, content, onClick, label) {
    const node = I42.dom.button(className, content, onClick, label);
    if (label) node.title = label;
    return node;
  }
  const ICONS = {
    grid: "M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z", close: "M6 6l12 12M18 6L6 18", plus: "M12 5v14M5 12h14",
    undo: "M8 5L4 9l4 4M4 9h10a6 6 0 010 12h-4", redo: "M16 5l4 4-4 4M20 9H10a6 6 0 000 12h4",
    left: "M14 6l-6 6 6 6", right: "M10 6l6 6-6 6", up: "M6 14l6-6 6 6", down: "M6 10l6 6 6-6",
    list: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
    link: "M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1",
  };
  const icon = (name) => svg("svg", { class: "i42-icon", viewBox: "0 0 24 24", "aria-hidden": "true" }, [svg("path", { d: ICONS[name] })]);

  // ---------- Ce qui reste en place d'un clic à l'autre ----------
  // Refaire des centaines de vignettes à chaque clic figeait la page : une galerie ou une section déjà là garde ses éléments.
  const shelf = new Map(); // nom -> { sign, node, … }
  let placed = new Set(); // ceux du dessin en cours : deux morceaux du même nom ne se partagent pas un élément
  // Un morceau gardé sous un nom. sign : ce dont il dépend ; s'il change, le morceau est refait. make(one) rend son élément ;
  // « one » garde ce qui change d'un dessin à l'autre (les actions, qui portent les réglages du moment).
  function keep(name, sign, make) {
    const twice = placed.has(name);
    placed.add(name);
    let one = twice ? null : shelf.get(name);
    if (!one || one.sign !== sign) {
      one = { sign };
      one.node = make(one);
      if (!twice) shelf.set(name, one);
    }
    return one;
  }
  // Une galerie de choix. now : le choix porté ; act(valeur) : ce que fait un clic.
  // late : le bouton s'allume d'abord, l'action suit à l'image d'après. Pour un choix qui change toute la page : le clic répond aussitôt.
  // build(tile) la dessine, avec tile(valeur, repère du focus, contenu, nom lu) pour chaque bouton.
  function press(one, now) {
    for (const [value, node] of one.buttons) {
      const pressed = String(value === now);
      if (node.getAttribute("aria-pressed") !== pressed) node.setAttribute("aria-pressed", pressed);
    }
  }
  // B.settle (gentle.js) le fait tout de suite si la personne enchaîne : un autre clic, une touche, Done.
  function later(work) {
    const flush = () => { if (B.waiting.delete(flush) && state.edit) work(); };
    B.waiting.add(flush);
    requestAnimationFrame(() => setTimeout(flush));
  }
  function tiles({ name, sign = "", now, act, late = false }, build) {
    const one = keep(`tiles ${name}`, sign, (made) => {
      made.buttons = new Map();
      return build((value, key, content, label) => {
        // made.act : toujours la dernière action donnée.
        const node = button("", content, () => { if (late) { press(made, value); later(() => made.act(value)); } else made.act(value); });
        if (label) { node.setAttribute("aria-label", label); node.title = label; }
        node.dataset.key = key;
        made.buttons.set(value, node);
        return node;
      });
    });
    one.act = act;
    press(one, now);
    return one.node;
  }
  // Une rangée de mots : onglets, ou choix court. options : [valeur, texte].
  const row = (name, className, label, options, now, act, late) => tiles({ name, sign: JSON.stringify([className, label, options]), now, act, late }, (tile) => h("div", className,
    options.map(([value, text]) => tile(value, `${name}-${value}`, text)), { role: "group", "aria-label": label }));
  const note = (text) => keep(`note ${text}`, "", () => h("p", "i42-note", text)).node;
  // Un bouton large, seul sur sa ligne ; end : au bas du panneau.
  function wide(key, text, act, end = false) {
    const one = keep(`wide ${key}`, text, (made) => {
      made.button = button("i42-wide", text, () => made.act());
      made.button.dataset.key = key;
      return end ? h("div", "i42-end", [made.button]) : made.button;
    });
    one.act = act;
    return one;
  }
  function section(title, content) {
    const { node } = keep(`section ${title}`, "", () => h("section", "", [h("h3", "", title)]));
    fill(node, [node.firstChild, ...content]);
    return node;
  }
  // Une vignette hors de vue n'est ni dessinée ni calculée. « content-visibility: auto » ne suffit pas : Chrome garde actif tout ce qui est
  // à moins d'un écran et demi, soit presque tout le panneau. draw() : son contenu, demandé la première fois qu'elle approche.
  const undrawn = new WeakMap(); // vignette -> draw
  // Quelques-unes par image : toutes d'un coup, elles figeraient la page à l'ouverture d'un onglet.
  const [EACH, TIME] = [10, 5];
  const coming = new Set();
  let turning = 0;
  function reveal() {
    turning = 0;
    const start = performance.now();
    let count = 0;
    for (const node of coming) {
      if (count++ >= EACH || performance.now() - start > TIME) break;
      coming.delete(node);
      const draw = undrawn.get(node);
      if (draw) { undrawn.delete(node); node.append(...draw()); }
      node.classList.add("i42-seen");
    }
    if (coming.size) turning = requestAnimationFrame(reveal);
  }
  const watcher = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) coming.add(target); else { coming.delete(target); target.classList.remove("i42-seen"); }
    }
    if (coming.size && !turning) reveal();
  }, { scrollMargin: "240px" }); // vaut aussi dans une boîte qui défile, comme la planche d'autocollants
  function lazy(node, draw) {
    node.classList.add("i42-lazy");
    if (draw) undrawn.set(node, draw);
    watcher.observe(node);
    return node;
  }
  const beginPanel = () => { placed = new Set(); };
  const forgetPanel = () => { shelf.clear(); watcher.disconnect(); coming.clear(); };

  // Remplace le contenu d'un bloc sans toucher à ce qui y reste : sortir puis remettre un gros morceau ferait recalculer tous ses styles.
  function fill(node, next) {
    const stays = new Set(next);
    for (const old of [...node.childNodes]) if (!stays.has(old)) old.remove();
    let at = node.firstChild;
    for (const child of next) if (child === at) at = at.nextSibling; else node.insertBefore(child, at);
  }

  function say(message) {
    if (!state.live) {
      state.live = h("div", "i42-live");
      state.live.setAttribute("aria-live", "polite");
      document.body.append(state.live);
    }
    state.live.textContent = message;
  }
  // Place et taille d'une carte, après un déplacement.
  function tell(id) {
    const item = state.edit.items.find((other) => other.id === id);
    const box = state.boxes.get(id);
    if (box) say(`${B.nameOf(item)}: column ${box.x + 1}, ${box.w} of ${B.COLUMNS} wide, ${box.h} rows high.`);
  }

  // Une carte glisse de son ancienne place (rectangle « from ») vers la nouvelle.
  function glide(node, from, to = node.getBoundingClientRect()) {
    node.animate(
      [{ translate: `${from.left - to.left}px ${from.top - to.top}px` }, { translate: "0 0" }],
      { duration: 180, easing: "cubic-bezier(.2, .7, .3, 1)" },
    );
  }

  Object.assign(B, { button, icon, section, keep, tiles, row, note, wide, lazy, beginPanel, forgetPanel, fill, say, tell, glide });
})();
