// Bannière du profil : le poste occupé, depuis quand, et un lien qui le montre sur la carte des clusters.
(() => {
  const { $, $$, el } = I42.dom;
  const { MINUTE, duration } = I42.format;
  const { CLUSTERS, loginInPath } = I42.page;
  const { seatUrl } = I42.campuses;
  const { state } = I42;

  // Poste occupé : mis en valeur. Absent, le site affiche « - », que le CSS masque.
  function readPlace() {
    for (const box of $$(".profile-banner .location")) {
      box.classList.toggle("i42-here", /[a-z0-9]/i.test($(".user-poste-infos", box)?.textContent ?? ""));
    }
    readSince();
    linkSeat();
  }

  // Le lien couvre le poste sans toucher au contenu du site. Refait seulement si la place ou le campus change.
  let myCampus = "";
  let listed = false; // la personne est dans la liste de ton campus
  try { chrome.storage.local.get({ campus: "" }, (local) => { myCampus = local.campus; linkSeat(); }); } catch {}
  function linkSeat() {
    for (const box of $$(".profile-banner .location")) {
      const old = $(".i42-seat-link", box);
      const seat = state.on && box.classList.contains("i42-here") ? $(".user-poste-infos", box).textContent.trim() : "";
      const theirs = $(".profile-infos-item .icon-location")?.parentElement.textContent.trim() ?? "";
      const url = seat && seatUrl(seat, listed || I42.onMyProfile() ? "" : theirs, myCampus);
      if ((old?.href ?? "") === url) continue;
      old?.remove();
      if (url) box.append(el("a", "i42-seat-link", "", { href: url, title: "Show on the cluster map", "aria-label": `Show ${seat} on the cluster map` }));
    }
  }

  // Depuis quand la personne est connectée : lu une fois dans la liste publique des clusters, affiché à côté du poste.
  let begin; // undefined : pas demandé ; null : en attente ; "" : inconnu ; sinon la date
  function ask(login, seat) {
    begin = null;
    fetch(`${CLUSTERS}.json`, { credentials: "include", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(15000) })
      .then((response) => (response.ok ? response.json() : []))
      .then((list) => {
        const mine = list.filter((p) => p.login === login && !p.end_at);
        const found = (mine.find((p) => p.host === seat) ?? mine[0])?.begin_at;
        listed = mine.length > 0;
        begin = Number.isNaN(Date.parse(found)) ? "" : found;
      })
      .catch(() => { begin = ""; })
      .then(() => { readSince(); linkSeat(); });
    setInterval(readSince, MINUTE);
  }
  function readSince() {
    if (location.hostname !== "profile.intra.42.fr") return;
    const boxes = $$(".profile-banner .location.i42-here");
    if (!boxes.length) return;
    if (begin === undefined && state.on) {
      const login = location.pathname === "/" ? I42.myLogin() : loginInPath();
      if (!login) return;
      ask(login, $(".user-poste-infos", boxes[0]).textContent.trim());
    }
    for (const box of boxes) {
      const status = $(".user-poste-status", box);
      if (status) status.dataset.i42Since = begin ? duration(Date.now() - Date.parse(begin)) : "";
      box.classList.toggle("i42-asking", begin === null);
    }
  }

  I42.onScan(readPlace);
})();
