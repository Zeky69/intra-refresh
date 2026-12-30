// Cartes : les briques de dessin communes (anneau, barre, lien, photo, colonnes…).
// Chargé avant les cartes : c'est lui qui crée les deux listes où elles s'inscrivent.
//
// I42.CARDS : les cartes du site, redessinées. I42.WIDGETS : les cartes ajoutées par l'extension.
// « classic » est la vue par défaut (celle du site ou de src/intra/) : rien n'est redessiné.
// Les autres styles lisent les mêmes données et dessinent une vue. Donnée illisible : la carte reste en « classic ».
//
// min : largeur (sur 24) et hauteur (en rangées de 10 px) au-dessous desquelles la carte n'est plus lisible.
// sample : exemple montré dans l'aperçu des styles quand la carte est vide chez la personne.
// size : taille à l'ajout. tick : redessinée chaque seconde (sans reconstruire la carte).
// Dans « styles », la première entrée est celle affichée par défaut.
// L'ordre d'inscription, celui du manifeste, est aussi celui de la galerie d'ajout.
(() => {
  const I42 = globalThis.I42;
  const { $, $$, el: h, svg, button: action } = I42.dom;
  const { part, day } = I42.cardMath;

  I42.CARDS = {};
  I42.WIDGETS = {};

  const text = (node) => node?.textContent.trim().replace(/\s+/g, " ") ?? "";

  function ring(done, big, small, className = "") {
    const length = 2 * Math.PI * 44;
    const on = svg("circle", { class: "on", cx: 50, cy: 50, r: 44, "stroke-dasharray": `${(part(done) / 100) * length} ${length}` });
    const drawing = svg("svg", { viewBox: "0 0 100 100", "aria-hidden": "true" }, [
      svg("circle", { cx: 50, cy: 50, r: 44 }),
      ...(done > 0 ? [on] : []),
    ]);
    const node = h("div", `v-ring ${className}`, [
      drawing,
      h("div", "", [h("strong", "", big), ...(small ? [h("span", "", small)] : [])]),
    ]);
    node.style.setProperty("--i-ring", part(done) / 100); // lu par styles/effects/rings.css
    return node;
  }
  function bar(done, className = "") {
    const fill = h("i", "");
    fill.style.width = `${part(done)}%`;
    return h("div", `v-bar ${className}`, [fill]);
  }
  function link(href, className, content) {
    const node = h("a", className, content);
    node.href = href;
    if (node.hostname && !node.hostname.endsWith(".intra.42.fr")) {
      node.rel = "noopener noreferrer";
      node.title = node.hostname;
    }
    return node;
  }
  // Une photo se pose directement : les initiales ne servent que s'il n'y en a pas, ou si elle manque.
  function image(src, className, letters = "") {
    if (!src) return h("span", `v-photo ${className}`, letters.slice(0, 2));
    const picture = new Image();
    const box = h("span", `v-photo ${className}`, [picture]);
    Object.assign(picture, { alt: "", decoding: "sync", src, onerror: () => picture.replaceWith(letters.slice(0, 2)) });
    return box;
  }
  const head = (title, extra = "") => h("div", "v-head", [h("strong", "", title), ...(extra ? [h("span", "", extra)] : [])]);
  const empty = (message) => h("p", "v-empty", message);

  // Un clic sur la copie déclenche l'élément d'origine : menus, fenêtres et liens du site continuent de marcher.
  function proxy(original) {
    const copy = original.cloneNode(true);
    for (const node of [copy, ...$$("[id]", copy)]) node.removeAttribute("id");
    copy.i42From = original; // une copie n'est gardée d'un dessin à l'autre que si elle agit encore sur le même élément (board/card.js)
    copy.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      original.click();
    });
    return copy;
  }

  // Une colonne par jour. label : « week » écrit les heures et le nom des jours, « letters » leur initiale, « month » une date sur cinq.
  // dayHours : les heures au-dessus de chaque colonne. top : la hauteur commune à plusieurs groupes de colonnes.
  const dayHint = (date, minutes) =>
    `${day(date, { weekday: "long", day: "numeric", month: "short" })}: ${minutes ? I42.hours(minutes) : "no logtime"}`;
  function columns(days, label, { dayHours = false, top = Math.max(60, ...days.map((d) => d.minutes)) } = {}) {
    const week = label === "week";
    return h("div", "v-columns", days.map((d) => {
      const fill = h("i", d.minutes ? "on" : "");
      fill.style.height = `${d.minutes ? Math.max(4, (d.minutes / top) * 100) : 0}%`;
      const date = d.date.getDate() % 5 === 0 || d.today ? String(d.date.getDate()) : "";
      const column = h("div", d.today ? "today" : "", [
        ...(week ? [h("b", "", d.minutes ? I42.hours(d.minutes) : "")] : dayHours ? [h("b", "", I42.logtimeMath.shortHours(d.minutes))] : []),
        h("div", "", [fill]),
        h("span", "", week ? day(d.date, { weekday: "short" }) : label === "letters" ? day(d.date, { weekday: "narrow" }) : date),
      ]);
      if (d.next) column.classList.add("next"); else column.title = dayHint(d.date, d.minutes);
      return column;
    }));
  }

  // Où trouver une carte du site dans la page.
  const BOTH = ["home", "profile"];
  const HOME = ["home"];
  const block = (name) => () => $(`[data-i42-block="${name}"]`);
  const half = (test) => () => $$(".container-fullsize > .col-lg-6").find(test) ?? null;
  const column = (selector) => half((node) => $(selector, node));
  const titled = (name) => half((node) => text($(".profile-title", node)).startsWith(name));
  const either = (name, find) => (page) => (page === "home" ? block(name)() : find());
  const boxed = (root) => $(".boxed", root);

  I42.svg = svg;
  I42.kit = {
    $, $$, h, svg, action, text, ring, bar, link, image, head, empty, proxy, columns, dayHint,
    HOME, BOTH, block, column, titled, either, boxed,
  };
})();
