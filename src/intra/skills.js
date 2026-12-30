// Skills : des barres triées à la place du radar. Réponse illisible : le radar d'origine reste.
(() => {
  const { $, el } = I42.dom;
  const { parseSkills } = I42.format;
  const { state } = I42;
  I42.skills = null; // [nom, niveau], pour les autres styles de la carte (src/cards/)

  async function askSkills(login, cursus) {
    try {
      const url = `${I42.PROFILE}/users/${encodeURIComponent(login)}/skills?cursus=${encodeURIComponent(cursus)}`;
      const answer = await fetch(url, { credentials: "include", headers: { Accept: "application/json" } });
      if (answer.ok) return parseSkills(await answer.json()).filter(([, level]) => level > 0).sort((a, b) => b[1] - a[1]);
    } catch {}
    return [];
  }

  let shownKey = "";
  async function renderSkills() {
    const chart = $("#skill-chart");
    const home = location.pathname === "/";
    const login = home ? I42.myLogin() : location.pathname.match(/^\/users\/([^/]+)\/?$/)?.[1];
    // Le réglage « Skills » du popup masque la section du profil ; celle de l'accueil reste toujours affichée.
    if (!chart || !login || !state.on || (!home && !state.skills)) return;
    const cursus = $(".profile-banner .cursus-user-select")?.value || "42cursus";
    const key = `${login} ${cursus}`;
    if (shownKey === key) return;
    shownKey = key;
    I42.skills = null;
    const skills = await askSkills(login, cursus);
    if (shownKey !== key) return; // le cursus a changé entre-temps
    $(".i42-skills", chart.parentElement)?.remove();
    if (!skills.length) return;
    I42.skills = skills;
    const top = skills[0][1];
    chart.after(el("ol", "i42-skills", skills.map(([name, level]) => {
      const bar = el("i", "");
      bar.style.width = `${(level / top) * 100}%`;
      return el("li", "", [el("span", "", name), el("div", "", [bar]), el("b", "", level.toFixed(2))]);
    })));
  }

  I42.onScan(renderSkills);
  I42.settings.onChanged(renderSkills);
})();
