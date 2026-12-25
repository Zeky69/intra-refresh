// Briques communes à toutes les pages de l'intra. Chargé en premier : les autres fichiers y prennent leurs outils.
// Les scripts de contenu ne peuvent pas être des modules : ils partagent l'objet I42, invisible pour la page.
(() => {
  const I42 = (globalThis.I42 ??= {});
  const NS = "http://www.w3.org/2000/svg";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  // content : un texte, ou une liste de nœuds et de textes. Jamais de HTML.
  function el(tag, className, content, attributes) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof content === "string") node.textContent = content;
    else if (content) node.append(...content);
    for (const name in attributes) node.setAttribute(name, attributes[name]);
    return node;
  }
  function svg(tag, attributes = {}, children = []) {
    const node = document.createElementNS(NS, tag);
    for (const name in attributes) node.setAttribute(name, attributes[name]);
    node.append(...children);
    return node;
  }
  function button(className, content, onClick, label) {
    const node = el("button", className, content);
    node.type = "button";
    if (label) node.setAttribute("aria-label", label);
    node.addEventListener("click", onClick);
    return node;
  }
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  I42.dom = { $, $$, el, svg, button, calm };
  I42.el = el;
})();
