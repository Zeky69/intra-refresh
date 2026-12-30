// La bulle de profil d'une personne, au survol ou au clavier : sur le plan des clusters, et sur les logins de toutes les pages.
// Elle remplace la bulle bleue du site, posée par lui sur les liens qui portent « data-tooltip-login ».
(() => {
  const I42 = globalThis.I42;
  const { el } = I42.dom;
  const { MINUTE, duration, parseDate, plural, shortDate, today } = I42.format;
  const PROFILE = "https://profile.intra.42.fr";
  const LOGIN = "[data-tooltip-login]";
  const card = { node: null, seat: null, timer: 0 };

  // ---------- Lecture ----------
  const json = (url) => fetch(url, { credentials: "include", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(15000) })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)));
  const quiet = (promise) => promise.catch(() => null);
  const pathOf = (login) => `${PROFILE}/users/${encodeURIComponent(login)}`;

  // Une demande par personne, au premier besoin. Un échec est oublié : on réessaiera.
  const users = new Map(); // login -> { login, usual_full_name, location, image, cursus, groups }
  // Pour un compte passé en v3, le site renvoie cette adresse vers la v3, qui refuse de la donner. Restent la recherche du site (login et photo)
  // et la liste des clusters (la place). brief : le nom et le niveau manquent.
  let moved = false;
  async function brief(login) {
    const list = await quiet(json(`${PROFILE}/searches/search.json?query=${encodeURIComponent(login)}`));
    const found = Array.isArray(list) && list.find((one) => one?.login === login);
    if (!found) return null;
    const seat = (await quiet(seats()))?.find((p) => p.login === login && !p.end_at);
    return { login, brief: true, location: seat?.host ?? "", image: { versions: { small: found.cdn_uri ?? "" } }, cursus: [], groups: [] };
  }
  async function record(login) {
    if (!moved) {
      try { return await json(`${pathOf(login)}?ams=true`); } catch (error) { if (typeof error === "number") return null; } // une vraie réponse : la personne n'existe pas, ou le site est en panne
    }
    const found = await brief(login);
    if (found) moved = true;
    return found;
  }
  function user(login) {
    if (!users.has(login)) users.set(login, quiet(record(login)).then((found) => { if (!found) users.delete(login); return found; }));
    return users.get(login);
  }
  const profiles = new Map(); // login -> { user, goals, coalition }
  function profile(login) {
    if (!profiles.has(login)) {
      profiles.set(login, Promise.all([
        user(login), quiet(json(`${pathOf(login)}/goals?cursus=42cursus`)), quiet(json(`${pathOf(login)}/coalitions?cursus=42cursus`)),
      ]).then(([found, goals, coalition]) => {
        if (!found) profiles.delete(login);
        return { user: found, goals, coalition: coalition?.coalitions_user };
      }));
    }
    return profiles.get(login);
  }
  // Depuis quand la personne est à cette place. Seules celles de ton campus sont dans la liste.
  let seated = { at: 0, list: null };
  function seats() {
    if (Date.now() - seated.at > MINUTE) seated = { at: Date.now(), list: quiet(json(`${I42.page.CLUSTERS}.json`)) };
    return seated.list;
  }
  async function beginOf(login, host) {
    const list = await seats();
    if (!Array.isArray(list)) { seated.at = 0; return ""; }
    return list.find((p) => p.login === login && p.host === host && !p.end_at)?.begin_at ?? "";
  }

  // ---------- Contenu ----------
  const since = (begin) => (Number.isNaN(Date.parse(begin)) ? "–" : duration(Date.now() - Date.parse(begin)));

  function buildPhoto(person, user) {
    const photo = el("div", "i42-card-photo", person.login.slice(0, 2));
    const small = person.cdn_uri || user?.image?.versions?.small;
    if (small) {
      const image = new Image();
      image.alt = "";
      image.onerror = () => { if (image.src !== small) image.src = small; else image.remove(); };
      image.src = small.replace("/small_", "/medium_");
      photo.append(image);
    }
    return photo;
  }

  // Le cursus à montrer : 42cursus, sinon le premier.
  function mainCursus(user) {
    const cursus = (user?.cursus ?? []).flatMap((c) => Object.entries(c))
      .map(([name, value]) => ({ name, level: Number(value?.level) }))
      .filter((c) => Number.isFinite(c.level));
    return cursus.find((c) => c.name === "42cursus") ?? cursus[0];
  }

  // [libellé, valeur, classe] de la prochaine échéance.
  function milestone(goals, wait) {
    if (goals?.cc_validated) return ["Common Core", "Completed", ""];
    const due = parseDate(goals?.next_milestone);
    if (!due) return ["Milestone deadline", wait ? "14 Jan, 22 days left" : "–", ""];
    const left = Math.round((due - today()) / 864e5);
    return ["Milestone deadline", `${shortDate(new Date(due))}, ${left < 0 ? `${plural(-left, "day")} late` : `${plural(left, "day")} left`}`, left < 0 ? "late" : ""];
  }

  // info absent : la même bulle, avec des textes d'attente masqués, pour qu'elle garde sa taille.
  function buildCard(person, info) {
    const wait = !info;
    const user = info?.user;
    const text = (tag, className, value) => el(tag, `${className}${wait ? " i42-blank" : ""}`, value);
    const main = mainCursus(user);
    const level = main?.level ?? 0;
    const staff = (user?.groups ?? []).map((g) => g?.name).filter(Boolean).join(", ");
    const coalition = info?.coalition?.coalition;
    const rank = info?.coalition?.rank;
    const flag = el("i", "");
    if (/^#[0-9a-f]{3,8}$/i.test(coalition?.color ?? "")) flag.style.background = coalition.color;
    const line = el("i", "");
    line.style.width = `${(level % 1) * 100}%`;
    const [label, value, late] = milestone(info?.goals, wait);
    return [
      el("div", "i42-card-top", [
        buildPhoto(person, user),
        el("div", "", [
          text("strong", "i42-card-name", wait ? "First Lastname" : user?.usual_full_name || user?.full_name || person.login),
          el("span", "i42-card-login", staff ? `${person.login}, ${staff}` : person.login),
          // undefined : pas encore lue ; "" : aucune ; null : le site n'a pas répondu.
          ...(person.host === null ? [] : person.host === undefined ? [text("span", "i42-card-seat", "k0r0p0")]
            : [el("span", `i42-card-seat${person.host ? "" : " away"}`, person.host || "Not connected")]),
        ]),
      ]),
      el("div", "i42-card-row", [
        el("span", "i42-card-coa", wait ? [text("span", "", "Coalition")]
          : coalition ? [flag, `${coalition.name}${rank ? `, rank ${rank}` : ""}`] : "No coalition"),
        el("span", "i42-card-level", [
          `${main && main.name !== "42cursus" ? main.name : "Level"} `,
          text("strong", "", wait ? "0.00" : main ? level.toFixed(2) : "–"),
        ]),
      ]),
      el("div", "i42-card-line", [line]),
      el("div", "i42-card-facts", [
        el("div", late, [el("span", "", label), text("strong", "", value)]),
        // Vide : pas connectée, ou connectée ailleurs. Pas encore lu : la place est gardée.
        ...(person.begin_at === "" ? [] : [el("div", "", [
          el("span", "", "Connected for"), el("strong", person.begin_at ? "" : "i42-blank", person.begin_at ? since(person.begin_at) : "0 h 00"),
        ])]),
      ]),
    ];
  }

  // ---------- Affichage ----------
  function placeCard() {
    if (!card.seat || !card.node) return;
    const seat = (card.seat.querySelector(".i42-edge") ?? card.seat).getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h } = card.node;
    const above = seat.top - h - 10 >= 70; // sous la barre du haut
    const x = Math.max(10, Math.min(innerWidth - w - 10, seat.left + seat.width / 2 - w / 2));
    const y = above ? seat.top - h - 10 : Math.min(innerHeight - h - 10, seat.bottom + 10);
    card.node.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  // Sur un login, la place occupée n'est connue qu'avec la réponse du site.
  const personOf = (seat) => seat.person ?? { login: seat.dataset.tooltipLogin };
  async function locate(person, found) {
    if (person.host === undefined) person.host = found && (found.location || !found.brief) ? found.location || "" : null; // null : on ne sait pas
    person.begin_at ??= person.host ? await beginOf(person.login, person.host) : "";
  }
  // seat : une place du plan ou un visage d'une zone, qui portent leur personne, ou un login du site.
  function showCard(seat) {
    if (card.seat === seat) return;
    card.seat = seat;
    const person = personOf(seat);
    card.node ??= el("div", "i42-card");
    card.node.setAttribute("role", "status");
    card.node.replaceChildren(...buildCard(person, null));
    if (!card.node.isConnected) document.body.append(card.node);
    card.node.classList.add("on");
    placeCard();
    profile(person.login).then((info) => {
      const fill = () => {
        if (card.seat !== seat) return;
        card.node.replaceChildren(...buildCard(person, info));
        placeCard();
      };
      const placed = locate(person, info.user);
      fill();
      if (!person.begin_at) placed.then(fill);
    });
  }
  function hideCard() {
    clearTimeout(card.timer);
    card.seat = null;
    card.node?.classList.remove("on");
  }
  function hover(seat, wait = 90) {
    clearTimeout(card.timer);
    if (seat === card.seat) return;
    if (!seat) card.timer = setTimeout(hideCard, 80);
    else card.timer = setTimeout(() => showCard(seat), card.seat ? 0 : wait); // on traverse la page sans tout déclencher
  }

  // ---------- Logins du site ----------
  const loginAt = (event) => {
    const link = I42.state.on ? event.target.closest?.(LOGIN) : null;
    return link?.dataset.tooltipLogin && !link.closest(".i42-plain") ? link : null;
  };
  let over = null; // le login sous la souris
  document.addEventListener("pointerover", (event) => {
    const link = event.pointerType === "mouse" ? loginAt(event) : null;
    if (link === over) return;
    over = link;
    hover(link, 200);
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { if (over) hover(over = null); });
  // Le site attend « mouseover » pour demander puis poser sa bulle bleue : il ne le reçoit plus pour ces liens.
  document.addEventListener("mouseover", (event) => { if (loginAt(event)) event.stopPropagation(); }, true);
  document.addEventListener("focusin", (event) => { const link = loginAt(event); if (link?.matches(":focus-visible")) showCard(link); });
  document.addEventListener("focusout", (event) => { if (loginAt(event)) hideCard(); });
  addEventListener("scroll", () => { if (card.seat?.matches(LOGIN)) hideCard(); }, { passive: true, capture: true });
  I42.settings.onChanged(() => { if (!I42.state.on) hideCard(); });

  I42.person = { user, profile, card, placeCard, showCard, hideCard, hover };
})();
