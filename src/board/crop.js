// Recadrer la bannière ou la photo de profil : on fait glisser l'image dans une fenêtre qui a la vraie forme de sa place sur la page.
// La position s'enregistre dans deco.crop, en millièmes : { photo: [x, y] }, comme background-position. Le zoom refait l'image, à partir
// de l'originale gardée dans ce navigateur (pictures.source) : chez les autres, elle arrive déjà zoomée.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B || !I42.pictures) return;
  const { $, $$, el: h } = I42.dom;
  const { state, button, say, optionsOf, typeOf } = B;
  const { pictures } = I42;
  const MOST = 4; // zoom le plus fort
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  let draft = null; // le recadrage en cours, tant qu'il n'est pas posé sur la page : { kind, id, x, y, zoom }
  let turn = 0;
  let held = false;

  // ---------- La place de l'image sur la page ----------
  function placeOf(kind) {
    const card = B.elementOf({ id: "banner" });
    if (!card) return null;
    if (kind === "banner") return card.matches(".profile-banner") ? card : $(".profile-banner", card);
    for (const selector of [".f-photo", ".v-photo, .user-image"]) {
      const node = $$(selector, card).find((one) => !one.closest(".i42-tools") && one.getClientRects().length);
      if (node) return node;
    }
    return null;
  }
  // Une image cachée par un dessin ou un fond uni ne se recadre pas : rien ne bougerait.
  function hidden(kind) {
    const item = state.edit.items.find(({ id }) => typeOf(id) === "banner");
    return kind === "banner" && Boolean(I42.state.fx?.cover || (item && optionsOf(item).photo));
  }
  // La position portée, choisie ou non : lue sur la page, en fractions.
  function positionOf(node) {
    const image = $(":scope > img", node);
    const words = image ? getComputedStyle(image).objectPosition : getComputedStyle(node).backgroundPosition;
    const [x, y] = words.split(" ").map((word) => (word.endsWith("%") ? parseFloat(word) / 100 : 0.5));
    return { x: clamp(x ?? 0.5, 0, 1), y: clamp(y ?? 0.5, 0, 1) };
  }

  // ---------- Poser le recadrage ----------
  async function bake({ kind, id, x, y, zoom }) {
    const { encode, KINDS } = B.pictureTools;
    const from = pictures.sourceOf(id)?.data ?? pictures.dataOf(id);
    const picture = await createImageBitmap(pictures.blobOf(from));
    try {
      const [w, h1] = [picture.width / zoom, picture.height / zoom];
      const data = await encode(picture, KINDS[kind], [x * (picture.width - w), y * (picture.height - h1), w, h1]);
      return { id: await globalThis.I42_CLEAN.pictureId(data), data, from };
    } finally { picture.close(); }
  }
  // at : la position à garder, ou rien pour celle de départ. tag : les flèches d'affilée ne comptent que pour une annulation.
  function commit(at, tag = "") {
    const { edit } = state;
    const now = draft;
    if (!edit || !now || pictures.ids()[now.kind] !== now.id) { draft = null; return; }
    const mine = ++turn;
    const wear = (id) => {
      if (!tag) edit.tag = "";
      B.pictureTools.wear(now.kind, id, tag || "crop", at);
      if (draft === now) draft = null;
      if (!held) B.drawPanel();
    };
    if (now.zoom === (pictures.sourceOf(now.id)?.zoom ?? 1) && now.zoom === 1) return wear(now.id);
    const work = bake(now).then(({ id, data, from }) => {
      if (mine !== turn || state.edit !== edit) return;
      pictures.source(id, { data: from, zoom: now.zoom });
      pictures.add({ [id]: data });
      wear(id);
    }).catch(() => say("This picture cannot be cropped.")).finally(() => { if (B.pending === work) B.pending = null; });
    B.pending = work; // « Done » attend que l'image soit prête (editor.js)
  }

  // ---------- Dans le panneau ----------
  function crop(kind) {
    const id = pictures.ids()[kind];
    const linked = pictures.isLink(id);
    const place = id && (linked ? pictures.urlOf(id) : pictures.dataOf(id)) && !hidden(kind) && placeOf(kind);
    if (!place) return [];
    if (!pictures.sourcesRead()) { pictures.readSources().then(() => { if (state.edit) B.drawPanel(); }); return []; }
    const source = pictures.sourceOf(id);
    const saved = I42.state.deco?.crop?.[kind];
    const start = { kind, id, zoom: source?.zoom ?? 1, ...(saved ? { x: saved[0] / 1000, y: saved[1] / 1000 } : positionOf(place)) };
    const now = draft?.kind === kind && draft.id === id ? draft : start;
    const gif = linked || globalThis.I42_CLEAN.isAnimated(pictures.dataOf(id)); // un lien se déplace, mais ne se zoome pas : l'image n'est pas ici
    const W = (place.offsetWidth || 1) / (place.offsetHeight || 1), H = 1; // la fenêtre, en unités de sa hauteur
    const look = getComputedStyle(place);

    const url = linked ? pictures.urlOf(id) : pictures.urlOfData(source?.data ?? pictures.dataOf(id));
    const images = ["back", "front"].map((name) => Object.assign(h("img", name), { src: url, alt: "", draggable: false }));
    const clip = h("div", "clip", [images[1]]);
    Object.assign(clip.style, { borderRadius: look.borderRadius, clipPath: look.clipPath });
    const frame = h("div", "window", [images[0], clip]);
    frame.style.aspectRatio = String(W);
    const stage = h("div", `i42-crop ${kind}`, [frame], { tabindex: "0", role: "group", "aria-label": "Move the picture: drag it, or use the arrow keys" });
    stage.dataset.key = `crop-${kind}`;

    // Taille de l'image, dans l'unité de la fenêtre.
    const sizeOf = () => {
      const [w, h1] = [images[1].naturalWidth || 1, images[1].naturalHeight || 1];
      const k = Math.max(W / w, H / h1) * now.zoom;
      return [w * k, h1 * k];
    };
    function draw() {
      const [w, h1] = sizeOf();
      const style = { width: `${(w / W) * 100}%`, height: `${(h1 / H) * 100}%`, left: `${((now.x * (W - w)) / W) * 100}%`, top: `${((now.y * (H - h1)) / H) * 100}%` };
      for (const image of images) Object.assign(image.style, style);
    }
    // left, top : le coin de l'image. Un sens où l'image tient juste ne bouge pas.
    function moveTo(left, top) {
      const [w, h1] = sizeOf();
      if (w - W > 0.002) now.x = clamp(left / (W - w), 0, 1);
      if (h1 - H > 0.002) now.y = clamp(top / (H - h1), 0, 1);
      draft = now;
      draw();
    }
    const corner = () => { const [w, h1] = sizeOf(); return [now.x * (W - w), now.y * (H - h1)]; };
    // Le zoom garde le milieu de la fenêtre au même endroit de l'image.
    function zoomTo(zoom) {
      const [w, h1] = sizeOf(), [left, top] = corner();
      now.zoom = clamp(zoom, 1, MOST);
      const [w2, h2] = sizeOf();
      moveTo(W / 2 - ((W / 2 - left) / w) * w2, H / 2 - ((H / 2 - top) / h1) * h2);
      if (range) { range.value = Math.round(now.zoom * 100); shown.textContent = `${range.value} %`; }
    }
    const keep = (tag) => commit([Math.round(now.x * 1000), Math.round(now.y * 1000)], tag);
    // Flèches et pincement : posé après une pause, ou dès qu'on fait autre chose (B.settle).
    let rest = 0;
    const flush = () => { clearTimeout(rest); B.waiting.delete(flush); keep(`crop-${kind}`); };
    const soon = () => { clearTimeout(rest); B.waiting.add(flush); rest = setTimeout(flush, 350); };

    for (const image of images) image.addEventListener("load", draw);
    draw();
    stage.addEventListener("pointerdown", (event) => {
      if (event.button || held) return;
      event.preventDefault();
      stage.focus({ preventScroll: true });
      stage.setPointerCapture(event.pointerId);
      held = true;
      const box = frame.getBoundingClientRect(), [left, top] = corner();
      let moved = false;
      const move = (to) => { moved = true; moveTo(left + ((to.clientX - event.clientX) / box.width) * W, top + ((to.clientY - event.clientY) / box.height) * H); };
      const end = () => {
        held = false;
        stage.removeEventListener("pointermove", move);
        for (const type of ["pointerup", "pointercancel"]) stage.removeEventListener(type, end);
        if (moved) keep();
      };
      stage.addEventListener("pointermove", move);
      for (const type of ["pointerup", "pointercancel"]) stage.addEventListener(type, end);
    });
    stage.addEventListener("keydown", (event) => {
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
      if (!step || event.metaKey || event.ctrlKey || event.altKey) return;
      event.preventDefault();
      event.stopPropagation();
      const [left, top] = corner(), far = event.shiftKey ? 0.1 : 0.02;
      moveTo(left + step[0] * far * W, top + step[1] * far * H);
      soon();
    });
    // Deux doigts qui s'écartent sur le pavé tactile. Un défilement normal reste au panneau.
    stage.addEventListener("wheel", (event) => {
      if (!event.ctrlKey || gif) return;
      event.preventDefault();
      zoomTo(now.zoom * Math.exp(-event.deltaY / 120));
      soon();
    }, { passive: false });

    const range = gif ? null : Object.assign(h("input", ""), { type: "range", min: 100, max: MOST * 100, value: Math.round(now.zoom * 100), id: `i42-crop-zoom-${kind}` });
    const shown = h("span", "", `${Math.round(now.zoom * 100)} %`);
    const field = [];
    if (range) {
      range.dataset.key = `crop-zoom-${kind}`;
      range.addEventListener("input", () => zoomTo(Number(range.value) / 100));
      range.addEventListener("change", () => keep(`crop-${kind}`));
      const name = h("label", "", "Zoom");
      name.htmlFor = range.id;
      field.push(h("div", "i42-field", [h("div", "i42-field row", [name, shown]), range]));
    }
    const reset = button("", "Reset", () => { draft = { ...now, x: 0.5, y: 0.5, zoom: 1 }; commit(undefined); say("Picture back to its whole size."); });
    reset.dataset.key = `crop-reset-${kind}`;
    reset.disabled = !saved && now.zoom === 1;
    const help = h("p", "i42-pics-note", linked ? "Drag the picture to move it. A picture from a link cannot be zoomed." : gif ? "Drag the picture to move it. An animated picture cannot be zoomed: it would stop moving." : "Drag the picture to choose what shows.");
    return [stage, ...field, h("div", "i42-crop-end", [help, reset])];
  }
  B.crop = crop;
})();
