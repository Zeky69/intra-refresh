// Style Holo : le reflet du bord des cartes tourne avec la souris (--l-turn, lue par styles/looks/details-3.css).
// Rien ne tourne quand la souris est immobile, avec un autre style, ou en mouvement réduit.
(() => {
  const I42 = globalThis.I42;
  const { fx } = I42;
  const root = document.documentElement;
  const CARDS = ".profile-banner, .container-inner-item.boxed, .scale-div, .i42-track, .i42-friends, .i42-widget";
  const START = 40; // l'angle de repos, le même que dans values-3.css
  let angle = START, cards = [], stop = null;

  const goal = () => START + (fx.mouse.x / innerWidth) * 200 + (fx.mouse.y / innerHeight) * 90;
  function step() {
    const left = goal() - angle;
    if (Math.abs(left) < .5) return (stop = null, false);
    angle += left * .16;
    for (const card of cards) card.style.setProperty("--l-turn", `${angle.toFixed(1)}deg`);
  }
  function move() {
    if (stop || !fx.mouse.inside) return;
    cards = document.querySelectorAll(CARDS); // relu à chaque départ : les cartes sont parfois redessinées
    stop = fx.loop(step, 30);
  }

  let on = false;
  function sync() {
    const next = (root.dataset.i42Look === "holo" || Boolean(document.querySelector('.i42-skin[data-i42-look="holo"]'))) && !fx.calm() && !/motion-still/.test(root.dataset.i42Tune);
    if (next === on) return;
    on = next;
    if (on) return addEventListener("pointermove", move, { passive: true });
    removeEventListener("pointermove", move);
    stop?.();
    stop = null;
    angle = START;
    for (const card of document.querySelectorAll(CARDS)) card.style.removeProperty("--l-turn");
  }
  new MutationObserver(sync).observe(root, { attributeFilter: ["data-i42-look", "data-i42-tune"] });
  I42.onScan?.(sync); // une carte peut porter Holo toute seule
  sync();
})();
