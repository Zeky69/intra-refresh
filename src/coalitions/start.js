// Pages de coalition : pose notre page par-dessus celle du site, et la retire. Rien du site n'est modifié : ses blocs sont seulement cachés.
(() => {
  const C = I42.coalitions;
  const { $, el } = I42.dom;
  const { state } = I42;
  const root = document.documentElement;
  const at = C.where(location.pathname);
  if (!at) return;

  let page = null;
  let gone = []; // les blocs du site que notre page remplace
  let failed = false;
  let ours = ""; // la couleur de ta coalition quand la page a été faite

  function drop() {
    root.classList.remove("i42-co-wait");
    if (!page) return;
    page.remove();
    page = null;
    for (const node of gone) node.classList.remove("i42-co-gone");
    dispatchEvent(new Event("resize")); // le graphique du site reprend sa taille
  }
  function fail() {
    failed = true;
    drop();
  }
  function build() {
    const host = $(".page-content > .row");
    if (page || failed || !state.on || !host) return;
    try {
      const data = C.read[at.page](host);
      const view = el("main", `i42-co i42-co-${at.page}`, C.pages[at.page](data, at, fail));
      if (data.color) C.tinted(view, data.color);
      gone = data.gone.filter(Boolean);
      for (const node of gone) node.classList.add("i42-co-gone");
      page = view;
      ours = state.coalition;
      host.prepend(view);
    } catch (error) {
      fail();
      if (!(error instanceof C.Unknown)) throw error; // un vrai bug : au journal (core/errors.js)
    } finally {
      root.classList.remove("i42-co-wait");
    }
  }

  const ready = () => document.readyState !== "loading" || $("footer.legal-mentions");
  function update() {
    if (!state.on) return drop();
    if (page && at.page !== "compare" && ours !== state.coalition) drop(); // ta coalition vient d'être connue : « Your coalition » se pose
    if (ready()) build();
  }
  I42.settings.onLoaded(update);
  I42.settings.onChanged(update);

  if (state.on) {
    if (at.page === "compare") C.ask(at.bloc).catch(() => {}); // l'échec est traité par la page
    if (!ready()) root.classList.add("i42-co-wait"); // rien à montrer tant que le site n'a pas tout écrit
  }
  if (ready()) return void build();
  // Construit dès que la page est lue, avant sa première image.
  const watch = new MutationObserver(() => { if (ready()) { watch.disconnect(); build(); } });
  watch.observe(root, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", () => { watch.disconnect(); build(); root.classList.remove("i42-co-wait"); });
})();
