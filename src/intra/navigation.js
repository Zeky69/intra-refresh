// Menu de gauche : un accès direct aux clusters, juste sous « Projects ».
(() => {
  const { $, el } = I42.dom;
  const { CLUSTERS } = I42.page;

  // « Clusters » : l'icône que 42 lui donne dans le menu de Meta, au trait fin comme ses voisines.
  const icon = () => I42.glyph("clusters", "i42-nav-icon");

  function addClusters() {
    const menu = $(".main-left-navbar");
    const before = menu?.querySelector('a[href^="https://projects.intra.42.fr"]') ?? menu?.querySelector('a[href^="https://meta.intra.42.fr"]');
    if (!before || $(`a[href="${CLUSTERS}"]`, menu)) return;
    const here = location.hostname === "meta.intra.42.fr" && /\/clusters\/?$/.test(location.pathname);
    const link = el("a", here ? "active" : "inactive", [
      icon(), " ", el("span", "visible-overlay", " Clusters "),
    ]);
    link.href = CLUSTERS;
    before.closest("li").after(el("li", "i42-nav", [link]));
  }

  // Le menu de la v3 : des icônes seules. Le même dessin de trait que les siennes, et le nom au survol, qu'elle n'a pas.
  function addClustersV3() {
    const projects = $('.sidebar-animation a[href^="https://projects.intra.42.fr"]');
    if (!projects || $(".i42-nav", projects.parentElement)) return;
    projects.after(el("a", `${projects.className} i42-nav`, [icon()], { href: CLUSTERS, title: "Clusters", "aria-label": "Clusters" }));
  }

  I42.onScan(I42.onV3 ? addClustersV3 : addClusters);
})();
