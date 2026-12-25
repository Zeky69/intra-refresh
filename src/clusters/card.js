// Clusters : la bulle de profil, au survol ou au clavier.
(() => {
  const C = I42.clusters;
  if (!C) return;
  const { el } = I42.dom;
  const { plural } = C;
  const card = { node: null, seat: null, timer: 0 };

  // ---------- Contenu ----------
  const parseDate = (text) => {
    const [, d, m, y] = text?.match(/(\d{2})\/(\d{2})\/(\d{4})/) ?? [];
    return y ? new Date(y, m - 1, d) : null;
  };
  function since(begin) {
    const minutes = Math.max(0, Math.floor((Date.now() - new Date(begin)) / 6e4));
    if (Number.isNaN(minutes)) return "–";
    if (minutes < 60) return `${minutes} min`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
    return plural(Math.floor(minutes / 1440), "day");
  }

  function buildPhoto(person, user) {
    const photo = el("div", "i42-photo", person.login.slice(0, 2));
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
    const left = Math.round((due - new Date().setHours(0, 0, 0, 0)) / 864e5);
    const day = due.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    return ["Milestone deadline", `${day}, ${left < 0 ? `${plural(-left, "day")} late` : `${plural(left, "day")} left`}`, left < 0 ? "late" : ""];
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
          el("span", "i42-card-seat", person.host),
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
        el("div", "", [el("span", "", "Connected for"), el("strong", "", since(person.begin_at))]),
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
  // seat : une place du plan ou un visage d'une zone ; les deux portent leur personne.
  function showCard(seat) {
    if (card.seat === seat) return;
    card.seat = seat;
    const { person } = seat;
    card.node ??= el("div", "i42-card");
    card.node.setAttribute("role", "status");
    card.node.replaceChildren(...buildCard(person, null));
    if (!card.node.isConnected) document.body.append(card.node);
    card.node.classList.add("on");
    placeCard();
    C.profile(person.login).then((info) => {
      if (card.seat !== seat) return;
      card.node.replaceChildren(...buildCard(person, info));
      placeCard();
    });
  }
  function hideCard() {
    clearTimeout(card.timer);
    card.seat = null;
    card.node?.classList.remove("on");
  }
  function hover(seat) {
    clearTimeout(card.timer);
    if (seat === card.seat) return;
    if (!seat) card.timer = setTimeout(hideCard, 80);
    else card.timer = setTimeout(() => showCard(seat), card.seat ? 0 : 90); // on traverse la carte sans tout déclencher
  }

  Object.assign(C, { card, placeCard, showCard, hideCard, hover });
})();
