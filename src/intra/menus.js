// Menus de côté : marque la page ouverte, que le site n'indique pas (Projects, Meta, Shop, E-learning, Companies).
// L'apparence est dans src/styles/menus.css.
(() => {
  const { $, $$ } = I42.dom;
  const LINKS = ".app-sidebar-left a[href], .pro-navbar a[href]";
  const site = location.hostname.split(".")[0];

  // Une même page peut avoir deux adresses : tout est ramené à celle du menu.
  function path({ pathname, hash }) {
    const plain = pathname.replace(/\/+$/, "") || "/";
    if (site === "projects") {
      if (plain === "/" && hash === "#projects") return "/projects/list"; // notre liste, voir projects/list.js
      const team = plain.match(/^\/([^/]+)\/[^/]+$/); // /<projet>/<login> : l'équipe d'un de tes projets
      if (team && team[1] !== "projects") return `/projects/${team[1]}`;
    }
    if (site === "meta" && plain === "/") return "/articles";
    return plain;
  }

  function currentLink() {
    // Boutique : les catégories filtrent la page sans changer d'adresse, et elle s'ouvre toujours sur ce qui est disponible.
    if (site === "shop" && /^\/(products\/?)?$/.test(location.pathname)) return $("[data-available-filter]");
    const here = path(location);
    const inside = (to) => here === to || (to !== "/" && here.startsWith(`${to}/`));
    // L'adresse la plus précise gagne : « Exam Rank 05 » avant « List projects ».
    return $$(LINKS)
      .filter((a) => a.origin === location.origin && inside(path(a)))
      .sort((a, b) => path(b).length - path(a).length)[0];
  }

  function mark(link) {
    for (const a of $$(LINKS)) {
      a.classList.toggle("i42-here", a === link);
      if (a === link) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    }
  }

  function start() {
    mark(currentLink());
    if (site === "shop") addEventListener("click", (e) => {
      const link = e.target.closest?.(".shop-sidebar-item a");
      if (link?.protocol === "javascript:") mark(link);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
  addEventListener("hashchange", () => mark(currentLink()));
})();
