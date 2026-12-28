// Réglages : copie locale lue avant le premier affichage, puis chrome.storage. Et l'apparence de la page : celle de l'intra,
// celle de ton profil, ou celle de la personne visitée.
(() => {
  const I42 = globalThis.I42;
  // friendsCard n'est pas dans l'état commun : profile/friends/ le lit lui-même.
  const { friendsCard, ...DEFAULTS } = globalThis.I42_DEFAULTS;
  const CACHE = "intra-refresh";

  // L'apparence. Ces réglages existent deux fois : pour l'intra, et pour ton profil (réglage « profileStyle »), dès que tu y as changé quelque chose.
  const LOOK_KEYS = ["look", "shade", "theme", "accent", "radius", "density", "tunes", "fx"];
  const pick = (from) => Object.fromEntries(LOOK_KEYS.map((key) => [key, from[key]]));
  const SKIN = pick(DEFAULTS);
  const onProfile = location.hostname === "profile.intra.42.fr" && /^\/users\/[^/]+\/?$/.test(location.pathname);

  // Copie locale : lue avant le premier affichage, pour éviter un flash de l'ancien design.
  const state = { ...DEFAULTS, deco: {}, coalition: "", timeline: null, timelines: {}, tried: 0, failed: false };
  try { Object.assign(state, JSON.parse(localStorage.getItem(CACHE) || "{}")); } catch {}
  // « state » porte l'apparence de la page affichée. Celle de l'intra est gardée ici, telle qu'elle est enregistrée.
  const base = pick(state);
  // « state.on » dit si cette page-ci est redessinée : l'extension est allumée, et la page n'est pas gardée d'origine (réglage « plain »).
  // L'interrupteur général, tel qu'il est enregistré, reste dans « power ».
  let power = state.on;
  const kindNow = () => I42.errors.pageType(location);
  let kind = kindNow();
  const isOn = ({ on, plain }, page = kind) => Boolean(on) && !plain?.[page];
  const switchOn = () => { state.on = isOn({ on: power, plain: state.plain }); };
  switchOn();

  const visit = {
    guest: null, // l'apparence de la personne visitée, si elle la partage : elle remplace la tienne à l'écran. Rien n'est enregistré.
    more: null, // ce qu'elle montre en plus sur son profil : autocollants, dessin (clean.js, cleanMore)
    theirs: null, // couleur de coalition de la personne affichée, lue dans sa bannière
  };
  const apart = () => Boolean(state.profileStyle && "look" in state.profileStyle); // ton profil a-t-il sa propre apparence ?
  const ownLook = () => ({ ...base, ...(onProfile && apart() ? state.profileStyle : {}) });
  const dress = () => Object.assign(state, ownLook(), visit.guest ?? {});
  dress();

  function remember() {
    const copy = { ...state, ...base, on: power, timeline: null, timelines: {}, failed: false };
    try { localStorage.setItem(CACHE, JSON.stringify(copy)); } catch {}
  }
  function redraw(sized = true) {
    I42.theme.apply();
    I42.scan();
    if (sized) dispatchEvent(new Event("resize"));
  }
  // Une couleur d'effet ne change la taille de rien : inutile de tout remesurer.
  const onlyColours = (change) => Object.keys(change).every((key) => key === "fx")
    && [...new Set([...Object.keys(change.fx ?? {}), ...Object.keys(state.fx ?? {})])].every((key) => key.endsWith("Color") || change.fx?.[key] === state.fx?.[key]);
  function dressAs(skin, more = null) {
    Object.assign(visit, { guest: skin, more });
    dress();
    redraw();
  }
  // Essaie une apparence sans l'enregistrer (« Customize »).
  function wear(change) {
    const sized = !onlyColours(change);
    Object.assign(state, change);
    redraw(sized);
  }
  // Ce qu'il faut enregistrer pour garder ce changement d'apparence sur cette page : sur un profil, seul ton profil change.
  // Redevenu pareil que l'intra : rien à garder, le profil suit de nouveau l'intra.
  const same = (look) => LOOK_KEYS.every((key) => JSON.stringify(look[key]) === JSON.stringify(base[key]));
  function toKeep(change) {
    if (!onProfile) return change;
    const look = { ...ownLook(), ...change };
    return { profileStyle: same(look) ? {} : look };
  }

  // L'apparence par défaut, pour les personnes qui n'ont pas partagé de style.
  function plainSkin() {
    const own = ownLook();
    const none = (group) => !Object.keys(group ?? {}).length;
    return LOOK_KEYS.every((key) => (key === "tunes" ? none(own.tunes?.base) : key === "fx" ? none(own.fx) : own[key] === SKIN[key]));
  }

  // Appelés dans l'ordre d'inscription, une fois le thème posé.
  const loaded = []; // après la première lecture de chrome.storage
  const changed = []; // après chaque changement de réglage : fn(changes)
  const onLoaded = (fn) => loaded.push(fn);
  const onChanged = (fn) => changed.push(fn);

  chrome.storage.sync.get(DEFAULTS, (saved) => {
    chrome.storage.local.get({ deco: {}, coalition: "", timeline: null, timelines: {}, tried: 0 }, ({ coalition, ...local }) => {
      Object.assign(state, saved, local, { failed: false }, coalition ? { coalition } : {});
      Object.assign(base, pick(saved));
      power = saved.on;
      switchOn();
      dress();
      I42.theme.apply();
      for (const fn of loaded) fn();
    });
  });

  // Rien à redessiner ici quand seules ces clés changent.
  const QUIET = [
    "palette", "paletteRecent", "projectIndex", "tried", "eventDates", "eventTitles", "friendInfos", "friends", "friendsCard", "photo", "campus", "stars", "starsAsked",
    "doneProjects", "account", "boardNotes", "publicProfiles", "marks", "errors", "styleBefore", "pictureFiles", "pictureSources", "guestPictures",
  ];
  chrome.storage.onChanged.addListener((changes) => {
    for (const key in changes) {
      if (!(key in state)) continue;
      const value = changes[key].newValue ?? DEFAULTS[key] ?? "";
      if (key === "on") power = value; else if (LOOK_KEYS.includes(key)) base[key] = value; else state[key] = value;
    }
    switchOn();
    // Seul ce qui a changé est repris : un essai en cours dans « Customize » garde le reste.
    const now = { ...ownLook(), ...visit.guest };
    for (const key of "profileStyle" in changes ? LOOK_KEYS : LOOK_KEYS.filter((name) => name in changes)) state[key] = now[key];
    if (Object.keys(changes).every((key) => QUIET.includes(key))) return;
    I42.theme.apply();
    for (const fn of changed) fn(changes);
    // Les graphiques du site recalculent leur taille sur cet événement.
    if (["on", "plain", "calendar", "skills", "density", "look", "shade", "profileStyle"].some((key) => key in changes)) dispatchEvent(new Event("resize"));
  });

  // « My Projects » et la liste des projets se suivent sans recharger : chacune garde son réglage.
  addEventListener("hashchange", () => {
    const [before, was] = [kind, state.on];
    kind = kindNow();
    if (kind === before) return;
    switchOn();
    if (state.on === was) return;
    I42.theme.apply();
    for (const fn of changed) fn({ plain: { newValue: state.plain } });
    dispatchEvent(new Event("resize"));
  });

  I42.settings = { visit, remember, onLoaded, onChanged, onProfile, isOn, apart, ownLook, toKeep, intraLook: () => ({ ...base }) };
  Object.assign(I42, { state, SKIN, plainSkin, dressAs, wear });
})();
