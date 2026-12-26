// Cartes : lecture de la bannière (nom, niveau, chiffres, place, coalition) et photo de la personne.
(() => {
  const I42 = globalThis.I42;
  const { $, $$, text } = I42.kit;
  const D = I42.cardData;

  // La fiche que le site donne d'une personne, avec les adresses de ses photos. null si le site refuse.
  const userOf = (login, signal) =>
    fetch(`/users/${encodeURIComponent(login)}?ams=true`, {
      credentials: "same-origin", headers: { Accept: "application/json" }, signal,
    }).then((answer) => (answer.ok ? answer.json() : null));
  // La personne dont la page est ouverte.
  const loginHere = () => (location.pathname === "/" ? I42.myLogin() : location.pathname.split("/")[2]);

  const photos = {}; // login -> grande photo, lue une fois
  function photoOf(login) {
    const chosen = I42.pictures.photo(); // celle que la personne a mise à la place
    if (chosen) return chosen;
    const shown = $(".profile-on-users .user-image")?.style.backgroundImage.match(/url\("?(.+?)"?\)/)?.[1];
    if (shown) return shown;
    if (!login) return "";
    if (photos[login] === undefined) {
      photos[login] = "";
      userOf(login)
        .then((user) => {
          photos[login] = user?.image?.versions?.medium ?? user?.image?.link ?? "";
          I42.refresh?.();
        })
        .catch(() => {});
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

  function readBanner() {
    const banner = $(".profile-banner");
    if (!banner || !$(".name", banner)) return null;
    const title = $(".login", banner);
    const login = title?.dataset.login || loginHere() || "";
    const source = $(".progress-container:not(.hidden) .on-progress", banner) ?? $(".on-progress", banner);
    const seat = $(".location.i42-here .user-poste-infos", banner);
    return {
      name: text($(".name", banner)), login, title: text(title),
      level: source ? I42.level(text(source)) : null, experience: source?.closest("a")?.href ?? "", photo: photoOf(login),
      left: text($(".i42-level .i42-left", source?.closest(".progress") ?? banner)),
      place: seat ? text(seat) : "", map: $(".location .i42-seat-link", banner)?.href ?? "", since: $(".location .user-poste-status", banner)?.dataset.i42Since ?? "",
      coalition: readCoalition(banner), stats: readStats(banner),
      actions: $$(".button-actions > *", banner), contact: readContact(banner),
    };
  }

  Object.assign(D, { userOf, loginHere, readBanner });
})();
