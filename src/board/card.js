// Page à la carte : dessin d'une carte (apparence, contenu, place dans la grille).
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { $, $$, el: h } = I42.dom;
  const { ROW, typeOf, defOf, isWidget, optionsOf, isPlain, styleOf, gap } = B;
  const { drawn } = B.state;

  const LISTS = ".overflowable-item, .i42-friends > ul, .i42-skills, .i42-view, .i42-logtime, .tab-pane.active";

  // N'écrit que ce qui change : chaque écriture relancerait un rendu.
  function setData(node, name, value) {
    if (value === "" || value === undefined || value === null || value === false) {
      if (name in node.dataset) delete node.dataset[name];
    } else if (node.dataset[name] !== String(value)) node.dataset[name] = value;
  }
  function setStyle(node, name, value) {
    const now = node.style.getPropertyValue(name);
    if (value) { if (now !== value) node.style.setProperty(name, value); } else if (now) node.style.removeProperty(name);
  }

  // Le style propre à la carte (« base » : celui d'origine), et sa clarté.
  const LOOKS = globalThis.I42_LOOKS;
  const skinOf = (o) => (o.skin === "base" || (o.skin && Object.hasOwn(LOOKS, o.skin)) ? o.skin : "");
  const worn = new WeakSet(); // les cartes laissées telles que le site les fait : styles/board/plain.css
  const isLight = (o, skin) => (o.light ? o.light === "light" : I42.theme.shadeOf(skin === "base" ? "" : skin, "") === "light");
  // Les détails qu'une carte peut avoir à elle. Il leur faut les règles communes des styles (theme.js, apart).
  const DETAILS = ["skin", "edge", "round", "font", "bar", "barh", "ring", "cell"];
  const EDGES = new Set(globalThis.I42_EDGES.map(([key]) => key));
  const STILL = ["edge", "motif", "bar", "ring"]; // ce qu'une carte peut figer : styles/effects/still.css
  const SHAPES = new Set(globalThis.I42_SHAPES.map(([key]) => key));
  const isApart = (item) => !isPlain(item) && DETAILS.some((key) => optionsOf(item)[key] !== undefined);

  function dress(node, item) {
    const plain = isPlain(item);
    if (!plain) I42.late.need(I42.late.card(item));
    const o = plain ? {} : optionsOf(item);
    if (node.classList.toggle("i42-plain", plain) !== worn.has(node)) {
      if (plain) worn.add(node); else worn.delete(node);
      I42.scan(); // les images choisies laissent la place à celles du site, ou reviennent
    }
    const skin = skinOf(o);
    node.classList.toggle("i42-skin", Boolean(skin));
    node.classList.toggle("i42-light", Boolean(skin) && isLight(o, skin));
    setData(node, "i42Look", skin);
    setData(node, "i42Days", o.cell); // forme des jours ; « days » est déjà pris par la carte Objectif
    setData(node, "i42Edge", EDGES.has(o.edge) ? o.edge : "");
    for (const key of ["font", "bar", "ring"]) setData(node, `i42${key[0].toUpperCase()}${key.slice(1)}`, o[key]);
    setData(node, "i42Still", STILL.filter((key) => o[`${key}Still`]).join(" "));
    setData(node, "i42Round", o.round !== undefined);
    setStyle(node, "--c-r", o.round === undefined ? "" : `${o.round}px`);
    setData(node, "i42Barh", o.barh !== undefined);
    setStyle(node, "--c-bar", o.barh === undefined ? "" : `${o.barh}px`);
    setData(node, "i42Card", item.id);
    setData(node, "i42Bg", o.bg);
    setData(node, "i42Size", o.size);
    setData(node, "i42Title", o.title === false ? "off" : "");
    setData(node, "i42Nostars", o.stars === false); // la liste d'origine des notes : styles/parts/marks.css
    setData(node, "i42Tone", Boolean(o.color));
    setData(node, "i42Weeks", o.weeks === undefined ? "" : o.weeks ? "on" : "off"); // le calendrier du logtime : styles/parts/logtime.css
    setData(node, "i42Tabs", o.tabs); // « Marks » : styles/parts/marks.css
    setData(node, "i42Hours", o.dayHours);
    setData(node, "i42Legend", o.legend);
    setStyle(node, "--i-seed", o.color);
    B.decor(node, item, o);
    if (typeOf(item.id) === "banner") {
      setData(node, "i42Photo", o.photo);
      setData(node, "i42Hide", (o.hide ?? []).join(" "));
      setStyle(node, "--b-dim", o.dim === undefined ? "" : `${o.dim}%`);
      setStyle(node, "--b-blur", o.blur ? `${o.blur}px` : "");
      setData(node, "i42Position", o.position);
      setData(node, "i42Shape", SHAPES.has(o.shape) ? o.shape : "");
      setData(node, "i42Sized", o.shape || o.photoSize ? "own" : "");
      setStyle(node, "--ph", o.photoSize === undefined ? "" : String(o.photoSize / 100));
    }
  }
  const WORDS = ["i42Card", "i42Look", "i42Edge", "i42Font", "i42Bar", "i42Ring", "i42Days", "i42Still", "i42Round", "i42Barh", "i42Bg", "i42Size", "i42Title", "i42Nostars", "i42Tone", "i42Weeks", "i42Tabs", "i42Hours", "i42Legend", "i42Photo", "i42Hide", "i42Position", "i42Shape", "i42Sized", "i42Float", "i42Wait", "i42Off"];
  function strip(node) {
    for (const name of WORDS) delete node.dataset[name];
    node.classList.remove("i42-skin", "i42-light", "i42-plain");
    worn.delete(node);
    B.undecor(node);
    for (const name of ["--i-seed", "--c-r", "--c-bar", "--b-dim", "--b-blur", "--ph", "grid-area"]) node.style.removeProperty(name);
    const mount = $("[data-i42-view]", node) ?? node;
    delete mount.dataset.i42View;
    drawn.delete(mount);
    for (const view of $$(".i42-view", node)) view.remove();
  }

  function buildView(def, type, style, data, item) {
    const view = h("div", `i42-view w-${type} s-${style}`, def.styles[style].draw(data, optionsOf(item), item.id).filter(Boolean));
    def.tick?.(view, optionsOf(item), item.id);
    return view;
  }

  // ---------- Redessiner sans jeter ----------
  // La photo ou « depuis 1 h 24 » arrivent après le premier dessin. Refaire toute la carte à ce moment-là perdait le clic en cours et la place du clavier :
  // avec « keep », seuls les morceaux qui changent sont remplacés, et un lien garde son élément même si son contenu change.
  const kept = new WeakMap(); // vue dans la page -> { model, live } ; model : le dessin sans les effets ajoutés ensuite ; live : morceau du modèle -> élément de la page
  function pair(model, node, live) {
    live.set(model, node);
    model.childNodes.forEach((child, i) => pair(child, node.childNodes[i], live));
  }
  function remember(view) {
    const model = view.cloneNode(true), live = new Map();
    pair(model, view, live);
    kept.set(view, { model, live });
  }
  function renew(was, model, fresh, before, live) {
    const here = before.get(was);
    const alike = was.nodeType === model.nodeType && (was.nodeType === Node.TEXT_NODE || was.cloneNode(false).isEqualNode(model.cloneNode(false)));
    if (!alike || here.i42From !== fresh.i42From) { pair(model, fresh, live); here.replaceWith(fresh); return; }
    live.set(model, here);
    if (was.nodeType === Node.TEXT_NODE) { if (was.data !== model.data) here.data = model.data; return; }
    const [olds, models, news] = [was, model, fresh].map((node) => [...node.childNodes]);
    if (olds.length === models.length) models.forEach((child, i) => renew(olds[i], child, news[i], before, live));
    else { models.forEach((child, i) => pair(child, news[i], live)); here.replaceChildren(...news); }
    if (here.localName === "select") here.value = fresh.value;
  }
  // Rend « false » si la vue en place ne peut pas être gardée : elle est alors remplacée en entier.
  function update(old, view) {
    const last = kept.get(old);
    if (!last || last.model.className !== view.className || [...last.live.values()].some((node) => !old.contains(node))) return false;
    const model = view.cloneNode(true), live = new Map();
    renew(last.model, model, view, last.live, live);
    kept.set(old, { model, live });
    return true;
  }

  function read(def, node, item) {
    try { return isWidget(item.id) ? def.read(optionsOf(item), item.id) : def.read(node); } catch { return null; }
  }

  // Rend « true » quand la bannière vient d'être redessinée.
  function paint(node, item) {
    const def = defOf(item.id);
    const type = typeOf(item.id);
    const style = styleOf(item);
    const mount = def.mount?.(node) ?? node;
    dress(node, item);
    def.extra?.(node, style, isPlain(item) ? {} : optionsOf(item)); // ce qu'une carte ajoute à sa vue d'origine
    const plain = B.isNative(item.id, style);
    const data = plain ? null : read(def, node, item);
    // Donnée pas encore arrivée : on attend un peu avant de se rabattre sur la vue d'origine.
    setData(node, "i42Wait", !plain && !data && performance.now() < 6000);
    if (!data) {
      if ("i42View" in mount.dataset) {
        delete mount.dataset.i42View;
        $(":scope > .i42-view", mount)?.remove();
        drawn.delete(mount);
      }
      if (isWidget(item.id) && !$(".v-empty", mount)) mount.prepend(h("div", "i42-view", [h("p", "v-empty", "Not available on this page.")]));
      return;
    }
    let key = "";
    try { key = JSON.stringify([style, optionsOf(item), def.key ? def.key(data) : data]); } catch { key = `${style} ${Date.now()}`; }
    const old = $(":scope > .i42-view", mount);
    if (old && drawn.get(mount) === key) return;
    let view;
    try { view = buildView(def, type, style, data, item); } catch (error) { console.debug("Intra Refresh", type, style, error); return; }
    const scroll = old?.scrollTop ?? 0;
    setData(mount, "i42View", def.own ? "own" : "on");
    if (!old || !def.keep || !update(old, view)) {
      if (def.keep) remember(view);
      if (old) old.replaceWith(view);
      else mount.append(view);
      if (scroll) view.scrollTop = scroll; // le mettre à zéro pour rien ferait recalculer la page
    }
    drawn.set(mount, key);
    return type === "banner";
  }

  // Rangées nécessaires pour que rien ne défile dans chaque carte. Toutes à la fois : préparer, lire, remettre. Une par une, la page se recalculait pour chacune.
  function measureNeeds(nodes) {
    const space = gap();
    const plans = nodes.map((node) => {
      const banner = $(":scope > .profile-banner", node);
      if (banner) return { node, banner };
      // Les poignées dépassent un peu de la carte : on mesure la liste qu'elle contient, pas la carte elle-même.
      const inside = $$(LISTS, node);
      // Sans liste (la frise des milestones), c'est la carte qu'on mesure : pendant « Customize », ses poignées et son débordement visible
      // faussaient sa hauteur, et elle changeait de taille en sortant. Elle est mesurée comme hors de ce mode (styles/board/editor.css).
      return { node, lists: inside.length ? inside : [node], bare: !inside.length };
    });
    const bare = plans.filter((plan) => plan.bare);
    for (const { node } of bare) node.classList.add("i42-measured");
    const found = plans.map(({ node, banner, lists }) => {
      if (banner) return Math.ceil((bannerNeed(node, banner) + space) / ROW);
      const extra = Math.max(0, ...lists.map((list) => list.scrollHeight - list.clientHeight));
      return Math.ceil((node.offsetHeight + extra + space) / ROW);
    });
    for (const { node } of bare) node.classList.remove("i42-measured");
    return found;
  }
  // Bannière : sur téléphone, l'intra ajoute la photo au-dessus.
  function bannerNeed(node, banner) {
    const photo = $(":scope > .profile-mobile-image", node)?.offsetHeight ?? 0;
    const view = $(":scope > .i42-view", banner)?.scrollHeight ?? 0; // elle défile dans la bannière : sa vraie hauteur est la sienne
    // La photo du site, agrandie : centrée, elle déborde aussi vers le haut, ce que scrollHeight ne compte pas.
    const own = node.dataset.i42Sized && !view ? $(".user-image", banner) : null;
    const image = own?.offsetHeight ? own.offsetHeight + 2 * parseFloat(getComputedStyle(own).marginTop) : 0;
    return Math.max(node.offsetHeight, photo + Math.max(banner.scrollHeight, view, image));
  }

  // box : place dans la grille ; null pour la retirer.
  function place(node, box) {
    const area = box ? `${box.y + 2} / ${box.x + 1} / span ${box.h} / span ${box.w}` : "";
    if (node.style.gridArea.replace(/\s+/g, " ") === area) return;
    if (area) node.style.setProperty("grid-area", area, "important");
    else node.style.removeProperty("grid-area");
  }

  Object.assign(B, { setData, setStyle, isApart, dress, strip, buildView, read, paint, measureNeeds, place });
})();
