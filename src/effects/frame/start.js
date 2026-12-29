// Cadres de photo : lit les données de la page, pose le cadre sur la grande photo et le retire. La photo garde sa place et sa taille.
(() => {
  const I42 = globalThis.I42;
  const { $, $$, el, svg } = I42.dom;
  const { SHAPES } = I42.frames;
  for (const name of Object.keys(I42.signature.all)) SHAPES[name] = () => ({}); // les cadres en 3D : la photo seule, leur toile vient par-dessus
  const PHOTOS = ".profile-on-users .user-image, .i42-view.w-banner .v-photo";
  const NAMES = Object.keys(SHAPES);
  let chosen = ""; // le cadre choisi
  const drawn = new WeakMap(); // photo -> ce qui a été dessiné

  const words = (node) => node?.textContent.trim().replace(/\s+/g, " ") ?? "";
  const levelOf = (banner) => {
    const source = $(".progress-container:not(.hidden) .on-progress", banner) ?? $(".on-progress", banner);
    return source ? I42.level(source.textContent) : null;
  };
  function projectsOf() {
    const { find } = I42.CARDS.projects;
    const card = find("home") ?? find("profile");
    return card ? I42.cardData.readProjects(card)?.length ?? null : null;
  }
  function dataOf(shape) {
    const banner = $(".profile-banner");
    const steps = I42.milestones.shownTimeline()?.steps ?? null;
    const done = steps ? steps.filter((step) => step.done).length : null;
    return {
      level: levelOf(banner), done, total: steps?.length ?? null,
      projects: shape === "orbite" ? projectsOf() : null,
      login: $(".login", banner)?.dataset.login || I42.cardData.loginHere() || "",
      campus: words($(".profile-infos-item .icon-location", banner)?.parentElement ?? $(".profile-infos-item .icon-location")?.parentElement),
      color: $(".coalition-flag--flag", banner)?.style.fill || I42.page.bannerColor() || "",
    };
  }

  const layer = (className, nodes) => svg("svg", { class: className, viewBox: "0 0 120 120", "aria-hidden": "true" }, nodes);
  function photoOf(host) {
    if (host.matches(".i42-picture-wait")) return { src: "", letters: "" };
    const src = $(":scope > img", host)?.src || host.style.backgroundImage.match(/url\("?(.+?)"?\)/)?.[1] || "";
    const letters = [...host.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.data).join("").trim();
    return { src, letters };
  }
  function build(shape, data, { src, letters }) {
    const { back = [], spin = [], front = [], icon } = SHAPES[shape](data);
    const photo = el("span", "f-photo", src ? "" : letters);
    if (src) { const picture = new Image(); picture.alt = ""; picture.decoding = "sync"; picture.src = src; photo.append(picture); }
    // L'écusson de la coalition, copié de la bannière du site.
    const badge = icon && $(".profile-banner .coalition-flag--icon")?.cloneNode(true);
    if (badge) for (const node of [badge, ...$$("[id]", badge)]) node.removeAttribute("id");
    const box = el("span", "f-box", [
      ...(back.length ? [layer("f-back", back)] : []), ...(spin.length ? [layer("f-spin", spin)] : []), photo,
      ...(front.length ? [layer("f-front", front)] : []), ...(badge ? [el("span", "f-icon", [badge])] : []),
    ]);
    // Un cadre redessiné reprend sa rotation où elle en était.
    box.style.setProperty("--f-at", `${-Math.round(performance.now())}ms`);
    // Couleur et épaisseur choisies.
    const thick = I42.fx.more("frameSize", 100) / 100;
    if (thick !== 1) for (const node of $$(":scope > svg [stroke-width]", box)) node.setAttribute("stroke-width", (node.getAttribute("stroke-width") * thick).toFixed(2));
    const portrait = el("span", `i42-portrait f-${shape}${I42.signature.all[shape] ? " f-signature" : ""}`, [box], { "aria-hidden": "true" });
    portrait.style.setProperty("--f-thick", thick);
    const color = I42.fx.more("frameColor");
    if (color) portrait.style.setProperty("--i-accent", color);
    return portrait;
  }

  function put() {
    const shape = chosen;
    if (!shape) return;
    const hosts = $$(PHOTOS);
    if (!hosts.length) return;
    const data = dataOf(shape);
    for (const host of hosts) {
      const photo = photoOf(host);
      const key = JSON.stringify([shape, data, photo, I42.fx.more("frameColor"), I42.fx.more("frameSize")]);
      const old = $(":scope > .i42-portrait", host);
      if (old && drawn.get(host) === key) continue;
      const frame = build(shape, data, photo);
      if (old) old.replaceWith(frame); else host.append(frame);
      I42.signature.dress(frame.firstChild, shape);
      host.classList.add("i42-framed");
      drawn.set(host, key);
    }
  }
  function clear() {
    I42.signature.undress();
    for (const frame of $$(".i42-portrait")) frame.remove();
    for (const host of $$(".i42-framed")) host.classList.remove("i42-framed");
  }

  I42.fx.add("frame", Object.fromEntries(NAMES.map((name) => [name, () => {
    chosen = name;
    put();
    return () => { chosen = ""; clear(); };
  }])));
  I42.onScan(put, { measures: true });
})();
