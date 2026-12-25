// Calendrier logtime : mêmes données que celui du site (4 derniers mois).
// S'il y a un souci, le calendrier d'origine reste affiché.
(() => {
  const { $, el } = I42.dom;
  const { hours, dayKey, readStats } = I42.format;
  const { state } = I42;
  I42.logtime = null; // minutes par jour, pour les autres styles de la carte (src/cards/)

  // Un mois : ses cases sont ajoutées à cells (date -> case).
  function buildMonth(first, today, cells) {
    const total = el("span", "", "0h00");
    const grid = el("div", "i42-days", "");
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    for (let n = 1; n <= last; n++) {
      const date = new Date(first.getFullYear(), first.getMonth(), n);
      const column = ((date.getDay() + 6) % 7) + 1; // lundi en premier
      const side = column < 4 ? "left" : column > 4 ? "right" : "";
      const cell = el("span", `${side}${date > today ? " next" : ""}${dayKey(date) === dayKey(today) ? " today" : ""}`, String(n));
      if (n === 1) cell.style.gridColumnStart = column;
      cells.set(dayKey(date), { cell, date, minutes: 0 });
      grid.append(cell);
    }
    const name = el("strong", "", first.toLocaleDateString("en-US", { month: "short" }));
    return { node: el("div", "i42-month", [el("div", "", [name, total]), grid]), total, first };
  }

  function fill(stats, cells, months) {
    for (const [key, time] of Object.entries(stats)) {
      const day = cells.get(key);
      const [h, m] = String(time).split(":").map(Number);
      if (day && h + m >= 0) day.minutes = h * 60 + m;
    }
    const sum = (test) => [...cells.values()].reduce((total, day) => total + (test(day.date) ? day.minutes : 0), 0);
    for (const { cell, date, minutes } of cells.values()) {
      const name = date.toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "short" });
      cell.dataset.tip = `${name}: ${minutes ? hours(minutes) : "no logtime"}`;
      if (!minutes) continue;
      cell.style.setProperty("--i-hours", Math.min(1, 0.06 + minutes / 1440).toFixed(3)); // même échelle que le site : pleine couleur à 24 h
      cell.classList.add("on");
    }
    for (const { total, first } of months) total.textContent = hours(sum((d) => d.getMonth() === first.getMonth()));
  }

  function renderLogtime() {
    const source = $("#user-locations[data-url]");
    const card = source?.closest(".container-inner-item");
    if (!card || !state.on || !state.calendar || card.dataset.i42Logtime) return;
    card.dataset.i42Logtime = "1";
    const today = new Date();
    const cells = new Map();
    const months = [3, 2, 1, 0].map((back) => buildMonth(new Date(today.getFullYear(), today.getMonth() - back, 1), today, cells));
    const view = el("div", "i42-logtime i42-asking", [
      el("strong", "i42-log-head", "Logtime"),
      el("div", "i42-log-months", months.map((m) => m.node)),
    ]);
    card.append(view);

    const options = { credentials: "include", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(20000) };
    fetch(`${source.dataset.url}.json`, options)
      .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
      .then((stats) => {
        I42.logtime = readStats(stats);
        fill(stats, cells, months);
        view.classList.remove("i42-asking");
      })
      .catch(() => view.remove());
  }

  I42.onScan(renderLogtime);
  I42.settings.onChanged(renderLogtime);
})();
