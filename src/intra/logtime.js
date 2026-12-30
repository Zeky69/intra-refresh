// Calendrier logtime : mêmes données que celui du site (4 derniers mois), avec le total de chaque semaine.
// S'il y a un souci, le calendrier d'origine reste affiché.
(() => {
  const { $, el } = I42.dom;
  const { hours, dayKey, readStats } = I42.format;
  const { STEPS, toneOf, shortHours, weeksOf, span, fitMonths } = I42.logtimeMath;
  const { state } = I42;
  const WEEKS = location.pathname !== "/"; // le total des semaines, tant que rien n'est choisi : montré sur les profils, pas sur l'accueil
  I42.logtime = null; // minutes par jour, pour les autres styles de la carte (src/cards/)

  // Ce que veut dire chaque teinte.
  const legend = () => el("p", "i42-log-scale", STEPS.map(({ tone, name }) => {
    const box = el("i", "");
    box.style.setProperty("--i-hours", tone);
    return el("span", "", [box, name]);
  }), { "aria-label": "Colour scale, hours in a day" });

  // Un mois : ses cases sont ajoutées à cells (date -> case), et ses semaines à weeks (lundi -> cases du total).
  // Une semaine à cheval sur deux mois est écrite dans les deux, chaque fois en entier.
  function buildMonth(first, today, cells, weeks) {
    const total = el("span", "", "0h00");
    const grid = el("div", "i42-days", "");
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    let row = 1;
    for (let n = 1; n <= last; n++) {
      const date = new Date(first.getFullYear(), first.getMonth(), n);
      const column = ((date.getDay() + 6) % 7) + 1; // lundi en premier
      const side = column < 4 ? "left" : column > 4 ? "right" : "";
      const cell = el("span", `${side}${date > today ? " next" : ""}${dayKey(date) === dayKey(today) ? " today" : ""}`, [el("b", "", String(n))]);
      if (n === 1) cell.style.gridColumnStart = column;
      cells.set(dayKey(date), { cell, date, minutes: 0 });
      grid.append(cell);
      if (column !== 7 && n !== last) continue;
      const monday = new Date(first.getFullYear(), first.getMonth(), n - column + 1);
      const week = el("div", "i42-week", ""); // pas un <span> : les styles habillent ceux-là comme des jours
      week.style.gridRowStart = row++;
      if (monday > today) week.classList.add("next");
      weeks.set(dayKey(monday), [...(weeks.get(dayKey(monday)) ?? []), week]);
      grid.append(week);
    }
    const name = el("strong", "", first.toLocaleDateString("en-US", { month: "short" }));
    return { node: el("div", "i42-month", [el("div", "", [name, total]), grid]), total, first };
  }

  function fill(stats, cells, months, weeks) {
    const minutes = readStats(stats);
    for (const day of cells.values()) day.minutes = Math.max(0, minutes[dayKey(day.date)] ?? 0);
    const sum = (test) => [...cells.values()].reduce((total, day) => total + (test(day.date) ? day.minutes : 0), 0);
    for (const { cell, date, minutes: time } of cells.values()) {
      const name = date.toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "short" });
      cell.dataset.tip = `${name}: ${time ? hours(time) : "no logtime"}`;
      if (!time) continue;
      cell.style.setProperty("--i-hours", toneOf(time));
      cell.classList.add("on");
      cell.append(el("small", "", shortHours(time)));
    }
    for (const { total, first } of months) total.textContent = hours(sum((d) => d.getMonth() === first.getMonth()));
    for (const week of weeksOf(minutes, months[0].first)) {
      for (const node of weeks.get(dayKey(week.monday)) ?? []) {
        node.textContent = week.minutes ? hours(week.minutes) : "–";
        node.title = `${week.now ? "This week" : "Week"}, ${span(week)}: ${week.minutes ? hours(week.minutes) : "no logtime"}`;
        node.classList.toggle("now", week.now);
      }
    }
  }

  // Les mois se rangent côte à côte, deux par deux ou l'un sous l'autre, selon la place : il y en a toujours le plus possible.
  // La hauteur ne compte que si la carte en a une à elle. Appelé aussi quand « Heures par semaine » change (cards/site/logtime.js).
  const fits = new WeakMap(); // mois -> leur dernier rangement
  function arrange(view) {
    const box = $(".i42-log-months", view);
    const card = view.closest("[data-i42-card]");
    const weeks = card?.dataset.i42Weeks ? card.dataset.i42Weeks === "on" : WEEKS;
    if (view.classList.contains("weeks") !== weeks) view.classList.toggle("weeks", weeks);
    const width = view.clientWidth;
    if (!width) return;
    const free = card ? !I42.board?.fixed?.(card) : !view.closest(".i42-v3-grid"); // sur la v3, toutes les cartes ont une hauteur
    const height = free ? null : Math.floor(view.clientHeight - (box.getBoundingClientRect().top - view.getBoundingClientRect().top + view.scrollTop)) - 4;
    const fit = fitMonths(width, height, weeks);
    const last = fits.get(box) ?? {};
    fits.set(box, fit);
    // Écrit sur ces cinq éléments seulement, sans variable CSS : une variable descend dans les 120 jours, tous recalculés à chaque pas d'un agrandissement.
    if (last.columns !== fit.columns) box.style.gridTemplateColumns = `repeat(${fit.columns}, minmax(0, 1fr))`;
    if (last.width !== fit.width) for (const month of box.children) month.style.maxWidth = `${fit.width}px`;
    if (last.count !== fit.count) [...box.children].forEach((month, i) => month.classList.toggle("old", i < 4 - fit.count));
    const large = (fit.width - (weeks ? 40 : 0)) / 7 >= 32; // assez de place pour le jour et ses heures
    if (box.classList.contains("large") !== large) box.classList.toggle("large", large);
    if (free && (last.columns !== fit.columns || last.count !== fit.count || last.width !== fit.width)) I42.refresh?.(); // la carte suit la hauteur de son contenu
  }
  const watcher = new ResizeObserver((entries) => { for (const { target } of entries) arrange(target); });

  function renderLogtime() {
    const source = $("#user-locations[data-url]");
    const card = source?.closest(".container-inner-item");
    if (!card || !state.on || !state.calendar || card.dataset.i42Logtime) return;
    card.dataset.i42Logtime = "1";
    const today = new Date();
    const cells = new Map(), weeks = new Map();
    const months = [3, 2, 1, 0].map((back) => buildMonth(new Date(today.getFullYear(), today.getMonth() - back, 1), today, cells, weeks));
    const view = el("div", `i42-logtime i42-asking${WEEKS ? " weeks" : ""}`, [
      el("div", "i42-log-top", [el("strong", "i42-log-head", "Logtime"), legend()]),
      el("div", "i42-log-months", months.map((m) => m.node)),
    ]);
    card.append(view);
    watcher.observe(view);

    const options = { credentials: "include", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(20000) };
    fetch(`${source.dataset.url}.json`, options)
      .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
      .then((stats) => {
        I42.logtime = readStats(stats);
        fill(stats, cells, months, weeks);
        view.classList.remove("i42-asking");
      })
      .catch(() => view.remove());
  }

  I42.onScan(renderLogtime);
  I42.settings.onChanged(renderLogtime);
  I42.logtimeParts = { legend, arrange, WEEKS };
})();
