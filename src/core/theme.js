// Pose les réglages (thème, accent, style) sur <html>. Tout le design est dans src/styles/.
(() => {
  const I42 = globalThis.I42;
  const LOOKS = globalThis.I42_LOOKS;
  const TUNES = globalThis.I42_TUNES;
  const { state } = I42;
  const { visit, remember } = I42.settings;
  const root = document.documentElement;
  const LATIN = "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD"; // les mêmes lettres que dans styles/base/fonts.css
  const systemDark = matchMedia("(prefers-color-scheme: dark)");

  // Réglages posés sur le style porté : des mots dans data-i42-tune, et trois valeurs libres.
  function tuneOf(look) {
    const tune = (state.on && state.tunes?.[look || "base"]) || {};
    // « keep-clear » plutôt que « cards-clear » : les cartes changent, les décorations du style restent (styles/looks/tunes.css).
    const nameOf = (key) => (key === "cards" && tune.deco === true && LOOKS[look]?.deco ? "keep" : key);
    const words = TUNES.flatMap(({ key }) => (typeof tune[key] === "string" && tune[key] ? [`${nameOf(key)}-${tune[key]}`] : []));
    if (tune.motion === "still") words.push("motion-still"); // le style ne bouge plus (styles/looks/tunes.css)
    const round = Boolean(look) && Number.isFinite(tune.r);
    if (round) words.push("r");
    const tint = tune.tint > 0 && !LOOKS[look]?.seeded;
    if (tint) words.push("tint");
    return { words, radius: round ? tune.r : null, tint: tint ? tune.tint : 0, hue: tint ? tune.hue ?? "" : "" };
  }
  function accent() {
    if (state.accent !== "auto") return state.accent;
    return visit.guest ? visit.theirs ?? state.coalition : state.coalition;
  }

  // La clarté d'un style porté ici : « light », « dark » ou « gray ». Un style du site a la sienne, sauf réglage ; le style d'origine suit le thème.
  function shadeOf(look, shade = state.shade) {
    const wanted = LOOKS[look]?.shade ? shade || LOOKS[look].shade : state.theme;
    return wanted === "system" ? (systemDark.matches ? "dark" : "light") : wanted;
  }

  // Vrai quand une carte de la page a son propre style : les règles communes des styles doivent alors être là.
  let apart = false;
  function setApart(value) {
    if (value === apart) return;
    apart = value;
    apply();
  }

  const setVar = (name, value) => { if (value) root.style.setProperty(name, value); else root.style.removeProperty(name); };
  const setData = (name, value) => { if (value) root.dataset[name] = value; else delete root.dataset[name]; };

  // Un style choisi en cours de route : ses feuilles d'abord (core/late.js). L'ancien reste jusque-là, rien ne se montre à moitié.
  let queued = false;
  function prepared(look, words) {
    if (!state.on) return true;
    const { late } = I42;
    const wait = late.need(look || (words.length || apart ? "base" : ""), look || words.length || apart ? "+look" : "", late.skin({ fx: state.fx }));
    if (late.ready() || !document.body) return true;
    if (!queued) { queued = true; wait.then(() => { queued = false; apply(); I42.scan?.(); I42.refresh?.(); }); }
    return false;
  }
  function apply() {
    // Un style du site (styles/looks/) a sa version sombre ou claire à lui ; le thème habituel revient avec le style d'origine.
    const look = state.on && LOOKS[state.look]?.shade ? state.look : "";
    const theme = shadeOf(look);
    const tune = tuneOf(look);
    if (!prepared(look, tune.words)) return;
    // « base » : le style d'origine, quand il est réglé. Les règles de styles/looks/common.css lui donnent alors la même apparence.
    setData("i42Look", look || (tune.words.length || apart ? "base" : ""));
    setData("i42Tune", tune.words.join(" "));
    setVar("--t-tint", tune.tint ? `${tune.tint}%` : "");
    setVar("--t-hue", tune.hue);
    root.classList.toggle("i42", state.on);
    root.classList.toggle("i42-light", state.on && theme === "light");
    root.classList.toggle("i42-apart", state.on && apart); // active styles/looks/skins.css
    root.classList.toggle("i42-gray", state.on && theme === "gray");
    root.toggleAttribute("data-i42-own", state.accent !== "auto"); // une couleur vraiment choisie, pas celle de la coalition
    root.classList.toggle("i42-no-logtime", !state.calendar);
    root.classList.toggle("i42-no-skills", !state.skills);
    setVar("--i-radius", look ? tune.radius !== null && `${tune.radius}px` : `${state.radius}px`);
    root.style.setProperty("--i-d", state.density);
    setVar("--i-seed", accent());
    remember();
    I42.fx?.sync(); // core/live.js, chargé après
  }

  apply(); // tout de suite : avant le premier affichage
  // La police aussi (styles/base/fonts.css) : demandée au premier texte seulement, elle arrivait après l'affichage. Les lignes bougeaient et
  // toute la page se recalculait. Nos feuilles ne sont pas encore connues ici : document.fonts.load ne la trouverait pas.
  if (state.on) try {
    const face = new FontFace("Host Grotesk", `url("${chrome.runtime.getURL("fonts/host-grotesk-latin.woff2")}")`, { weight: "300 800", display: "swap", unicodeRange: LATIN });
    document.fonts.add(face);
    face.load().catch(() => document.fonts.delete(face));
  } catch {}
  systemDark.addEventListener("change", apply);

  // Contour du clavier : visible avec Tab ou les flèches, retiré dès qu'on clique.
  addEventListener("keydown", (e) => {
    const moving = /^(Tab|Arrow|Home|End|F6)/.test(e.key) && !e.target.closest?.("input, textarea");
    if (moving || e.key === "Tab") root.classList.add("i42-keys");
  }, true);
  addEventListener("pointerdown", () => root.classList.remove("i42-keys"), true);

  I42.theme = { apply, tuneOf, accent, shadeOf, setApart };
})();
