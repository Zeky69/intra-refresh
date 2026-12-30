// Cartes : lecture de la bannière (nom, niveau, chiffres, place, coalition) et photo de la personne.
(() => {
  const I42 = globalThis.I42;
  const { $, $$, text } = I42.kit;
  const D = I42.cardData;

  // La fiche que le site donne d'une personne, avec les adresses de ses photos. null si le site refuse.
  const userOf = (login, signal) =>
    fetch(`${I42.PROFILE}/users/${encodeURIComponent(login)}?ams=true`, {
      credentials: "include", headers: { Accept: "application/json" }, signal,
    }).then((answer) => (answer.ok ? answer.json() : null));
  // La personne dont la page est ouverte.
  const loginHere = () => (location.pathname === "/" ? I42.myLogin() : location.pathname.split("/")[2]);

  // login -> grande photo, lue une fois ; « » s'il n'y en a pas, null tant qu'on ne sait pas : la carte laisse alors sa place vide.
  const photos = {};
  // Sur l'accueil, le site ne donne pas ta photo : son adresse est gardée d'une visite à l'autre, pour l'afficher tout de suite.
  const KEPT = "intra-refresh-photo";
  let kept = null;
  try { kept = JSON.parse(localStorage.getItem(KEPT)); } catch {}
  if (location.pathname === "/" && kept?.url && !I42.pictures.photo()) new Image().src = kept.url; // demandée avant même que la page soit lue
  function photoOf(login) {
    const chosen = I42.pictures.photo(); // celle que la personne a mise à la place
    if (chosen) return chosen;
    if (I42.pictures.waiting("photo")) return null;
    const shown = $(".profile-on-users .user-image")?.style.backgroundImage.match(/url\("?(.+?)"?\)/)?.[1];
    if (shown) return shown;
    if (!login) return "";
    if (photos[login] === undefined) {
      const known = (url) => { if (url !== photos[login]) { photos[login] = url; I42.refresh?.(); } };
      photos[login] = kept?.login === login ? kept.url : null;
      userOf(login)
        .then((user) => {
          const url = user?.image?.versions?.medium ?? user?.image?.link ?? "";
          known(url);
          if (location.pathname === "/") try { localStorage.setItem(KEPT, JSON.stringify({ login, url })); } catch {}
        })
        .catch(() => known(photos[login] ?? ""));
    }
    return photos[login];
  }

  function readCoalition(banner) {
    const name = $$(".coalition-name .coalition-span", banner).find((node) => text(node));
    if (!name) return null;
    return {
      name: text(name), color: name.style.color, href: name.closest("a")?.href ?? "",
      score: text($("#coalition-score .value", banner)), rank: text($("#coalition-rank .value", banner)),
    };
  }
  const readStats = (banner) =>
    $$(".user-inline-stat:not(.hidden)", banner).map((stat) => {
      const select = $("select", stat);
      return { label: text($(".coalition-span", stat)), value: select ? select.value : text(stat.lastElementChild), select };
    }).filter((stat) => stat.label);
  const readContact = (banner) =>
    $$(".profile-infos-item", banner)
      .filter((item) => text(item) && getComputedStyle(item).display !== "none")
      .map((item) => ({ text: text(item), href: $("a", item)?.getAttribute("href") ?? "" }));

  // Les façons d'écrire son login (« Sorcerer login » ou « login »), au choix chez soi quand on a gagné un titre.
  const titleLinks = () => $$(".profile-banner #title-selector li a");
  const pickTitle = (title) => titleLinks().find((node) => text(node) === title)?.click(); // le site enregistre le choix, comme depuis son menu

  function readBanner() {
    const banner = $(".profile-banner");
    if (!banner || !$(".name", banner)) return null;
    const title = $(".login", banner);
    const login = title?.dataset.login || loginHere() || "";
    const source = $(".progress-container:not(.hidden) .on-progress", banner) ?? $(".on-progress", banner);
    const seat = $(".location.i42-here .user-poste-infos", banner);
    return {
      name: text($(".name", banner)), login, title: text(title), titles: titleLinks().map(text), badge: I42.badge.on(),
      level: source ? I42.level(text(source)) : null, experience: source?.closest("a")?.href ?? "", photo: photoOf(login),
      left: text($(".i42-level .i42-left", source?.closest(".progress") ?? banner)),
      place: seat ? text(seat) : "", map: $(".location .i42-seat-link", banner)?.href ?? "", since: $(".location .user-poste-status", banner)?.dataset.i42Since ?? "",
      coalition: readCoalition(banner), stats: readStats(banner),
      actions: $$(".button-actions > *", banner), contact: readContact(banner),
    };
  }

  Object.assign(D, { userOf, loginHere, photoOf, pickTitle, readBanner });
})();
