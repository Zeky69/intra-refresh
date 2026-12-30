// Profil v3 : ce que les cartes font autrement ici. Chargé après elles.
(() => {
  const I42 = globalThis.I42;
  if (!I42?.CARDS || !I42.onV3) return;
  const { $, $$, h, text, link } = I42.kit;
  const { CARDS } = I42;

  // ---------- Expertises : la v3 ne les a pas, elles viennent de l'ancien accueil ----------
  let list = null; // null tant qu'elles ne sont pas lues
  let asked = false;
  function ask() {
    if (asked) return;
    asked = true;
    I42.v3.oldHome().then((page) => {
      const title = page && $$(".profile-title", page).find((node) => text(node).startsWith("Expertises"));
      const block = title?.closest('[class*="col-"]');
      list = (block && CARDS.expertises.readOld(block)?.list) || [];
      draw();
      I42.refresh?.();
    });
  }
  const stars = (count) => "★".repeat(count) + "☆".repeat(Math.max(0, 5 - count));
  function draw() {
    const box = $('[data-i42-block="expertises"] .overflowable-item');
    box?.replaceChildren(...(list.length ? list.map((e) => h("div", "i42-v3-line", [e.href ? link(e.href, "", e.name) : h("span", "", e.name), h("span", "v-stars", stars(e.stars))])) : [h("p", "v-empty", "No expertise to show")]));
  }
  const { read } = CARDS.expertises;
  Object.assign(CARDS.expertises, {
    readOld: read,
    read: () => { ask(); return list && { list, add: null }; },
  });
  // La liste d'origine se remplit dès que la carte est posée sur la page.
  I42.onScan(() => { if ($('[data-i42-card="expertises"]')) ask(); });

  for (const type of ["skills", "expertises"]) CARDS[type].ours = true; // la v3 ne les a pas : rien à garder « d'origine »

  // ---------- Succès ----------
  CARDS.wins.read = (root) => {
    const found = $$(".overflowable-item h1", root).map((title) => {
      const row = title.closest(".border-2") ?? title.parentElement.parentElement;
      return { title: text(title), text: text($("p", row)), src: $("img", row)?.src ?? "", drawing: $("svg", row) };
    }).filter((win) => win.title);
    return found.length ? found : null;
  };

  // ---------- Carte de profil : au choix, les trois panneaux de la v3 ou la carte de l'ancien profil ----------
  const { styles, drawClassic } = CARDS.banner;
  CARDS.banner.native = "panels";
  CARDS.banner.styles = {
    panels: { name: "Profile v3", tall: 30, min: [18, 20] },
    ...styles, classic: { name: "Classic", tall: 27, min: [12, 16], draw: drawClassic, ...(I42.v3.home ? { lacks: ["photo", "contact"] } : {}) },
  };
})();
