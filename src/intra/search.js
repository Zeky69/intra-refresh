// Barre du haut : la recherche du site dit ce qu'on peut y chercher.
(() => {
  const { $ } = I42.dom;

  function readSearch() {
    const input = $('.main-navbar-search .search-input[placeholder="search..."]');
    if (input && I42.state.on) input.placeholder = "Search a login or a project";
  }

  I42.onScan(readSearch);
})();
