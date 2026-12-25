// Page d'un projet : la bulle au survol d'un graphique. Son texte est dans data-i42-tip, lignes séparées par « | ».
(() => {
  const { el } = I42.projectPage;
  let tip = null;

  function showTip(target) {
    tip ??= document.body.appendChild(el("div", "i42-tip", "", { "aria-hidden": "true" }));
    const [value, ...rest] = target.dataset.i42Tip.split("|");
    tip.replaceChildren(el("b", "", value), ...rest.map((line) => el("span", "", line)));
    tip.classList.add("on");
    const box = target.getBoundingClientRect();
    const own = tip.getBoundingClientRect();
    tip.style.left = `${Math.max(8, Math.min(innerWidth - own.width - 8, box.left + box.width / 2 - own.width / 2))}px`;
    tip.style.top = `${box.top - own.height - 8 < 8 ? box.bottom + 8 : box.top - own.height - 8}px`;
  }
  const hideTip = () => tip?.classList.remove("on");

  document.addEventListener("pointerover", (event) => {
    const target = event.target.closest?.("[data-i42-tip]");
    if (target) showTip(target); else hideTip();
  });
  addEventListener("scroll", hideTip, { passive: true, capture: true });
})();
