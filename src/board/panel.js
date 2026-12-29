// Mode « Customize » : le panneau de droite. Son contenu vient des fichiers panel-*.js.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { $, $$, el: h } = I42.dom;
  const { state, nameOf, elementOf, button, icon } = B;

  let scrolled = 0;
  // mode : card, add, looks, effects ou deco ; vide pour fermer.
  function openPanel(mode) {
    const { edit } = state;
    edit.mode = mode;
    if (mode !== "card") edit.selected = "";
    for (const node of $$(".i42-tools")) node.classList.toggle("on", node.parentElement.dataset.i42Card === edit.selected);
    if (!mode) { state.panel?.remove(); state.panel = null; } else {
      if (!state.panel) {
        const panel = state.panel = h("aside", "i42-panel");
        // Le défilement est noté quand il bouge : le lire en plein changement obligerait à recalculer toute la page.
        panel.addEventListener("scroll", () => { scrolled = panel.scrollTop; }, { passive: true });
        document.body.append(panel);
      } else if (scrolled) state.panel.scrollTop = 0;
      scrolled = 0;
      drawPanel();
    }
    B.drawBar();
  }
  // Ferme, et rend le focus à la carte qui était choisie.
  function closePanel() {
    const id = state.edit.selected;
    openPanel("");
    $(`[data-i42-card="${id}"] .i42-grip`)?.focus({ preventScroll: true });
  }

  function contentOf(mode, item) {
    if (mode === "add") return ["Add a card", B.gallery()];
    if (mode === "looks") return ["Style", B.looks()];
    if (mode === "effects") return ["Effects", B.effects()];
    if (mode === "deco") return ["Stickers & drawing", B.deco()];
    return [nameOf(item), B.settings(item)];
  }
  // Redessine tout, en gardant le défilement et l'élément qui a le focus.
  function drawPanel() {
    const { edit, panel } = state;
    if (!panel) return;
    const active = panel.contains(document.activeElement) ? document.activeElement.dataset.key : "";
    const scroll = scrolled;
    const item = edit.items.find((other) => other.id === edit.selected);
    if (edit.mode === "card" && !item) return openPanel("");
    // Le panneau se met du côté où il ne cache pas la carte choisie. Mesurée d'abord : après, il faudrait recalculer la page deux fois.
    const box = item && panel.dataset.for !== edit.selected && elementOf(item)?.getBoundingClientRect();
    B.beginPanel();
    const [title, content] = contentOf(edit.mode, item);
    if (!panel.dataset.side || edit.mode !== "card" || panel.dataset.for !== edit.selected) {
      panel.classList.toggle("left", Boolean(box) && box.left + box.width / 2 > innerWidth / 2 && box.width < innerWidth * 0.6);
    }
    Object.assign(panel.dataset, { side: "set", for: edit.selected });
    panel.setAttribute("aria-label", title);
    const head = B.keep("header", "", () => h("header", "", [h("h2", "", ""), button("i42-close", [icon("close")], closePanel, "Close")])).node;
    if (head.firstChild.textContent !== title) head.firstChild.textContent = title;
    B.fill(panel, [head, ...content]);
    if (scroll) panel.scrollTop = scroll; // le redire à zéro ferait recalculer la page pour rien
    const target = active && $(`[data-key="${CSS.escape(active)}"]`, panel);
    if (target && target !== document.activeElement) target.focus({ preventScroll: true }); // resté en place : rien à refaire
  }

  Object.assign(B, { openPanel, closePanel, drawPanel });
})();
