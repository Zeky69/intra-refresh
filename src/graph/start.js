// Holy Graph : démarrage, dès que l'extension est active, et retour au graphe d'origine quand on la coupe.
(() => {
  const G = I42.graph;
  if (!G) return;
  const S = G.state;
  const { cleanLook, loaded, sourceOf, hideCard, draw, wait, open, change, dress, build } = G;
  const root = document.documentElement;

  let started = false;
  function start() {
    if (started || !root.classList.contains("i42")) return;
    started = true;
    root.classList.add("i42-graphing"); // avant le premier affichage : l'ancien graphe n'apparaît pas une fraction de seconde
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready, { once: true }); else ready();
  }

  function ready() {
    const canvas = document.querySelector("canvas#view, canvas.graph-canvas");
    S.campus = document.querySelector("#graph_campus")?.value ?? "";
    const options = [...document.querySelectorAll("#graph_cursus option")].filter((o) => /^\d+$/.test(o.value));
    if (!canvas || !/^\d+$/.test(S.campus) || !options.length) return root.classList.remove("i42-graphing"); // page inattendue : on n'y touche pas
    S.quest = canvas.dataset.quest ?? "";
    S.cursus = options.map((o) => [o.value, o.textContent.trim()]);
    S.layers = [...document.querySelectorAll("#graph_layer option")].flatMap((o) => {
      try {
        const ids = JSON.parse(o.value);
        return Array.isArray(ids) && ids.length ? [[o.textContent.trim(), new Set(ids)]] : [];
      } catch { return []; }
    });
    // Autre compte ou autre campus sur ce navigateur : on ne montre pas ses projets.
    S.source = sourceOf(canvas);
    const me = I42.myLogin?.() ?? "";
    S.visiting = Boolean(S.source.login) && S.source.login !== me;
    const owner = `${S.visiting ? S.source.login : me}@${S.campus}`;
    if (S.visiting || S.store.login !== owner) S.store = { login: owner, picked: "", lists: {} };
    if (!S.cursus.some(([id]) => id === S.store.picked)) S.store.picked = (options.find((o) => o.hasAttribute("selected")) ?? options[0]).value;
    build(canvas);
    wait();
    loaded.then(() => {
      if (!S.ui) return;
      dress();
      open(S.store.picked);
      chrome.storage.onChanged.addListener(follow);
    });
    addEventListener("scroll", hideCard, { passive: true });
    document.addEventListener("keydown", shortcut, true);
  }
  // Réglage changé dans un autre onglet ou sur un autre ordinateur.
  function follow(changes, area) {
    if (area !== "sync" || !changes.holy || S.saving || !S.ui) return;
    const next = cleanLook(changes.holy.newValue);
    if (JSON.stringify(next) !== JSON.stringify(S.look)) change(next, false);
  }
  // « / » ou « s », n'importe où dans la page : chercher un projet.
  function shortcut(e) {
    if (!S.ui || !root.classList.contains("i42") || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.("input, textarea, select, [contenteditable]")) return;
    if (e.key === "/" || e.key === "s") { e.preventDefault(); e.stopImmediatePropagation(); S.ui.search.focus(); }
  }

  // Une autre copie de l'extension, plus ancienne, pose aussi son graphe (core/alone.js ne peut pas la voir venir) : un seul reste.
  I42.onScan(() => {
    if (!S.ui || ![...document.querySelectorAll(".i42-graph")].some((node) => node !== S.ui.box)) return;
    hideCard();
    S.ui.box.remove();
    S.ui = S.plan = null; // sans plan, un dessin déjà demandé pour l'image suivante s'arrête de lui-même
  });

  start();
  new MutationObserver(() => {
    start();
    if (!root.classList.contains("i42")) hideCard();
    if (S.ui) requestAnimationFrame(() => {
      draw();
      if (!root.classList.contains("i42")) dispatchEvent(new Event("resize")); // le graphe d'origine reprend sa taille
    });
  }).observe(root, { attributes: true, attributeFilter: ["class"] });
})();
