// Mode « Customize » : aperçu d'une carte, la vraie en plus petit. Avec un exemple si elle est vide chez la personne.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { $, $$, el: h } = I42.dom;
  const { typeOf, defOf, isWidget, optionsOf, elementOf, dress, strip, buildView, read } = B;

  const isEmpty = (data) => !data || data.none || data.wait || (Array.isArray(data) && !data.length) || data.list?.length === 0;

  // Copie de la carte d'origine, sans rien de ce que l'extension y a posé.
  function copyOf(node) {
    const original = node.cloneNode(true);
    strip(original);
    for (const inner of $$(".i42-tools, .i42-view, #attendance_container", original)) inner.remove();
    for (const inner of [original, ...$$("[id]", original)]) if (inner.id !== "skill-chart") inner.removeAttribute("id");
    for (const inner of $$("[inert]", original)) inner.inert = false;
    original.removeAttribute("style");
    return original;
  }

  function preview(item, style) {
    const def = defOf(item.id);
    const type = typeOf(item.id);
    const node = elementOf(item);
    const box = h("div", `i42-preview${def.wide ? " wide" : ""}`);
    box.inert = true;
    const fake = h("div", `i42-fake${def.bare ? " bare" : ""}`);
    dress(fake, { ...item, s: style, o: { ...optionsOf(item), size: "" } });
    delete fake.dataset.i42Card;
    let data = node || isWidget(item.id) ? read(def, node, item) : null;
    if (def.sample && isEmpty(data)) data = def.sample();
    if (!isWidget(item.id) && style === "classic") {
      if (node) { fake.classList.add("bare"); fake.append(copyOf(node)); }
    } else if (data) {
      const banner = type === "banner" && node && $(".profile-banner", node);
      if (banner) {
        fake.classList.add("profile-banner");
        fake.style.backgroundImage = banner.style.backgroundImage;
        const at = banner.style.backgroundPosition;
        if (at) fake.style.setProperty("background-position", at, "important");
        const photo = !banner.classList.contains("i42-pictured") && $(".improved-intra-banner", banner)?.cloneNode();
        if (photo) fake.append(photo);
      }
      try { fake.append(buildView(def, type, style, data, item)); } catch {}
    }
    box.append(fake);
    return box;
  }

  Object.assign(B, { preview });
})();
