// Menu « Transcript » de la carte Projects. Le formulaire reste celui du site : rien n'est rempli ni envoyé à ta place.
// Trois défauts du site corrigés : la carte coupait le menu, choisir un PDF dans la liste le refermait, et le clavier n'agissait pas dans la liste.
(() => {
  const I42 = globalThis.I42;
  const { $, $$ } = I42.dom;
  const GAP = 6;
  const EDGE = 8; // distance gardée avec le bord de la fenêtre
  const known = new WeakSet();

  const canFloat = (box, menu) => I42.state.on && !box.closest(".i42-plain") && typeof menu.showPopover === "function";

  // Au-dessus de tout (« popover ») : plus aucune carte ne peut couper le menu. Il reste à sa place dans la page, le site le retrouve.
  function place(button, menu) {
    const from = button.getBoundingClientRect();
    const width = menu.offsetWidth;
    const left = Math.max(EDGE, Math.min(from.left, document.documentElement.clientWidth - width - EDGE));
    menu.style.setProperty("--t-left", `${Math.round(left + scrollX)}px`);
    menu.style.setProperty("--t-top", `${Math.round(from.bottom + scrollY + GAP)}px`);
  }
  function sync(box, button, menu) {
    const open = box.classList.contains("open");
    if (open && canFloat(box, menu)) {
      if (!menu.hasAttribute("popover")) menu.setAttribute("popover", "manual");
      if (!menu.matches(":popover-open")) menu.showPopover();
      place(button, menu);
    } else if (menu.hasAttribute("popover")) {
      if (menu.matches(":popover-open")) menu.hidePopover();
      menu.removeAttribute("popover");
    }
  }

  function prepare(box) {
    const button = $(".school-record-button", box);
    const menu = $(".dropdown-menu", box);
    if (!button || !menu || known.has(box)) return;
    known.add(box);
    // Les libellés du site ne désignent aucun champ : un clic dessus ne faisait rien, et un lecteur d'écran lisait des champs sans nom.
    $$(".form-group", menu).forEach((group, i) => {
      const label = $("label", group);
      const field = $("input, select", group);
      if (!label || !field || label.htmlFor) return;
      field.id ||= `i42-transcript-${i}`;
      label.htmlFor = field.id;
    });
    // Le script du site ferme le menu à tout clic hors d'un champ de texte. Le bouton d'envoi, lui, le referme toujours.
    menu.addEventListener("click", (event) => { if (I42.state.on && !event.target.closest('[type="submit"]')) event.stopPropagation(); });
    menu.addEventListener("keydown", (event) => {
      if (!I42.state.on) return;
      event.stopPropagation(); // sinon il bloque les flèches et la barre d'espace dans la liste
      if (event.key !== "Escape") return;
      button.click();
      button.focus();
    });
    const update = () => sync(box, button, menu);
    new MutationObserver(update).observe(box, { attributes: true, attributeFilter: ["class"] });
    addEventListener("resize", () => { if (menu.matches(":popover-open")) place(button, menu); });
    I42.settings.onChanged(update);
  }

  I42.onScan(() => { for (const box of $$(".school-record-container")) prepare(box); });
})();
