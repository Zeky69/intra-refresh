// À la demande : les feuilles des 57 styles, des bords et des motifs, les effets et l'éditeur. Une page n'en porte que quelques-uns ;
// les donner tous à chaque page coûtait au navigateur plus que tout le reste de l'extension.
//   I42.late.need("topo", "+edges")   ajoute les feuilles et les scripts qui manquent ; rend une promesse, tenue quand ils sont là
//   I42.late.skin(apparence), .cards(liste de cartes), .more(ajouts)   ce que portent un style, des cartes, un profil : la liste à donner à need
// Au tout début de la page, l'affichage attend ce qu'elle porte : rien ne clignote. Une page qui ne porte rien n'attend rien.
// Firefox reçoit tout d'avance (scripts/release.mjs) : rien n'est demandé ici.
(() => {
  const I42 = globalThis.I42;
  // Dans l'ordre où elles doivent s'appliquer. À droite, qui en a besoin : des styles, ou un groupe « +… ». « +mini » : les vignettes des styles.
  const LIST = [
    ["looks/values-1", "console contour ligne nuances relief suisse verre +mini"],
    ["looks/values-2", "appareil base billet blocs crepuscule encre graphite matrice papier plan porcelaine +mini"],
    ["looks/values-3", "couture departs holo pellicule topo vinyle +mini"],
    ["looks/values-4", "brut cahier fenetres phosphore pixel riso +mini"],
    ["looks/values-5", "dessin neon +mini"],
    ["looks/values-6", "aquarelle bd bonbon journal origami +mini"],
    ["looks/values-7", "coalition cosmos cuivre velours vitrail +mini"],
    ["looks/values-8", "kintsugi pulsar sable +mini"],
    ["looks/values-dragon", "dragon +mini"], ["looks/values-eclats", "eclats +mini"], ["looks/values-deferlante", "deferlante +mini"],
    ["looks/values-armure", "armure +mini"], ["looks/values-kitsune", "kitsune +mini"], ["looks/values-anime", "anime +mini"], ["looks/values-baleine", "baleine +mini"], ["looks/values-manga", "manga +mini"], ["looks/values-phenix", "phenix +mini"], ["looks/values-sakura", "sakura +mini"], ["looks/values-koi", "koi +mini"], ["looks/values-oni", "oni +mini"],
    ["looks/common", "+look"],
    ["looks/details-1", "console contour ligne nuances relief suisse verre"],
    ["looks/details-2", "appareil base billet blocs crepuscule encre graphite matrice papier plan porcelaine"],
    ["looks/details-3", "couture departs holo pellicule topo vinyle"],
    ["looks/details-4", "brut cahier fenetres phosphore pixel riso"],
    ["looks/details-5", "dessin neon"],
    ["looks/details-6", "aquarelle bd bonbon journal origami"],
    ["looks/details-7", "coalition cosmos cuivre velours vitrail"],
    ["looks/details-8", "kintsugi pulsar sable"],
    ["looks/details-dragon", "dragon"], ["looks/details-eclats", "eclats"], ["looks/details-deferlante", "deferlante"],
    ["looks/details-armure", "armure"], ["looks/details-kitsune", "kitsune"], ["looks/details-anime", "anime"], ["looks/details-baleine", "baleine"], ["looks/details-manga", "manga"], ["looks/details-phenix", "phenix"], ["looks/details-sakura", "sakura"], ["looks/details-koi", "koi"], ["looks/details-oni", "oni"],
    ["looks/tunes", "+look"],
    ["looks/mini", "+mini"], ["looks/mini-3", "+mini"], ["looks/mini-4", "+mini"], ["looks/mini-5", "+mini"], ["looks/mini-6", "+mini"],
    ["looks/mini-7", "+mini"], ["looks/mini-8", "+mini"], ["looks/mini-9", "+mini"],
    ["effects/bars", "+bars"], ["effects/bars-more", "+bars"], ["effects/hover", "+hover"], ["effects/hover-more", "+hover"],
    ["board/editor-panel", "+editor"], ["board/editor-gallery", "+editor"], ["board/editor-effects", "+editor"],
    ["effects/covers", "+cover"], ["effects/covers-lands", "+cover"], ["effects/covers-lights", "+cover"],
    ["effects/frames", "+frame"], ["effects/names", "+name"], ["effects/names-more", "+name"],
    ["deco/deco", "+deco"],
    ["looks/skins", "+skins"],
    ["effects/edges-1", "+edges"], ["effects/edges-2", "+edges"], ["effects/motifs-1", "+motifs"], ["effects/motifs-2", "+motifs"],
    ["effects/rings", "+rings"],
  ].map(([file, users]) => ({ file, users: new Set(users.split(" ")), link: null }));

  // Les scripts : chaque paquet est écrit par scripts/manifeste.mjs.
  const PACKS = [
    ["name", "+name"], ["bg", "+bg"], ["mouse", "+mouse"], ["hover", "+hover"], ["scene", "+cover +frame +arrive"], ["deco", "+deco"], ["editor", "+editor"],
  ].map(([name, users]) => ({ name, users: new Set(users.split(" ")), asked: false }));
  const HERE = I42.onProfiles;
  const PROFILE = new Set(["+cover", "+frame", "+arrive", "+name", "+deco", "+editor", "+skins", "+edges", "+motifs", "+rings"]); // rien de tout cela ailleurs que sur l'accueil et les profils
  const WHOLE = !chrome.runtime.getURL("").startsWith("chrome-extension:");
  const root = document.documentElement;
  const HOLD = 700; // ms : une page qui porte une bannière, un cadre ou un nom à elle les attend pour s'afficher, jamais plus longtemps

  const asked = new Map(); // nom -> quand il a été demandé
  const coming = new Set(); // promesses de ce qui est en route
  function wait(promise) {
    const done = promise.catch((error) => console.debug("Intra Refresh", error)).then(() => { coming.delete(done); });
    coming.add(done);
    return done;
  }
  function add(item, index) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = chrome.runtime.getURL(`src/styles/${item.file}.css`);
    link.dataset.i42Sheet = item.file;
    if (!document.body) link.blocking = "render";
    wait(new Promise((done) => { link.onload = link.onerror = done; }));
    item.link = link;
    // Toutes à la suite, dans l'ordre de la liste, quel que soit l'ordre des demandes.
    const before = LIST.slice(0, index).findLast(({ link: one }) => one?.isConnected)?.link;
    const after = LIST.slice(index + 1).find(({ link: one }) => one?.isConnected)?.link;
    if (before) before.after(link); else if (after) after.before(link); else (document.head ?? document.documentElement).append(link);
  }
  function need(...names) {
    const fresh = WHOLE ? [] : names.flat().filter((name) => name && !asked.has(name) && (HERE || !PROFILE.has(name)));
    if (fresh.length) {
      for (const name of fresh) asked.set(name, performance.now());
      const all = fresh.includes("+all");
      const wanted = ({ users }) => all || fresh.some((name) => users.has(name));
      LIST.forEach((item, index) => { if (!item.link && wanted(item)) add(item, index); });
      const packs = PACKS.filter((pack) => !pack.asked && wanted(pack));
      const loads = packs.map((pack) => { pack.asked = true; return [pack.name, wait(import(chrome.runtime.getURL(`src/late/${pack.name}.js`)))]; });
      // Un fond, une traînée ou un autocollant peut arriver juste après. La bannière, le cadre et le nom, non : on les verrait changer.
      const seen = loads.filter(([name]) => ["scene", "name"].includes(name)).map(([, load]) => load);
      if (seen.length && !document.body) hold(seen);
    }
    return Promise.all(coming);
  }

  // Rien n'est encore affiché : la page attend ses effets, transparente (styles/base/base.css), pour se montrer d'un coup.
  let holds = 0; // plusieurs attentes à la fois : la dernière finie montre la page
  function hold(loads) {
    root.dataset.i42Hold = "";
    holds += 1;
    let held = true;
    const free = () => { if (held && (held = false, holds -= 1) === 0) delete root.dataset.i42Hold; };
    Promise.all(loads).then(free);
    setTimeout(free, HOLD);
  }

  // ---------- Qui porte quoi ----------
  const own = (value) => typeof value === "string" && value;
  const skin = ({ look, tunes, fx } = {}) => [
    ...(own(look) ? [look, "+look"] : Object.keys(tunes?.base ?? {}).length ? ["+look", "base"] : []),
    ...["cover", "frame", "arrive", "hover", "bg", "mouse"].filter((key) => fx?.[key]).map((key) => `+${key}`),
    ...(fx?.cursor ? ["+mouse"] : []),
    ...(Object.keys(fx ?? {}).some((key) => key.startsWith("name")) ? ["+name"] : []),
  ];
  function card({ o = {} }) {
    const names = [];
    if (o.skin && o.skin !== "plain") names.push(o.skin, "+skins");
    if (o.edge) names.push("+edges");
    if (o.motif) names.push("+motifs");
    if (o.bar || o.barh !== undefined) names.push("+bars");
    if (o.ring || o.cell) names.push("+rings");
    // Un détail à elle demande les règles communes des styles (theme.js, apart).
    if (names.length || o.round !== undefined || o.font) names.push("base", "+look");
    return names;
  }
  const cards = (items) => (items ?? []).flatMap(card);
  const more = (added) => (Object.keys(added ?? {}).some((key) => !["pictures", "crop"].includes(key)) ? ["+deco"] : []);

  I42.late = { need, hold, since: (name) => asked.get(name) ?? performance.now(), skin, cards, card, more, ready: () => !coming.size, full: () => WHOLE || (asked.has("+all") && !coming.size) };
})();
