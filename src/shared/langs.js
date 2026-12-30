// Les langues de l'extension : fenêtre, badge et formulaire de feedback.
// Les textes posés sur les pages de l'intra restent en anglais, comme l'intra. Le site s'en sert aussi (noms des styles et des langues).
// Script classique, chargé après ceux de langs/ : le manifeste les liste, et les modules (fond, popup, serveur) importent langs/index.js.
// Ajouter une langue : son nom ici, un fichier dans langs/ (à lister dans langs/index.js et dans le manifeste), une entrée
// dans server/langues.js et un dossier dans _locales.
(() => {
  const NAMES = { fr: "Français", en: "English", es: "Español", pt: "Português", de: "Deutsch", it: "Italiano", tr: "Türkçe" };
  const STYLES = [
    "", "ligne", "relief", "verre", "contour", "nuances", "console", "suisse", "appareil",
    "porcelaine", "blocs", "billet", "plan", "crepuscule", "matrice", "graphite", "papier", "encre",
    "topo", "departs", "vinyle", "couture", "pellicule", "holo", "cahier", "riso", "fenetres",
    "brut", "phosphore", "pixel", "neon", "dessin", "aquarelle", "journal", "bd", "origami", "bonbon", "velours", "vitrail", "cosmos", "cuivre", "coalition", "pulsar", "sable", "kintsugi",
    "dragon", "eclats", "deferlante", "armure", "kitsune", "anime", "manga", "baleine", "phenix", "sakura", "koi", "oni",
  ];
  const styles = (list) => Object.fromEntries(list.split(", ").map((name, i) => [STYLES[i], name]));
  // Réglage d'un style : son nom, puis ses choix dans l'ordre de I42_TUNES (looks.js), « Du style » mis à part.
  const tunes = (own, system, list) => Object.fromEntries(Object.entries(list).map(([key, text]) => {
    const [name, choices] = text.split(" : ");
    return [key, [name, own, ...(choices ? choices.split(", ") : ["Grotesk", system, "Serif", "Code"])]];
  }));

  const TEXTS = Object.fromEntries(Object.keys(NAMES).map((code) => {
    const words = globalThis.I42_TEXTS[code];
    return [code, { ...words, looks: styles(words.looks), tunes: tunes(words.own, words.system, words.tunes) }];
  }));

  const known = (code) => (Object.hasOwn(TEXTS, code) ? code : "");
  // Ton choix (« lang », rangé avec les réglages du navigateur) ; sinon la langue du navigateur ; sinon l'anglais.
  const pick = (chosen, browser = "") => known(chosen) || known(browser.toLowerCase().split(/[-_]/)[0]) || "en";
  globalThis.I42_LANGS = { NAMES, TEXTS, pick };
})();
