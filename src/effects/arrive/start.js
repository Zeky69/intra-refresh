// Arrivée sur un profil : quand la jouer. Une fois par ouverture de page, chez soi ou chez quelqu'un qui partage le sien, jamais avec
// ton choix à toi sur le profil d'une autre personne. Dans « Customize », seulement en choisissant une vignette ou avec « Play it again ».
(() => {
  const I42 = globalThis.I42;
  const A = I42?.arrive;
  if (!A || !I42.settings.onProfile) return;
  const { visit } = I42.settings;
  // ms après l'affichage : tout de suite ou pas du tout, jamais par-dessus une page qu'on lit déjà. Chez quelqu'un, le temps que sa réponse arrive :
  // on ne sait qu'elle partage qu'à ce moment-là, donc à lire au moment de jouer.
  const tooLate = () => (visit.guest ? 1500 : 500);
  let played = false;

  const mine = () => (I42.mine ?? I42.onMyProfile)();
  const chosen = () => (visit.guest || mine() ? I42.fx.of("arrive") : "");
  const editing = () => document.documentElement.classList.contains("i42-editing") || location.hash === "#customize";
  const paintedAt = () => performance.getEntriesByName("first-contentful-paint")[0]?.startTime;
  // Ce script lui-même n'arrive que s'il est demandé (core/late.js) : l'attendre, sur une page qui bloque, ne compte pas comme du retard.
  const loading = Math.min(1500, performance.now() - I42.late.since("+arrive"));
  const reading = (since) => performance.now() - since - loading > tooLate() || navigator.userActivation?.hasBeenActive || scrollY > 40;

  let waiting = false;
  function arrive() {
    if (played || !chosen()) return;
    if (document.hidden) return later();
    const since = paintedAt();
    if (editing() || (since !== undefined && reading(since))) { played = true; return; }
    A.play(chosen(), { wait: true, soft: since !== undefined, onStart: () => { played = true; }, onHidden: later });
  }
  // Onglet ouvert derrière : l'arrivée attend qu'on vienne le voir.
  function later() {
    if (waiting) return;
    waiting = true;
    document.addEventListener("visibilitychange", () => { waiting = false; arrive(); }, { once: true });
  }

  // Suit le choix affiché, comme I42.fx.add, mais sans repartir quand la couleur ou la vitesse change.
  I42.fx.detail("arrive", chosen, () => { arrive(); return A.stop; });
  // Toute première visite : on ne sait à qui est la page qu'une fois la barre du haut lue.
  document.addEventListener("DOMContentLoaded", () => { if (!played) I42.fx.sync(); });
  // Une vignette du menu : un aperçu. Le clic est vu ici après que le choix est posé.
  document.addEventListener("click", ({ target }) => { if (target.closest?.('[data-key^="fx-arrive-"]')) A.play(chosen()); });
})();
