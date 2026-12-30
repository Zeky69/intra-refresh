// Les icônes de 42, telles quelles : sa police d'icônes (« streamline-30px »), celle de ses menus. L'extension n'en contient aucune copie.
// Les pages classiques l'ont déjà ; la v3 dessine ses icônes autrement, alors on y charge la même police, chez 42.
(() => {
  const I42 = globalThis.I42;
  const { el } = I42.dom;
  const FONT = "streamline-30px";
  // Nom -> signe dans la police. En commentaire, son nom chez 42.
  const SIGNS = {
    person: "e174", // user-2, « Profile »
    projects: "e489", // network-2-1, « Projects »
    clusters: "e398", // map-location, « Clusters » sur Meta
    graph: "e395", // globe, « Holy Graph »
    video: "e1d1", // movie-play-1, « E-learning »
    chat: "e0c3", // bubble-conversation-5, « Forum »
    case: "e309", // briefcase, « Companies »
    compass: "e38a", // compass-2, « Meta »
    shop: "e19f", // shopping-1, « Shop »
    list: "e473", // list-1, « List projects »
    trophy: "e07d", // award-3, « Achievements »
    slots: "e31f", // calendar-2
    agenda: "e31e", // calendar-1
    flag: "e085", // flag
    bell: "e31d", // bell
    book: "e475", // newspaper-1
    settings: "e312", // setting-gear
    page: "e250", // document-1
  };

  // L'adresse du fichier porte son empreinte. S'il change un jour, elle se relit dans la feuille de style de 42.
  const KNOWN = "/assets/streamline-30px-ab2a415b1666cae49b43eedd53ae1f93cd0528b1c2ffe6548e7c49fa378f9d6e.woff";
  const text = async (url) => { const answer = await fetch(url, { credentials: "include", signal: AbortSignal.timeout(15000) }); if (!answer.ok) throw answer.status; return answer.text(); };
  async function search() {
    const sheet = (await text(`${I42.PROFILE}/slots`)).match(/\/assets\/application-[\da-f]+\.css/)?.[0];
    return sheet && (await text(I42.PROFILE + sheet)).match(/\/assets\/streamline-30px-[\da-f]+\.woff(?=\))/)?.[0];
  }
  const load = async (path) => { const face = new FontFace(FONT, `url("${I42.PROFILE}${path}")`); await face.load(); document.fonts.add(face); };
  let asked = false;
  function ready() {
    if (asked || !I42.onV3) return;
    asked = true;
    load(KNOWN).catch(async () => { const path = await search(); if (path) await load(path); }).catch(() => {}); // sans elle, la place reste vide : le nom est toujours écrit à côté ou au survol
  }

  // Un signe, dessiné par « ::before » (styles/base/sidebar.css) : aucune règle de police ne l'atteint.
  I42.glyph = (name, className = "") => {
    ready();
    return el("span", `i42-glyph ${className}`.trim(), null, { "data-glyph": String.fromCodePoint(parseInt(SIGNS[name] ?? SIGNS.page, 16)), "aria-hidden": "true" });
  };
})();
