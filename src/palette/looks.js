// Recherche rapide : changer de style. La page porte le style choisi pendant qu'on parcourt la liste ; seul « Entrée » l'enregistre.
(() => {
  const { palette: P } = I42;
  const LOOKS = globalThis.I42_LOOKS;
  const systemDark = matchMedia("(prefers-color-scheme: dark)");
  const DELAY = 60; // flèche maintenue : on n'habille pas la page à chaque ligne

  const save = (change) => new Promise((resolve, reject) => {
    chrome.storage.sync.set(change, () => (chrome.runtime.lastError ? reject(chrome.runtime.lastError) : resolve()));
  });

  function looks(own) {
    const { state, theme, settings } = I42; // sur un profil, le style choisi reste sur le profil
    const before = { look: state.look, shade: state.shade };
    const current = settings.onProfile && settings.apart() ? state.profileStyle.look : own.look;
    const first = state.look;
    let worn = first;
    let timer = 0;
    const wear = (key, change) => { worn = key; I42.wear(change); };
    const restore = () => { clearTimeout(timer); if (worn !== first || state.shade !== before.shade) wear(first, before); };
    const items = Object.entries(LOOKS).map(([key, { en, hint }]) => ({
      id: `look:${key || "original"}`, kind: "look", name: en, hint, look: key, light: theme.shadeOf(key, "") === "light",
      side: key === current ? "Current" : "", words: [hint],
    }));
    return {
      items,
      preview(item) {
        clearTimeout(timer);
        timer = setTimeout(() => { if (item.look !== worn) wear(item.look, item.look === first ? before : { look: item.look, shade: "" }); }, DELAY);
      },
      restore,
      async keep(item) {
        clearTimeout(timer);
        if (item.look === current) return restore();
        const change = { look: item.look, shade: "" };
        if (item.look !== worn) wear(item.look, change);
        try { await save(settings.toKeep(change)); } catch { restore(); }
      },
    };
  }

  // Une seule ligne : elle propose l'autre version, claire ou sombre, du style enregistré.
  function shadeAction(raw, action) {
    const { settings } = I42;
    const own = settings.onProfile && settings.apart() ? I42.state.profileStyle : raw;
    const worn = own.look;
    const look = LOOKS[worn]?.shade ? worn : "";
    const now = look ? own.shade || LOOKS[look].shade : own.theme;
    const light = now === "light" || (now === "system" && !systemDark.matches);
    const next = light ? "dark" : "light";
    const change = look ? { shade: next === LOOKS[look].shade ? "" : next } : { theme: next };
    return action("shade", light ? "Switch to dark" : "Switch to light", light ? "moon" : "sun", ["theme", "dark mode", "light mode"], {
      run() { I42.wear(change); save(settings.toKeep(change)).catch(() => {}); },
    });
  }

  Object.assign(P, { looks, shadeAction });
})();
