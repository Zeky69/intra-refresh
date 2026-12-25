// Niveau : « level 7 - 42% » est redessiné. Texte inattendu : la barre d'origine reste.
(() => {
  const { $, $$, el } = I42.dom;
  const { LEVELS, levelToXp, parseLevel, number } = I42.format;

  function renderLevel() {
    for (const source of $$(".profile-banner .on-progress")) {
      const raw = source.textContent.trim();
      const bar = source.closest(".progress") ?? source.parentElement;
      const old = $(".i42-level", bar);
      if (old?.dataset.raw === raw) continue;
      old?.remove();
      const level = parseLevel(raw);
      if (level === null) continue;
      const base = Math.floor(level + 1e-6);
      const part = Math.round((level - base) * 100);
      const known = bar.closest('a[href$="/cursus_id/21"]') && LEVELS[base + 1];
      // L'intra n'affiche que le pourcentage entier : l'XP restante est donc arrondie à la centaine.
      const left = known ? `${number(Math.round((LEVELS[base + 1] - levelToXp(level)) / 100) * 100)} XP` : `${100 - part}%`;
      const node = el("div", "i42-level", [
        el("p", "", [
          el("span", "", "Level"), el("strong", "", level.toFixed(2)), el("span", "i42-left", `${left} to level ${base + 1}`),
        ]),
        el("div", "i42-line", [el("i", "")]),
      ], { role: "progressbar", "aria-valuenow": part, "aria-valuemin": 0, "aria-valuemax": 100, "aria-label": `Level ${base}` });
      node.style.setProperty("--i-part", `${part}%`);
      node.dataset.raw = raw;
      bar.append(node);
    }
  }

  I42.onScan(renderLevel);
})();
