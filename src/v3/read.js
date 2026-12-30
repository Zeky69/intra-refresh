// Profil v3 : les lectures des cartes (src/cards/read/), pour ce que la v3 écrit autrement. Elles rendent exactement les mêmes données :
// les cartes ne savent pas sur quel profil elles sont. Chargé avant les cartes, qui prennent leurs lectures ici.
(() => {
  const I42 = globalThis.I42;
  if (!I42?.kit || !I42.onV3) return;
  const { $, $$ } = I42.kit;
  const { eventTime, midnight } = I42.cardMath;
  const { text, loginHere } = I42.v3;
  const D = I42.cardData;
  const MINUTE = 6e4;

  // « in 23 minutes », « 7 minutes ago », « in about 3 hours », « 8 months ago », « about 1 year ago ». Rend des millisecondes, ou null.
  const UNITS = { minute: MINUTE, hour: 60 * MINUTE, day: 1440 * MINUTE, month: 30.4 * 1440 * MINUTE, year: 365 * 1440 * MINUTE };
  function away(words) {
    const [, count, unit] = words.match(/(\d+|an?|less than an?) (minute|hour|day|month|year)s?/i) ?? [];
    if (!unit) return null;
    const span = (parseInt(count, 10) || 1) * UNITS[unit.toLowerCase()];
    return /\bago\b/i.test(words) ? -span : span;
  }

  // ---------- Agenda ----------
  // Une ligne : la date sur un fond de couleur, le genre, le titre, puis des détails reconnus à leur icône. L'heure n'est pas écrite.
  const detail = (item, icon) => text($(`svg.lucide-${icon} + p`, item));
  function readAgenda(root) {
    const list = $(".overflowable-item", root);
    if (!list) return null;
    return $$('[style*="border-color"]', list).map((item) => {
      const [, number, month] = [...(item.querySelector('[style*="background-color"]')?.children ?? [])].map(text);
      const when = eventTime(month ?? "", number ?? "", "");
      const name = $("b", item);
      if (!when || !name) return null;
      const exam = /^exam$/i.test(text(name));
      const main = text(name.nextElementSibling);
      return {
        at: when.at, exam, hour: "", title: main || text(name), sub: exam ? text($("p", item)) : text(name),
        length: detail(item, "calendar"), place: detail(item, "map-pin"),
        color: item.style.borderColor, open: () => $('button[aria-haspopup="dialog"]', item)?.click(),
      };
    }).filter(Boolean).sort((a, b) => a.at - b.at);
  }

  // ---------- Évaluations ----------
  // « You will be evaluated by login on Projet », puis « in 23 minutes » et la croix du site. L'heure exacte vient de l'ancien accueil quand
  // il répond ; sinon, à une heure près seulement, elle se déduit : les évaluations commencent au quart d'heure.
  const QUARTER = 15 * MINUTE;
  let exact = null; // phrase -> date
  let asked = false;
  function askExact() {
    if (asked) return;
    asked = true;
    I42.v3.oldHome().then((page) => {
      exact = new Map(page ? D.readOldEvals(page).map((e) => [simple(e.text), e.at]) : []);
      I42.refresh?.();
    });
  }
  const simple = (words) => words.replace(/\s+/g, " ").trim().toLowerCase();
  function readEvals(root) {
    const box = $(".overflowable-item", root);
    if (!box) return null;
    const phrases = $$("div, span, p, li", box).filter((node) => /^You (will|are) /i.test(text(node)) && ![...node.children].some((child) => /^You (will|are) /i.test(text(child))));
    if (phrases.length) askExact();
    return phrases.map((phrase) => {
      let row = phrase;
      while (row.parentElement !== box && $$("*", row.parentElement).filter((node) => phrases.includes(node)).length === 1) row = row.parentElement;
      const rest = text(row).replace(text(phrase), "");
      const body = I42.evals.phraseOf(phrase);
      const gap = away(rest);
      const near = gap !== null && Math.abs(gap) < 60 * MINUTE ? Math.round((Date.now() + gap) / QUARTER) * QUARTER : 0;
      return {
        at: exact?.get(simple(text(body))) || near, about: rest.match(/\b(?:in|about|less) .*?(?:minute|hour|day|month)s?(?: ago)?/i)?.[0] ?? "", body, text: text(body), said: I42.evals.read(body),
        actions: $$("button, a", row).filter((node) => !phrase.contains(node) && (node.matches("button") || node.href)),
      };
    }).sort((a, b) => a.at - b.at);
  }

  // ---------- Projets et notes ----------
  function readProjects(root) {
    const box = $(".overflowable-item", root);
    return box && $$("li a", box).map((link) => ({ name: text(link), href: link.href, status: "" })).filter((p) => p.name);
  }
  // Une ligne de notes : le lien du projet, « 8 months ago », une coche ou une croix, la note. Les essais sont repliés dessous, une fois ouverts.
  function readMark(row) {
    const link = $('a[href*="/projects_users/"]', row);
    const side = row.lastElementChild;
    const mark = parseInt(text(side), 10);
    const said = text(link?.parentElement).replace(text(link), "").trim();
    const gap = away(said);
    const good = Boolean($(".text-green-500, .lucide-check", side));
    const list = row.closest("button")?.parentElement; // le projet et ses essais ; absent quand il n'y en a qu'un. Repliée, la liste est vide
    const folded = (list ? $$("[id^='radix-'] a[href*='/projects/']", list) : []).map((one) => text(one.parentElement.parentElement.lastElementChild) || "–").reverse();
    return {
      id: link?.getAttribute("href").match(/projects_users\/(\d+)/)?.[1] ?? "", name: text(link), href: link?.href ?? "",
      at: gap === null ? 0 : midnight(Date.now() + gap), ago: said, mark: Number.isNaN(mark) ? null : mark,
      good, bad: !good && !Number.isNaN(mark), stars: 0, tries: folded.length ? folded : [Number.isNaN(mark) ? "–" : String(mark)],
    };
  }

  // ---------- Bannière ----------
  // La v3 ne montre que le drapeau de la coalition : son nom et le rang viennent de l'ancien profil, au premier besoin.
  let coalition; // undefined : pas demandée ; null : en route, ou aucune
  function askCoalition(login) {
    if (coalition !== undefined || !login) return;
    coalition = null;
    I42.person.profile(login).then(({ coalition: found }) => {
      const { coalition: one, score, rank } = found ?? {};
      if (!one?.name) return;
      coalition = { name: one.name, color: one.color ?? "", score: score ? String(score) : "", rank: rank ? String(rank) : "", href: $('.i42-v3-person a[href*="/coalitions/"]')?.href ?? "" };
      I42.refresh?.();
    });
  }
  function readBanner() {
    const banner = $(".profile-banner");
    if (!banner || !$(".name", banner)) return null;
    const login = loginHere();
    askCoalition(login);
    const source = $(".on-progress", banner);
    const seat = $(".location.i42-here .user-poste-infos", banner);
    const number = (label) => text($$(".i42-v3-numbers b", banner).find((node) => label.test(text(node)))?.nextElementSibling);
    const [grade, cursus] = text($('.i42-v3-level [role="combobox"]', banner)).split(" at ");
    return {
      name: text($(".name", banner)), login, title: text($(".login", banner)) || login, titles: [], badge: I42.badge.on(),
      level: source ? I42.level(text(source)) : null, experience: source?.closest("a")?.href ?? "", photo: D.photoOf(login),
      left: text($(".i42-level .i42-left", banner)),
      place: seat ? text(seat) : "", map: $(".location .i42-seat-link", banner)?.href ?? "", since: $(".location .user-poste-status", banner)?.dataset.i42Since ?? "",
      coalition,
      stats: [["Wallet", number(/^₳$/)], ["Evaluation points", number(/^Ev\.?P$/i)], ["Cursus", cursus ?? ""], ["Grade", grade ?? ""]].filter(([, value]) => value).map(([label, value]) => ({ label, value, select: null })),
      actions: $$(".button-actions a, .button-actions button", banner),
      contact: $$(".i42-v3-contact .profile-infos-item", banner).map((item) => ({ text: text(item), href: $("a", item)?.getAttribute("href") ?? "" })).filter((item) => item.text && !/^\d\d\/\d\d\/\d{4}$/.test(item.text)),
    };
  }

  // ---------- L'ancien accueil ----------
  // Ce que la v3 ne donne pas (heure exacte des évaluations, expertises). Demandé une fois, et seulement si une carte en a besoin.
  // null quand le site renvoie vers la v3 à la place.
  let page = null;
  I42.v3.oldHome = () => (page ??= fetch(`${I42.PROFILE}/`, { credentials: "include", headers: { Accept: "text/html" }, signal: AbortSignal.timeout(20000) })
    .then((answer) => (answer.ok ? answer.text() : ""))
    .then((html) => { const found = new DOMParser().parseFromString(html, "text/html"); return $(".container-item.profile-item", found) ? found : null; })
    .catch(() => null));

  const { readEvals: readOld } = D;
  D.readOldEvals = (root) => { try { return readOld(root) ?? []; } catch { return []; } };
  Object.assign(D, { readAgenda, readEvals, readProjects, readMark, readBanner });
  I42.v3.away = away;
})();
