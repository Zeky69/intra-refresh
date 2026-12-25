// Carte « Logtime » : les heures passées au campus, jour par jour.
(() => {
  const I42 = globalThis.I42;
  const { $, h, head, columns, dayHint, BOTH, column, either, boxed } = I42.kit;
  const { midnight, weekOf, total } = I42.cardMath;
  const { side, fieldsFor } = I42.goalView;

  function bars(d) {
    const days = Array.from({ length: 30 }, (_, i) => {
      const date = new Date(midnight());
      date.setDate(date.getDate() - 29 + i);
      return { date, minutes: d[I42.dayKey(date)] ?? 0, today: i === 29 };
    });
    return [head("Logtime", `${I42.hours(total(days))} in 30 days`), columns(days, "month")];
  }

  // Une case par jour, plus foncée quand la journée est longue.
  const heat = (minutes) => Math.min(1, 0.12 + minutes / 720).toFixed(2);
  function dayCell(date, minutes) {
    const cell = h("span", minutes ? "on" : "", "");
    if (minutes) cell.style.setProperty("--p", heat(minutes));
    cell.title = dayHint(date, minutes);
    return cell;
  }
  function mosaic(d) {
    const today = new Date(midnight());
    const start = new Date(today.getFullYear(), today.getMonth() - 3, 1);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    const cells = [];
    for (const date = new Date(start); date <= today; date.setDate(date.getDate() + 1)) {
      cells.push(dayCell(new Date(date), d[I42.dayKey(date)] ?? 0));
    }
    const sum = Object.values(d).reduce((a, b) => a + b, 0);
    return [head("Logtime", `${I42.hours(sum)} in 4 months`), h("div", "v-mosaic", cells)];
  }

  function week(d) {
    const now = weekOf(d);
    return [
      head("This week", I42.hours(total(now))),
      columns(now, "week"),
      h("p", "v-foot", `${I42.hours(total(weekOf(d, 1)))} last week`),
    ];
  }

  // ---------- Objectif à côté du calendrier (éteint par défaut) ----------
  // L'objectif est privé : seulement sur sa propre page, et clean.js retire ces options des profils publics.
  const sideOf = (stats, o) => (o.goal && I42.mine() ? side(stats, o.goal, o) : null);
  const withGoal = (draw) => (d, o) => {
    const goal = sideOf(d, o);
    return goal ? [h("div", "g-split", [h("div", "g-main", draw(d)), goal])] : draw(d);
  };
  // Le calendrier classique est dessiné par src/intra/logtime.js : l'objectif se pose à côté, dans la même carte.
  // Appelé par l'éditeur à chaque passage. La classe i42-view le fait retirer avec les autres vues quand la page redevient celle d'origine.
  function extra(node, style, o) {
    const box = boxed(node);
    const old = box && $(":scope > .i42-goal-side", box);
    const goal = style === "classic" && box && $(":scope > .i42-logtime", box) ? sideOf(I42.logtime, o) : null;
    if (!goal) return old?.remove();
    goal.classList.add("i42-view");
    if (!old) box.append(goal);
    else if (!old.isEqualNode(goal)) old.replaceWith(goal);
  }

  I42.CARDS.logtime = {
    name: "Logtime", pages: BOTH, min: [7, 16], own: true, wide: true, setting: "calendar",
    find: either("logtime", column("#user-locations, .i42-logtime")), mount: boxed,
    read: () => I42.logtime,
    // Ce qui reste à faire dépend aussi de l'heure : redessiné toutes les cinq minutes au plus.
    key: (d) => [Math.floor(Date.now() / 3e5), d],
    extra,
    fields: [
      { key: "goal", label: "Show my goal", type: "choice", options: [["", "Off"], ["week", "Week"], ["month", "Month"], ["both", "Both"]] },
      ...fieldsFor("goal", ""),
    ],
    styles: {
      classic: { name: "Calendar", tall: 32 },
      bars: { name: "Daily bars", tall: 26, draw: withGoal(bars) },
      mosaic: { name: "Mosaic", tall: 24, draw: withGoal(mosaic) },
      week: { name: "This week", tall: 26, draw: withGoal(week) },
    },
  };
})();
