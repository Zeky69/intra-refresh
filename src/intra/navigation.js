// Menu de gauche : un accès direct aux clusters, juste sous « Projects ».
(() => {
  const { $, el } = I42.dom;
  const { CLUSTERS } = I42.page;

  function addClusters() {
    const menu = $(".main-left-navbar");
    const before = menu?.querySelector('a[href^="https://projects.intra.42.fr"]') ?? menu?.querySelector('a[href^="https://meta.intra.42.fr"]');
    if (!before || $(`a[href="${CLUSTERS}"]`, menu)) return;
    const here = location.hostname === "meta.intra.42.fr" && /\/clusters\/?$/.test(location.pathname);
    // Même icône que « Clusters » dans le menu de la page Meta.
    const link = el("a", here ? "active" : "inactive", [
      el("span", "iconf-map-location", ""), " ", el("span", "visible-overlay", " Clusters "),
    ]);
    link.href = CLUSTERS;
    before.closest("li").after(el("li", "i42-nav", [link]));
  }

  I42.onScan(addClusters);
})();
